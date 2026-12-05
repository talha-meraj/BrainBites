import express from 'express';
import mongoose from 'mongoose';
import { authenticate, requireRole } from '../middleware/authMiddleware.js';
import User from '../models/User.js';
import { Feedback } from '../models/Feedback.js';
import { Puzzle } from '../models/Puzzle.js';
import Score from '../models/Score.js';
import PlayerStats from '../models/PlayerStats.js';

const router = express.Router();
const publishedPuzzles = { status: 'Published', blocked: { $ne: true } };
const text = (value, limit) => typeof value === 'string' && value.trim().length <= limit ? value.trim() : '';
const fail = (res, status, message) => res.status(status).json({ success: false, message });
const puzzleView = puzzle => ({ ...puzzle.toObject(), instructions: puzzle.description, published: puzzle.status === 'Published' });
const feedbackView = item => ({ ...item.toObject(), puzzle: item.puzzleId, reviewed: item.done });

router.use(authenticate);
router.use('/creator', requireRole('Creator'));
router.use('/admin', requireRole('Administrator'));
router.param('id', (req, res, next, id) => {
    if (!mongoose.isObjectIdOrHexString(id)) return fail(res, 400, 'Invalid record ID.');
    next();
});

router.get('/creator/puzzles', async (req, res) => {
    const puzzles = await Puzzle.find({ creatorId: req.user.id }).select('+answer').sort('-updatedAt');
    res.json({ puzzles: puzzles.map(puzzleView) });
});

function puzzleFields(body) {
    return {
        title: text(body?.title, 120),
        description: text(body?.instructions, 5000),
        answer: text(body?.answer, 1000)
    };
}

router.post('/creator/puzzles', async (req, res) => {
    const fields = puzzleFields(req.body);
    if (Object.values(fields).some(value => !value)) {
        return fail(res, 400, 'Enter a title, instructions, and an answer within the field limits.');
    }
    const puzzle = await Puzzle.create({ ...fields, owner: req.user.id, creatorId: req.user.id });
    res.status(201).json({ puzzle: puzzleView(puzzle) });
});

router.patch('/creator/puzzles/:id', async (req, res) => {
    const fields = puzzleFields(req.body);
    if (Object.values(fields).some(value => !value)) {
        return fail(res, 400, 'Enter a title, instructions, and an answer within the field limits.');
    }
    const filter = { _id: req.params.id, creatorId: req.user.id };
    const puzzle = await Puzzle.findOneAndUpdate({ ...filter, status: 'Draft' }, { $set: fields }, { returnDocument: 'after' })
        .select('+answer');
    if (!puzzle) {
        if (await Puzzle.exists(filter)) return fail(res, 409, 'Unpublish the puzzle before editing it.');
        return fail(res, 404, 'Puzzle not found.');
    }
    res.json({ puzzle: puzzleView(puzzle) });
});

router.patch('/creator/puzzles/:id/publication', async (req, res) => {
    const { published } = req.body ?? {};
    if (typeof published !== 'boolean') return fail(res, 400, 'Published must be true or false.');
    const filter = { _id: req.params.id, creatorId: req.user.id };
    const match = published ? { ...filter, blocked: { $ne: true } } : filter;
    const puzzle = await Puzzle.findOneAndUpdate(match, { $set: { status: published ? 'Published' : 'Draft' } }, { returnDocument: 'after' }).select('+answer');
    if (!puzzle) {
        if (await Puzzle.exists(filter)) return fail(res, 409, 'An administrator must clear the moderation hold before publishing.');
        return fail(res, 404, 'Puzzle not found.');
    }
    res.json({ puzzle: puzzleView(puzzle) });
});

router.get('/admin/puzzles', async (req, res) => {
    const puzzles = await Puzzle.find().populate('owner', 'username').sort('-updatedAt');
    res.json({ puzzles: puzzles.map(puzzleView) });
});

router.patch('/admin/puzzles/:id/moderation', async (req, res) => {
    const { blocked } = req.body ?? {};
    const reason = text(req.body?.reason, 1000);
    if (typeof blocked !== 'boolean' || (blocked && !reason)) {
        return fail(res, 400, 'Specify whether to block the puzzle and provide a reason when blocking it.');
    }
    const moderation = { blocked, moderationReason: reason, moderatedBy: req.user.id, moderatedAt: new Date() };
    if (blocked) moderation.status = 'Draft';
    const puzzle = await Puzzle.findByIdAndUpdate(req.params.id, { $set: moderation }, { returnDocument: 'after' })
        .populate('owner', 'username');
    if (!puzzle) return fail(res, 404, 'Puzzle not found.');
    res.json({ puzzle: puzzleView(puzzle) });
});

router.get('/feedback-puzzles', requireRole('Player'), async (req, res) => {
    const puzzles = await Puzzle.find(publishedPuzzles).select('title description status').sort('title');
    res.json({ puzzles: puzzles.map(puzzleView) });
});

