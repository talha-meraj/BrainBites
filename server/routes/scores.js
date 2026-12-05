import express from 'express';
import Score from '../models/Score.js';
import PlayerStats from '../models/PlayerStats.js';
import { requireAuth } from '../middleware/authStub.js';
import { calculatePoints, computeNextStreak, getTodayUTC } from '../utils/scoring.js';

const router = express.Router();
const VALID_CATEGORIES = ['word', 'crossword', 'heatword'];

// POST /api/scores — Record a completed puzzle & update player stats/streak
router.post('/', requireAuth, async (req, res) => {
    try {
        const { puzzleId, category, guessesUsed = 0, timeSeconds = 0, completed = true } = req.body;

        if (!puzzleId || !VALID_CATEGORIES.includes(category)) {
            return res.status(400).json({ error: 'Valid puzzleId and category (word, crossword, heatword) are required.' });
        }

        // Prevent duplicate daily submissions for the daily Heatword challenge
        if (puzzleId === 'heatword-daily') {
            const startOfDay = new Date(`${getTodayUTC()}T00:00:00.000Z`);
            const existing = await Score.findOne({
                userId: req.user.id,
                puzzleId: 'heatword-daily',
                createdAt: { $gte: startOfDay },
            });
            if (existing) {
                return res.status(409).json({ error: 'Daily Heatword score already submitted today.' });
            }
        }

        const points = calculatePoints({ category, guessesUsed, timeSeconds, completed });

        const score = await Score.create({
            userId: req.user.id,
            username: req.user.username,
            puzzleId,
            category,
            points,
            timeSeconds,
            guessesUsed,
            completed,
        });

        let stats = await PlayerStats.findOne({ userId: req.user.id });
        if (!stats) {
            stats = new PlayerStats({ userId: req.user.id, username: req.user.username });
        }

        stats.username = req.user.username;

        if (completed) {
            stats.completedCount += 1;
            stats.scores[category] += points;
            stats.scores.overall += points;

            if (timeSeconds > 0 && (stats.bestTimeSeconds === null || timeSeconds < stats.bestTimeSeconds)) {
                stats.bestTimeSeconds = timeSeconds;
            }

            const streakUpdate = computeNextStreak(stats.lastPlayedDate, stats.currentStreak, stats.longestStreak);
            stats.currentStreak = streakUpdate.currentStreak;
            stats.longestStreak = streakUpdate.longestStreak;
            stats.lastPlayedDate = streakUpdate.lastPlayedDate;
        }

        await stats.save();
        res.status(201).json({ score, stats });
    } catch (err) {
        console.error('Error saving score:', err);
        res.status(500).json({ error: 'Failed to save score.' });
    }
});

export default router;