import mongoose from 'mongoose';

const dailyChallengeSchema = new mongoose.Schema(
    {
        date: {
            type: String,
            required: true,
            unique: true,
            trim: true, // YYYY-MM-DD (UTC)
        },
        puzzleId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'Puzzle',
            default: null,
        },
        answerWord: {
            type: String,
            required: true,
            uppercase: true,
            trim: true,
            minlength: 5,
            maxlength: 5,
        },
        maxGuesses: {
            type: Number,
            default: 3,
            min: 1,
            max: 6,
        },
    },
    { timestamps: true }
);

export const DailyChallenge = mongoose.model('DailyChallenge', dailyChallengeSchema);