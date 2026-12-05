import express from 'express';
import PlayerStats from '../models/PlayerStats.js';
import Score from '../models/Score.js';
import { requireAuth } from '../middleware/authStub.js';

const router = express.Router();

// GET /api/dashboard/stats
router.get('/stats', requireAuth, async (req, res) => {
    try {
        const [playerStats, recentScores, totalPlayers, totalSubmissions, flaggedCount] = await Promise.all([
            PlayerStats.findOne({ userId: req.user.id }).lean(),
            Score.find({ userId: req.user.id }).sort({ createdAt: -1 }).limit(5).lean(),
            PlayerStats.countDocuments({ active: true }),
            Score.countDocuments(),
            Score.countDocuments({ flagged: true }),
        ]);

        res.json({
            role: req.user.role,
            playerStats: playerStats || {
                userId: req.user.id,
                username: req.user.username,
                completedCount: 0,
                currentStreak: 0,
                longestStreak: 0,
                scores: { overall: 0, word: 0, crossword: 0, heatword: 0 },
            },
            recentScores,
            overview: {
                totalPlayers,
                totalSubmissions,
                flaggedCount,
            },
        });
    } catch (err) {
        console.error('Error fetching dashboard stats:', err);
        res.status(500).json({ error: 'Failed to load dashboard stats.' });
    }
});

export default router;