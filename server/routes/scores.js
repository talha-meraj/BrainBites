import express from 'express';
import Score from '../models/Score.js';
import HeatwordAttempt from '../models/HeatwordAttempt.js';
import { authenticate } from '../middleware/authMiddleware.js';
import rateLimit from '../middleware/rateLimit.js';
import { calculatePoints } from '../utils/scoring.js';
import { rankedStatsFor } from '../utils/rankedStats.js';
import heatwordDate from '../utils/heatwordDate.js';

const router = express.Router();
const rankedScoreWindowMs = 7 * 86_400_000;

router.post('/', rateLimit(30, 60_000), authenticate, async (req, res) => {
    const { attemptId, timeZone } = req.body ?? {};
    if (typeof attemptId !== 'string' || !/^[a-f0-9-]{36}$/.test(attemptId)) {
        return res.status(400).json({ error: 'A verified daily Heatword attempt is required.' });
    }
    const localDate = heatwordDate(timeZone);
    if (!localDate) return res.status(400).json({ error: 'Invalid time zone.' });
    const attempt = await HeatwordAttempt.findOne({ _id: attemptId, userId: req.user.id,
        rankedKey: { $exists: true }, won: true, finishedAt: { $exists: true },
        startedAt: { $gt: new Date(Date.now() - rankedScoreWindowMs) } }).lean();
    if (!attempt) return res.status(404).json({ error: 'No eligible daily Heatword win was found.' });

    const timeSeconds = Math.max(1, Math.round((attempt.finishedAt - attempt.startedAt) / 1000));
    const guessesUsed = attempt.guesses.length;
    const category = 'heatword';
    const reference = `heatword:${attempt.rankedKey}`;
    const match = { reference, userId: req.user.id, verified: true };
    const fields = {
        username: req.user.username,
        puzzleId: 'heatword-daily',
        category,
        points: calculatePoints({ category, guessesUsed, timeSeconds }),
        timeSeconds,
        guessesUsed,
        completed: true,
        challengeDate: attempt.date
    };

    let score;
    try {
        score = await Score.findOneAndUpdate(match, { $setOnInsert: fields }, { upsert: true, returnDocument: 'after' });
    } catch (error) {
        if (error.code !== 11000) throw error;
        score = await Score.findOne(match);
        if (!score) throw error;
    }
    return res.json({ score, stats: await rankedStatsFor(req.user, localDate) });
});

export default router;
