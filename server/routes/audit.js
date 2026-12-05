import express from 'express';
import Score from '../models/Score.js';
import PlayerStats from '../models/PlayerStats.js';
import { requireAuth, requireRole } from '../middleware/authStub.js';

const router = express.Router();

// Protect all audit routes for Administrators only
router.use(requireAuth, requireRole('Administrator'));

// GET /api/admin/audit — List recent score submissions
router.get('/', async (req, res) => {
    try {
        const filter = {};
        if (req.query.flagged === 'true') filter.flagged = true;
        if (req.query.flagged === 'false') filter.flagged = false;

        const docs = await Score.find(filter).sort({ createdAt: -1 }).limit(50).lean();

        const scores = docs.map((doc) => ({
            id: doc._id,
            name: doc.username,
            score: doc.points,
            category: doc.category,
            puzzleId: doc.puzzleId,
            timeSeconds: doc.timeSeconds,
            flagged: doc.flagged,
            createdAt: doc.createdAt,
        }));

        res.json({ scores });
    } catch (err) {
        console.error('Error fetching audit scores:', err);
        res.status(500).json({ error: 'Failed to load score audit.' });
    }
});

// PATCH /api/admin/audit/:id/flag — Toggle flagged status & adjust PlayerStats
router.patch('/:id/flag', async (req, res) => {
    try {
        const score = await Score.findById(req.params.id);
        if (!score) {
            return res.status(404).json({ error: 'Score record not found.' });
        }

        score.flagged = !score.flagged;
        await score.save();

        if (score.completed && score.points > 0) {
            const stats = await PlayerStats.findOne({ userId: score.userId });
            if (stats) {
                const delta = score.flagged ? -score.points : score.points;
                stats.scores[score.category] = Math.max(0, stats.scores[score.category] + delta);
                stats.scores.overall = Math.max(0, stats.scores.overall + delta);
                await stats.save();
            }
        }

        res.json({
            score: {
                id: score._id,
                name: score.username,
                score: score.points,
                category: score.category,
                puzzleId: score.puzzleId,
                timeSeconds: score.timeSeconds,
                flagged: score.flagged,
                createdAt: score.createdAt,
            },
        });
    } catch (err) {
        console.error('Error toggling score flag:', err);
        res.status(500).json({ error: 'Failed to update score flag.' });
    }
});

export default router;