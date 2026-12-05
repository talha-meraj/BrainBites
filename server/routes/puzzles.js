import express from 'express';
import mongoose from 'mongoose';
import { Puzzle } from '../models/Puzzle.js';
import { requireAuth, requireRole } from '../middleware/authStub.js';

const router = express.Router();

/**
 * GET /api/puzzles
 * Query params: ?status=Published|Draft|All, ?type=..., ?search=...
 * Public catalog of released puzzles. Staff can manage drafts in the workspace.
 */
router.get('/', async (req, res) => {
    try {
        const { type, search } = req.query;
        const filter = { status: 'Published', blocked: { $ne: true } };

        if (type && type !== 'All') {
            filter.type = type;
        }

        if (search !== undefined && typeof search !== 'string') {
            return res.status(400).json({ error: 'Search must be a single text value.' });
        }
        if (search?.trim()) {
            const regex = new RegExp(search.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
            filter.$or = [{ title: regex }, { description: regex }];
        }

        const puzzles = await Puzzle.find(filter).sort({ createdAt: -1 }).lean();
        res.json({ puzzles });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

/**
 * GET /api/puzzles/:id
 * Accepts either a MongoDB ObjectId or a slug (e.g. "teaser", "logic", "memory", "scramble").
 */
router.get('/:id', async (req, res) => {
    try {
        const { id } = req.params;
        const query = mongoose.isValidObjectId(id) ? { _id: id } : { slug: id };

        const puzzle = await Puzzle.findOne({ ...query, status: 'Published', blocked: { $ne: true } }).lean();
        if (!puzzle) {
            return res.status(404).json({ error: 'Puzzle not found.' });
        }

        res.json({ puzzle });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

/**
 * POST /api/puzzles
 * Creator or Administrator creates a new puzzle draft.
 */
router.post('/', requireAuth, requireRole('Creator', 'Administrator'), async (req, res) => {
    try {
        const { title, type, level, meta, description, content } = req.body;

        if (!title || !title.trim()) {
            return res.status(400).json({ error: 'Puzzle title is required.' });
        }

        const puzzle = await Puzzle.create({
            title: title.trim(),
            type: type || 'Word Games',
            level: level || 'Easy',
            meta: meta || '',
            description: description?.trim() || '',
            status: 'Draft',
            creatorId: req.user.id,
            owner: req.user.id,
            content: content || {},
        });

        res.status(201).json({ puzzle });
    } catch (err) {
        res.status(400).json({ error: err.message });
    }
});

/**
 * PATCH /api/puzzles/:id
 * Creator (owner) or Administrator updates puzzle details.
 */
router.patch('/:id', requireAuth, requireRole('Creator', 'Administrator'), async (req, res) => {
    try {
        const { id } = req.params;
        if (!mongoose.isValidObjectId(id)) {
            return res.status(400).json({ error: 'Invalid puzzle ID.' });
        }

        const puzzle = await Puzzle.findById(id);
        if (!puzzle) {
            return res.status(404).json({ error: 'Puzzle not found.' });
        }

        if (req.user.role !== 'Administrator' && puzzle.creatorId !== req.user.id) {
            return res.status(403).json({ error: 'Forbidden: you can only edit your own puzzles.' });
        }
        if (puzzle.status !== 'Draft') {
            return res.status(409).json({ error: 'Unpublish the puzzle before editing it.' });
        }

        const allowedFields = ['title', 'type', 'level', 'meta', 'description', 'content'];
        for (const field of allowedFields) {
            if (req.body[field] !== undefined) {
                puzzle[field] = req.body[field];
            }
        }

        await puzzle.save();
        res.json({ puzzle });
    } catch (err) {
        res.status(400).json({ error: err.message });
    }
});

/**
 * PATCH /api/puzzles/:id/status
 * Creator or Administrator toggles Draft <-> Published.
 */
router.patch('/:id/status', requireAuth, requireRole('Creator', 'Administrator'), async (req, res) => {
    try {
        const { id } = req.params;
        if (!mongoose.isValidObjectId(id)) {
            return res.status(400).json({ error: 'Invalid puzzle ID.' });
        }

        const ownership = req.user.role === 'Administrator' ? {} : { creatorId: req.user.id };
        const puzzle = await Puzzle.findOne({ _id: id, ...ownership });
        if (!puzzle) {
            return res.status(404).json({ error: 'Puzzle not found.' });
        }

        const nextStatus = req.body?.status || (puzzle.status === 'Draft' ? 'Published' : 'Draft');
        if (!['Draft', 'Published'].includes(nextStatus)) {
            return res.status(400).json({ error: 'Status must be Draft or Published.' });
        }

        const filter = { _id: id, ...ownership };
        if (nextStatus === 'Published') filter.blocked = { $ne: true };
        const updated = await Puzzle.findOneAndUpdate(filter, { $set: { status: nextStatus } }, { returnDocument: 'after' });
        if (!updated) return res.status(409).json({ error: 'Clear the moderation hold before publishing.' });
        res.json({ puzzle: updated });
    } catch (err) {
        res.status(400).json({ error: err.message });
    }
});

export default router;
