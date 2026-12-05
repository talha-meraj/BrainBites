import mongoose from 'mongoose';

const puzzleSchema = new mongoose.Schema(
    {
        slug: {
            type: String,
            trim: true,
            unique: true,
            sparse: true,
        },
        title: {
            type: String,
            required: [true, 'Puzzle title is required.'],
            trim: true,
        },
        type: {
            type: String,
            enum: [
                'Word Games',
                'Mini Crossword',
                'Heatword',
                'teaser',
                'logic',
                'memory',
                'scramble',
            ],
            default: 'Word Games',
        },
        level: {
            type: String,
            enum: ['Easy', 'Medium', 'Hard'],
            default: 'Easy',
        },
        meta: {
            type: String,
            default: '',
            trim: true,
        },
        description: {
            type: String,
            default: '',
            trim: true,
        },
        answer: { type: String, maxlength: 1000, select: false },
        owner: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
        blocked: { type: Boolean, default: false },
        moderationReason: String,
        moderatedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
        moderatedAt: Date,
        status: {
            type: String,
            enum: ['Draft', 'Published'],
            default: 'Draft',
            index: true,
        },
        creatorId: {
            type: String,
            default: 'demo-creator-1',
            index: true,
        },
        plays: {
            type: Number,
            default: 0,
            min: 0,
        },
        content: {
            type: mongoose.Schema.Types.Mixed,
            default: {},
        },
    },
    { timestamps: true }
);

export const Puzzle = mongoose.model('Puzzle', puzzleSchema);
