import mongoose from 'mongoose';

const playerStatsSchema = new mongoose.Schema(
    {
        userId: { type: String, required: true, unique: true },
        username: { type: String, required: true },
        active: { type: Boolean, default: true },
        completedCount: { type: Number, default: 0 },
        currentStreak: { type: Number, default: 0 },
        longestStreak: { type: Number, default: 0 },
        lastPlayedDate: { type: String, default: null }, // 'YYYY-MM-DD' (UTC)
        bestTimeSeconds: { type: Number, default: null },
        scores: {
            overall: { type: Number, default: 0 },
            word: { type: Number, default: 0 },
            crossword: { type: Number, default: 0 },
            heatword: { type: Number, default: 0 },
        },
    },
    { timestamps: true }
);

playerStatsSchema.index({ 'scores.overall': -1 });
playerStatsSchema.index({ 'scores.word': -1 });
playerStatsSchema.index({ 'scores.crossword': -1 });
playerStatsSchema.index({ 'scores.heatword': -1 });

export default mongoose.model('PlayerStats', playerStatsSchema);