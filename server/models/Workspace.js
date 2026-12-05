import mongoose from 'mongoose';

const { ObjectId } = mongoose.Schema.Types;

const puzzleSchema = new mongoose.Schema({
    owner: { type: ObjectId, ref: 'User', required: true, index: true },
    title: { type: String, required: true, maxlength: 120 },
    instructions: { type: String, required: true, maxlength: 5000 },
    answer: { type: String, required: true, maxlength: 1000, select: false },
    published: { type: Boolean, default: false },
    blocked: { type: Boolean, default: false },
    moderationReason: String,
    moderatedBy: { type: ObjectId, ref: 'User' },
    moderatedAt: Date
}, { timestamps: true });

const feedbackSchema = new mongoose.Schema({
    puzzle: { type: ObjectId, ref: 'Puzzle', required: true },
    owner: { type: ObjectId, ref: 'User', required: true, index: true },
    author: { type: ObjectId, ref: 'User', required: true },
    text: { type: String, required: true, maxlength: 2000 },
    reviewed: { type: Boolean, default: false },
    decision: { type: String, maxlength: 1000 },
    reviewedAt: Date
}, { timestamps: true });

const scoreSchema = new mongoose.Schema({
    reference: { type: String, required: true, unique: true, maxlength: 120 },
    puzzle: { type: ObjectId, ref: 'Puzzle', required: true },
    player: { type: ObjectId, ref: 'User', required: true },
    points: { type: Number, required: true, min: 0 },
    recordedBy: { type: ObjectId, ref: 'User', required: true },
    flagged: { type: Boolean, default: false },
    flagReason: { type: String, maxlength: 1000 },
    flaggedBy: { type: ObjectId, ref: 'User' },
    flaggedAt: Date
}, { timestamps: true });

export const Puzzle = mongoose.model('Puzzle', puzzleSchema);
export const Feedback = mongoose.model('Feedback', feedbackSchema);
export const Score = mongoose.model('Score', scoreSchema);
