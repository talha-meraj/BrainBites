import mongoose from 'mongoose';

const feedbackSchema = new mongoose.Schema(
    {
        puzzleId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'Puzzle',
            default: null,
        },
        userId: {
            type: String,
            default: null,
        },
        username: {
            type: String,
            default: 'Anonymous',
            trim: true,
        },
        text: {
            type: String,
            required: [true, 'Feedback text is required.'],
            trim: true,
        },
        done: {
            type: Boolean,
            default: false,
        },
        owner: { type: mongoose.Schema.Types.ObjectId, ref: 'User', index: true },
        author: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
        decision: { type: String, maxlength: 1000 },
        reviewedAt: Date,
    },
    { timestamps: true }
);

export const Feedback = mongoose.model('Feedback', feedbackSchema);
