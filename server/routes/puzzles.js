import express from 'express';
import mongoose from 'mongoose';
import { Puzzle } from '../models/Puzzle.js';
import { requireAuth, requireRole } from '../middleware/authStub.js';
import rateLimit from '../middleware/rateLimit.js';

const router = express.Router();
const published = { status: 'Published', blocked: { $ne: true } };
const catalogFields = 'slug title type level meta description status +answer';

function puzzleSelector(id) {
    return mongoose.isObjectIdOrHexString(id) ? { _id: id } : { slug: id };
}

function publicPuzzle({ answer, ...fields }) {
    return { ...fields, hasAnswer: Boolean(answer) };
}

/**
 * GET /api/puzzles
 * Query params: ?status=Published|Draft|All, ?type=..., ?search=...
 * Public catalog of released puzzles. Staff can manage drafts in the workspace.
 */
router.get('/', rateLimit(120, 60_000), async (req, res) => {
    const { type, search } = req.query;
    const page = Number(req.query.page ?? 1);
    const limit = Number(req.query.limit ?? 24);
    if (!Number.isInteger(page) || page < 1 || page > 1000 || !Number.isInteger(limit) || limit < 1 || limit > 50) {
        return res.status(400).json({ error: 'Use page 1–1000 and a page size of 1–50.' });
    }
    const filter = { ...published };

    if (type && type !== 'All') {
        if (!Puzzle.schema.path('type').enumValues.includes(type)) return res.status(400).json({ error: 'Unknown puzzle type.' });
        filter.type = type;
    }

    if (search !== undefined && (typeof search !== 'string' || search.length > 120)) {
        return res.status(400).json({ error: 'Search must be a single text value up to 120 characters.' });
    }
    if (search?.trim()) {
        const regex = new RegExp(search.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
        filter.$or = [{ title: regex }, { description: regex }];
    }

    const items = await Puzzle.find(filter).select(catalogFields).sort({ createdAt: -1, _id: -1 })
        .skip((page - 1) * limit).limit(limit + 1).lean();
    return res.json({ puzzles: items.slice(0, limit).map(publicPuzzle), hasMore: page < 1000 && items.length > limit });
});

/**
 * GET /api/puzzles/:id
 * Accepts either a MongoDB ObjectId or a slug (e.g. "teaser", "logic", "memory", "scramble").
 */
router.get('/:id', async (req, res) => {
    const puzzle = await Puzzle.findOne({ ...puzzleSelector(req.params.id), ...published })
        .select(`${catalogFields} content`).lean();
    if (!puzzle) return res.status(404).json({ error: 'Puzzle not found.' });
    return res.json({ puzzle: publicPuzzle(puzzle) });
});

router.post('/:id/answer', rateLimit(40, 60_000), async (req, res) => {
    const { answer } = req.body ?? {};
    if (typeof answer !== 'string' || !answer.trim() || answer.length > 1000) {
        return res.status(400).json({ error: 'Enter an answer up to 1,000 characters.' });
    }
    const puzzle = await Puzzle.findOne({ ...puzzleSelector(req.params.id), ...published }).select('answer').lean();
    if (!puzzle?.answer) return res.status(404).json({ error: 'Playable puzzle not found.' });
    const normalize = (value) => value.normalize('NFKC').trim().replace(/\s+/g, ' ').toLowerCase();
    return res.json({ correct: normalize(answer) === normalize(puzzle.answer) });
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
        if (err.name !== 'ValidationError') throw err;
        res.status(400).json({ error: 'The puzzle fields are invalid.' });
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
        if (!['ValidationError', 'CastError'].includes(err.name)) throw err;
        res.status(400).json({ error: 'The puzzle fields are invalid.' });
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
        if (err.name !== 'ValidationError') throw err;
        res.status(400).json({ error: 'The puzzle status is invalid.' });
    }
});

export default router;
