import express from 'express';
import PlayerStats from '../models/PlayerStats.js';

const router = express.Router();
const VALID_CATEGORIES = ['overall', 'word', 'crossword', 'heatword'];

// GET /api/leaderboard?category=overall&limit=50
router.get('/', async (req, res) => {
    try {
        const category = VALID_CATEGORIES.includes(req.query.category) ? req.query.category : 'overall';
        const limit = Math.min(100, Math.max(1, Number(req.query.limit) || 50));

        const docs = await PlayerStats.find({ active: true })
            .sort({ [`scores.${category}`]: -1, username: 1 })
            .limit(limit)
            .lean();

        const players = docs.map((doc, index) => ({
            id: doc.userId,
            rank: index + 1,
            name: doc.username,
            completed: doc.completedCount,
            streak: doc.currentStreak,
            bestTimeSeconds: doc.bestTimeSeconds,
            scores: doc.scores,
        }));

        res.json({ category, players });
    } catch (err) {
        console.error('Error fetching leaderboard:', err);
        res.status(500).json({ error: 'Failed to load leaderboard.' });
    }
});

export default router;