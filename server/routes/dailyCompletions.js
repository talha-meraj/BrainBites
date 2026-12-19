import express from 'express';
import { crosswords, getDailyCrosswordId } from '../../src/data/crosswords.js';
import { gradeGuess } from '../../src/data/heatword.js';
import { authenticate } from '../middleware/authMiddleware.js';
import rateLimit from '../middleware/rateLimit.js';
import DailyCrosswordCompletion from '../models/DailyCrosswordCompletion.js';
import HeatwordAttempt from '../models/HeatwordAttempt.js';
import heatwordDate from '../utils/heatwordDate.js';

const router = express.Router();
const crosswordKey = (userId, date, puzzleId) => `${userId}:${date}:${puzzleId}`;

router.get('/crossword', async (req, res) => {
    const date = heatwordDate(req.query.timeZone);
    if (!date) return res.status(400).json({ error: 'Invalid time zone.' });
    res.set('Cache-Control', 'no-store');
    res.json({ date, puzzleId: await getDailyCrosswordId(date) });
});

router.use(authenticate);

router.get('/', async (req, res) => {
    const date = heatwordDate(req.query.timeZone);
    if (!date) return res.status(400).json({ error: 'Invalid time zone.' });
    const puzzleId = await getDailyCrosswordId(date);
    const [heatword, crossword] = await Promise.all([
        HeatwordAttempt.findOne({ rankedKey: `${req.user.id}:${date}`, finishedAt: { $exists: true } }).lean(),
        DailyCrosswordCompletion.findById(crosswordKey(req.user.id, date, puzzleId)).lean()
    ]);

    res.json({
        date,
        heatwordDate: date,
        heatword: heatword ? {
            timeSeconds: Math.max(1, Math.round((heatword.finishedAt - heatword.startedAt) / 1000)),
            guessesUsed: heatword.guesses.length,
            won: heatword.won,
            guessColors: heatword.guesses.map(word => gradeGuess(word, heatword.answer))
        } : null,
        crossword: crossword ? { timeSeconds: crossword.timeSeconds } : null
    });
});

router.put('/crossword', rateLimit(30, 60_000), async (req, res) => {
    const { date, grid, timeSeconds, timeZone } = req.body ?? {};
    const localDate = heatwordDate(timeZone);
    if (!localDate) return res.status(400).json({ error: 'Invalid time zone.' });
    if (date !== localDate) return res.status(409).json({ error: 'This daily crossword has expired.' });
    const puzzleId = await getDailyCrosswordId(date);
    const crosswordSolution = crosswords[puzzleId].solution.join('');
    if (!Number.isSafeInteger(timeSeconds) || timeSeconds < 1 || grid !== crosswordSolution) {
        return res.status(400).json({ error: 'A solved daily crossword and a valid solve time are required.' });
    }

    const key = crosswordKey(req.user.id, date, puzzleId);
    let completion;
    try {
        completion = await DailyCrosswordCompletion.findOneAndUpdate(
            { _id: key }, { $setOnInsert: { timeSeconds } }, { upsert: true, returnDocument: 'after' }
        );
    } catch (error) {
        if (error.code !== 11000) throw error;
        completion = await DailyCrosswordCompletion.findById(key);
        if (!completion) throw error;
    }

    res.json({ date, crossword: { timeSeconds: completion.timeSeconds } });
});

export default router;
