import express from 'express';
import User from '../models/User.js';
import { rankedStatsFor } from '../utils/rankedStats.js';
import Score from '../models/Score.js';
import { requireAuth } from '../middleware/authStub.js';
import heatwordDate from '../utils/heatwordDate.js';

const router = express.Router();

// GET /api/dashboard/stats
router.get('/stats', requireAuth, async (req, res) => {
    const localDate = heatwordDate(req.query.timeZone);
    if (!localDate) return res.status(400).json({ error: 'Invalid time zone.' });
    try {
        const [playerStats, recentScores, totalPlayers, totalSubmissions, flaggedCount] = await Promise.all([
            rankedStatsFor(req.user, localDate),
            Score.find({ userId: req.user.id }).sort({ createdAt: -1 }).limit(5).lean(),
            User.countDocuments({ active: true, role: 'Player' }),
            Score.countDocuments(),
            Score.countDocuments({ flagged: true }),
        ]);

        res.json({
            role: req.user.role,
            playerStats,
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
