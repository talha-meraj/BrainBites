import express from 'express';
import { crosswords, dailyCrosswordSizes, getDailyCrosswordId, getDailyCrosswordIds } from '../../src/data/crosswords.js';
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
    const size = req.query.size ?? 'mini';
    if (size !== 'all' && (typeof size !== 'string' || !Object.hasOwn(dailyCrosswordSizes, size))) {
        return res.status(400).json({ error: 'Invalid crossword size.' });
    }
    res.set('Cache-Control', 'no-store');
    if (size === 'all') return res.json({ date, puzzleIds: await getDailyCrosswordIds(date) });
    res.json({ date, puzzleId: await getDailyCrosswordId(date, size) });
});

router.use(authenticate);

router.get('/', async (req, res) => {
    const date = heatwordDate(req.query.timeZone);
    if (!date) return res.status(400).json({ error: 'Invalid time zone.' });
    const puzzleIds = await getDailyCrosswordIds(date);
    const keys = Object.fromEntries(Object.entries(puzzleIds).map(([size, puzzleId]) => [
        size, crosswordKey(req.user.id, date, puzzleId)
    ]));
    const [heatword, completions] = await Promise.all([
        HeatwordAttempt.findOne({ rankedKey: `${req.user.id}:${date}`, finishedAt: { $exists: true } }).lean(),
        DailyCrosswordCompletion.find({ _id: { $in: Object.values(keys) } }).lean()
    ]);
    const byKey = new Map(completions.map(completion => [completion._id, completion]));
    const crosswordResults = Object.fromEntries(Object.entries(keys).map(([size, key]) => [
        size, byKey.has(key) ? { timeSeconds: byKey.get(key).timeSeconds } : null
    ]));

    res.json({
        date,
        heatwordDate: date,
        heatword: heatword ? {
            timeSeconds: Math.max(1, Math.round((heatword.finishedAt - heatword.startedAt) / 1000)),
            guessesUsed: heatword.guesses.length,
            won: heatword.won,
            guessColors: heatword.guesses.map(word => gradeGuess(word, heatword.answer))
        } : null,
        crossword: crosswordResults.mini,
        crosswords: crosswordResults
    });
});

router.put('/crossword', rateLimit(30, 60_000), async (req, res) => {
    const { date, grid, timeSeconds, timeZone, size = 'mini' } = req.body ?? {};
    if (typeof size !== 'string' || !Object.hasOwn(dailyCrosswordSizes, size)) {
        return res.status(400).json({ error: 'Invalid crossword size.' });
    }
    const localDate = heatwordDate(timeZone);
    if (!localDate) return res.status(400).json({ error: 'Invalid time zone.' });
    if (date !== localDate) return res.status(409).json({ error: 'This daily crossword has expired.' });
    const puzzleId = await getDailyCrosswordId(date, size);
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