router.post('/feedback-puzzles/:id/feedback', requireRole('Player'), async (req, res) => {
    const message = text(req.body?.text, 2000);
    if (!message) return fail(res, 400, 'Enter feedback up to 2,000 characters.');
    const puzzle = await Puzzle.findOne({ _id: req.params.id, ...publishedPuzzles }).select('owner creatorId');
    if (!puzzle) return fail(res, 404, 'Published puzzle not found.');
    await Feedback.create({
        puzzleId: puzzle.id, owner: puzzle.owner, author: req.user.id,
        userId: req.user.id, username: req.user.username, text: message
    });
    res.status(201).json({ success: true, message: 'Feedback sent.' });
});

router.get('/creator/feedback', async (req, res) => {
    const owned = await Puzzle.distinct('_id', { creatorId: req.user.id });
    const feedback = await Feedback.find({ puzzleId: { $in: owned } })
        .populate('puzzleId', 'title').populate('author', 'username').sort('-createdAt');
    res.json({ feedback: feedback.map(feedbackView) });
});

router.patch('/creator/feedback/:id', async (req, res) => {
    const { reviewed } = req.body ?? {};
    const decision = text(req.body?.decision, 1000);
    if (typeof reviewed !== 'boolean' || (reviewed && !decision)) {
        return fail(res, 400, 'Provide a review decision up to 1,000 characters when marking feedback reviewed.');
    }
    const owned = await Puzzle.distinct('_id', { creatorId: req.user.id });
    const review = { done: reviewed, decision: reviewed ? decision : '', reviewedAt: reviewed ? new Date() : null };
    const feedback = await Feedback.findOneAndUpdate({ _id: req.params.id, puzzleId: { $in: owned } }, { $set: review }, { returnDocument: 'after' })
        .populate('puzzleId', 'title').populate('author', 'username');
    if (!feedback) return fail(res, 404, 'Feedback not found.');
    res.json({ feedback: feedbackView(feedback) });
});

router.get('/admin/scores', async (req, res) => {
    const scores = await Score.find().populate('puzzle', 'title').populate('player', 'username').sort('-createdAt');
    res.json({ scores });
});

router.post('/admin/scores', async (req, res) => {
    const { puzzleId, points } = req.body ?? {};
    const reference = text(req.body?.reference, 120);
    const username = text(req.body?.username, 256);
    if (!reference || !username || !mongoose.isObjectIdOrHexString(puzzleId) || !Number.isSafeInteger(points) || points < 0) {
        return fail(res, 400, 'Enter a reference, player username, puzzle, and a nonnegative whole-number score.');
    }
    const [player, puzzle] = await Promise.all([
        User.exists({ username, role: 'Player' }),
        Puzzle.findById(puzzleId).select('type')
    ]);
    if (!player || !puzzle) return fail(res, 404, 'Player or puzzle not found.');
    const category = puzzle.type === 'Heatword' ? 'heatword' : puzzle.type === 'Mini Crossword' ? 'crossword' : 'word';
    const score = await Score.create({
        reference, player: player._id, username, userId: player._id.toString(),
        puzzle: puzzle._id, puzzleId: puzzle.id, category, points,
        completed: false, recordedBy: req.user.id
    });
    await score.populate([{ path: 'puzzle', select: 'title' }, { path: 'player', select: 'username' }]);
    res.status(201).json({ score });
});

router.patch('/admin/scores/:id/flag', async (req, res) => {
    const { flagged } = req.body ?? {};
    const reason = text(req.body?.reason, 1000);
    if (typeof flagged !== 'boolean' || (flagged && !reason)) {
        return fail(res, 400, 'Provide a reason up to 1,000 characters when flagging a score.');
    }
    const update = { flagged, flagReason: flagged ? reason : '', flaggedBy: req.user.id, flaggedAt: new Date() };
    const previous = await Score.findOneAndUpdate({ _id: req.params.id, flagged: { $ne: flagged } }, { $set: update });
    if (previous?.completed && previous.points > 0) {
        const delta = flagged ? -previous.points : previous.points;
        await PlayerStats.updateOne({ userId: previous.userId }, { $inc: { [`scores.${previous.category}`]: delta, 'scores.overall': delta } });
    }
    const score = await Score.findById(req.params.id)
        .populate('puzzle', 'title').populate('player', 'username');
    if (!score) return fail(res, 404, 'Score not found.');
    res.json({ score });
});

router.use((error, req, res, next) => {
    if (res.headersSent) return next(error);
    if (error.code === 11000 && error.keyPattern?.reference) return fail(res, 409, 'That score reference already exists.');
    console.error('Workspace request failed:', error);
    return fail(res, 500, 'Unable to complete the workspace request.');
});

export default router;
