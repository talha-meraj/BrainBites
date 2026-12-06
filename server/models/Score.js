import mongoose from 'mongoose';

const scoreSchema = new mongoose.Schema(
    {
        userId: { type: String, required: true, index: true },
        username: { type: String, required: true },
        puzzleId: { type: String, required: true },
        category: {
            type: String,
            enum: ['word', 'crossword', 'heatword'],
            required: true,
        },
        points: { type: Number, required: true, min: 0 },
        timeSeconds: { type: Number, default: 0, min: 0 },
        guessesUsed: { type: Number, default: 0, min: 0 },
        completed: { type: Boolean, default: true },
        flagged: { type: Boolean, default: false },
        verified: { type: Boolean, default: false },
        challengeDate: String,
        reference: { type: String, maxlength: 120 },
        puzzle: { type: mongoose.Schema.Types.ObjectId, ref: 'Puzzle' },
        player: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
        recordedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
        flagReason: { type: String, maxlength: 1000 },
        flaggedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
        flaggedAt: Date,
    },
    { timestamps: true }
);

scoreSchema.index({ category: 1, points: -1 });
scoreSchema.index({ createdAt: -1 });
scoreSchema.index({ verified: 1, completed: 1, userId: 1 });
scoreSchema.index({ reference: 1 }, { name: 'score_reference_unique', unique: true, sparse: true });

export default mongoose.model('Score', scoreSchema);
