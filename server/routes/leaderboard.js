import express from 'express';
import { rankedLeaderboard, scoreCategories } from '../utils/rankedStats.js';

const router = express.Router();

// GET /api/leaderboard?category=overall&limit=50
router.get('/', async (req, res) => {
    try {
        const category = scoreCategories.includes(req.query.category) ? req.query.category : 'overall';
        const limit = Math.min(100, Math.max(1, Math.trunc(Number(req.query.limit)) || 50));
        const docs = await rankedLeaderboard(category, limit);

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
