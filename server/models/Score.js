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
    },
    { timestamps: true }
);

scoreSchema.index({ category: 1, points: -1 });
scoreSchema.index({ createdAt: -1 });

export default mongoose.model('Score', scoreSchema);