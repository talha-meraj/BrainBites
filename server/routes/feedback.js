import express from 'express';
import mongoose from 'mongoose';
import { Feedback } from '../models/Feedback.js';
import { Puzzle } from '../models/Puzzle.js';
import { requireAuth, requireRole } from '../middleware/authStub.js';

const router = express.Router();
async function feedbackScope(user) {
    if (user.role === 'Administrator') return {};
    return { puzzleId: { $in: await Puzzle.distinct('_id', { creatorId: user.id }) } };
}

/**
 * GET /api/feedback
 * Creator or Administrator lists all player feedback.
 */
router.get('/', requireAuth, requireRole('Creator', 'Administrator'), async (req, res) => {
    try {
        const feedback = await Feedback.find(await feedbackScope(req.user)).sort({ createdAt: -1 }).lean();
        res.json({ feedback });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

/**
 * POST /api/feedback
 * Any authenticated user can submit feedback.
 */
router.post('/', requireAuth, async (req, res) => {
    try {
        const text = String(req.body.text || '').trim();
        if (!text) {
            return res.status(400).json({ error: 'Feedback text is required.' });
        }

        const puzzleId = req.body?.puzzleId ?? null;
        if (puzzleId && (!mongoose.isObjectIdOrHexString(puzzleId) ||
            !await Puzzle.exists({ _id: puzzleId, status: 'Published', blocked: { $ne: true } }))) {
            return res.status(404).json({ error: 'Published puzzle not found.' });
        }

        const item = await Feedback.create({
            puzzleId,
            userId: req.user.id,
            username: req.user.username,
            text,
            done: false,
        });

        res.status(201).json({ feedback: item });
    } catch (err) {
        res.status(400).json({ error: err.message });
    }
});

/**
 * PATCH /api/feedback/:id
 * Creator or Administrator toggles done (Mark reviewed / Reopen).
 */
router.patch('/:id', requireAuth, requireRole('Creator', 'Administrator'), async (req, res) => {
    try {
        const { id } = req.params;
        if (!mongoose.isValidObjectId(id)) {
            return res.status(400).json({ error: 'Invalid feedback ID.' });
        }

        const item = await Feedback.findOne({ _id: id, ...await feedbackScope(req.user) });
        if (!item) {
            return res.status(404).json({ error: 'Feedback not found.' });
        }

        item.done = typeof req.body.done === 'boolean' ? req.body.done : !item.done;
        await item.save();

        res.json({ feedback: item });
    } catch (err) {
        res.status(400).json({ error: err.message });
    }
});

export default router;
