import mongoose from 'mongoose';
import dotenv from 'dotenv';
import PlayerStats from './models/PlayerStats.js';
import Score from './models/Score.js';

dotenv.config();

const seedPlayers = [
    { userId: 'seed-1', username: 'PuzzlePilot', completedCount: 142, currentStreak: 28, longestStreak: 28, bestTimeSeconds: 222, scores: { overall: 9850, word: 3400, crossword: 3150, heatword: 3300 } },
    { userId: 'seed-2', username: 'LexiLogic', completedCount: 135, currentStreak: 21, longestStreak: 24, bestTimeSeconds: 245, scores: { overall: 9470, word: 3550, crossword: 3020, heatword: 2900 } },
    { userId: 'seed-3', username: 'BrainWave', completedCount: 129, currentStreak: 17, longestStreak: 19, bestTimeSeconds: 256, scores: { overall: 9120, word: 2950, crossword: 3270, heatword: 2900 } },
    { userId: 'seed-4', username: 'GridMaster', completedCount: 121, currentStreak: 15, longestStreak: 15, bestTimeSeconds: 298, scores: { overall: 8840, word: 2670, crossword: 3450, heatword: 2720 } },
    { userId: 'seed-5', username: 'WordWizard', completedCount: 117, currentStreak: 12, longestStreak: 18, bestTimeSeconds: 321, scores: { overall: 8510, word: 3620, crossword: 2430, heatword: 2460 } },
    { userId: 'seed-6', username: 'MindSprint', completedCount: 112, currentStreak: 19, longestStreak: 19, bestTimeSeconds: 310, scores: { overall: 8230, word: 2810, crossword: 2690, heatword: 2730 } },
    { userId: 'seed-7', username: 'ClueHunter', completedCount: 108, currentStreak: 9, longestStreak: 14, bestTimeSeconds: 334, scores: { overall: 7940, word: 2500, crossword: 3100, heatword: 2340 } },
    { userId: 'seed-8', username: 'QuickThinker', completedCount: 103, currentStreak: 8, longestStreak: 12, bestTimeSeconds: 349, scores: { overall: 7650, word: 2740, crossword: 2300, heatword: 2610 } },
    { userId: 'seed-9', username: 'DailySolver', completedCount: 98, currentStreak: 11, longestStreak: 11, bestTimeSeconds: 362, scores: { overall: 7310, word: 2490, crossword: 2420, heatword: 2400 } },
    { userId: 'seed-10', username: 'LetterLover', completedCount: 94, currentStreak: 7, longestStreak: 10, bestTimeSeconds: 380, scores: { overall: 6990, word: 3020, crossword: 1970, heatword: 2000 } },
];

const seedScores = [
    { userId: 'seed-1', username: 'PuzzlePilot', puzzleId: 'heatword-042', category: 'heatword', points: 920, timeSeconds: 185, guessesUsed: 2, completed: true, flagged: false },
    { userId: 'seed-2', username: 'LexiLogic', puzzleId: 'teaser', category: 'word', points: 810, timeSeconds: 12, guessesUsed: 1, completed: true, flagged: true },
    { userId: 'seed-3', username: 'BrainWave', puzzleId: 'campus-mini-42', category: 'crossword', points: 650, timeSeconds: 260, guessesUsed: 0, completed: true, flagged: false },
];

async function runSeed() {
    await mongoose.connect(process.env.MONGO_URI);
    await PlayerStats.deleteMany({});
    await Score.deleteMany({});
    await PlayerStats.insertMany(seedPlayers);
    await Score.insertMany(seedScores);
    console.log('Seeded PlayerStats and Score collections!');
    await mongoose.disconnect();
}

runSeed().catch((err) => {
    console.error('Seed error:', err);
    process.exit(1);
});