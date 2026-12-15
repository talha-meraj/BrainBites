import { randomUUID } from 'node:crypto';
import mongoose from 'mongoose';

const schema = new mongoose.Schema({
    _id: { type: String, default: randomUUID },
    rankedKey: { type: String, unique: true, sparse: true },
    userId: { type: String, default: null },
    date: { type: String, required: true },
    startedAt: { type: Date, required: true },
    finishedAt: Date,
    expiresAt: Date,
    answer: { type: String, required: true },
    maxGuesses: { type: Number, required: true },
    guesses: { type: [String], default: [] },
    won: { type: Boolean, default: false }
}, { versionKey: false });

schema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });
schema.index({ userId: 1, date: -1 });

export default mongoose.model('HeatwordAttempt', schema);
