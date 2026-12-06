import mongoose from 'mongoose';
import dotenv from 'dotenv';
import PlayerStats from './models/PlayerStats.js';
import Score from './models/Score.js';
import { Puzzle } from './models/Puzzle.js';
import { DailyChallenge } from './models/DailyChallenge.js';
import { Feedback } from './models/Feedback.js';
import { readMongoUri } from './config/env.js';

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

const seedPuzzles = [
    {
        slug: 'letter-ladder',
        title: 'Letter Ladder',
        type: 'Word Games',
        level: 'Easy',
        meta: '5-8 min',
        description: 'Transform one word into another, one letter at a time.',
        status: 'Published',
        plays: 84,
        content: { startWord: 'COLD', targetWord: 'WARM' },
    },
    {
        slug: 'campus-mini-42',
        title: 'Campus Mini',
        type: 'Mini Crossword',
        level: 'Medium',
        meta: '8-12 min',
        description: 'A compact crossword built for a quick study break.',
        status: 'Published',
        plays: 52,
        content: { size: 5, clues: [] },
    },
    {
        slug: 'weekend-logic',
        title: 'Weekend Logic',
        type: 'logic',
        level: 'Medium',
        meta: '5 min',
        description: 'A draft logic challenge awaiting review.',
        status: 'Draft',
        plays: 0,
        content: {},
    },
    {
        slug: 'heatword-practice',
        title: 'Heatword Practice',
        type: 'Heatword',
        level: 'Easy',
        meta: '3 min',
        description: 'Three guesses. Five letters. Follow the heat.',
        status: 'Published',
        plays: 126,
        content: {},
    },
    {
        slug: 'teaser',
        title: 'Daily Brain Teaser',
        type: 'teaser',
        level: 'Easy',
        meta: '3-5 min',
        description: 'A fresh challenge to get your mind moving.',
        status: 'Published',
        plays: 64,
        content: {
            questions: [
                { question: 'What comes next: 2, 4, 8, 16, ...?', options: ['18', '24', '32', '36'], answer: 2, explanation: 'Each number doubles.' },
                { question: 'Which item does not belong?', options: ['Triangle', 'Square', 'Circle', 'Cube'], answer: 3, explanation: 'A cube is three-dimensional.' },
                { question: 'If yesterday was Monday, what day is tomorrow?', options: ['Tuesday', 'Wednesday', 'Thursday', 'Sunday'], answer: 1, explanation: 'Today is Tuesday, so tomorrow is Wednesday.' },
            ],
        },
    },
    {
        slug: 'logic',
        title: 'Logic Puzzles',
        type: 'logic',
        level: 'Medium',
        meta: '4-6 min',
        description: 'Follow the clues and find the answer.',
        status: 'Published',
        plays: 49,
        content: {
            questions: [
                { question: 'All squares are rectangles. Therefore, every square has four sides.', answer: true, explanation: 'Yes. A square is a four-sided rectangle.' },
                { question: 'Some birds cannot fly. Therefore, no birds can fly.', answer: false, explanation: 'No. “Some” does not mean “all”.' },
                { question: 'If it rains, the ground gets wet. The ground is wet, so it must have rained.', answer: false, explanation: 'No. Other things, such as sprinklers, can wet the ground.' },
                { question: 'Every red tile is round. This tile is red. Therefore it is round.', answer: true, explanation: 'Yes. The conclusion follows from the given rule.' },
            ],
        },
    },
    {
        slug: 'memory',
        title: 'Memory Match',
        type: 'memory',
        level: 'Easy',
        meta: '2-4 min',
        description: 'See what you can remember in a quick round.',
        status: 'Published',
        plays: 71,
        content: { symbols: ['◆', '●', '▲', '■', '★', '✦'] },
    },
    {
        slug: 'scramble',
        title: 'Word Scramble',
        type: 'scramble',
        level: 'Easy',
        meta: '3-5 min',
        description: 'Untangle the letters and discover the words.',
        status: 'Published',
        plays: 58,
        content: {
            words: [
                { word: 'BRAIN', clue: 'The organ used for thinking', shuffled: 'NIRAB' },
                { word: 'LOGIC', clue: 'Reasoning according to rules', shuffled: 'CIGOL' },
                { word: 'PUZZLE', clue: 'A challenge to solve', shuffled: 'ZLPEUZ' },
            ],
        },
    },
];

const seedFeedback = [
    { username: 'Ada', text: 'More word games, please!', done: false },
    { username: 'Lin', text: 'The hints were helpful.', done: false },
];

async function runSeed() {
    if (process.env.NODE_ENV === 'production' || !process.argv.includes('--demo')) {
        throw new Error('Seeding is only available for a demo database. Pass --demo explicitly.');
    }
    await mongoose.connect(readMongoUri());
    if (!/[-_]demo$/i.test(mongoose.connection.name)) {
        throw new Error('Use a separate MongoDB database with a name ending in _demo or -demo.');
    }
    const collections = [PlayerStats, Score, Puzzle, DailyChallenge, Feedback];
    if ((await Promise.all(collections.map((model) => model.exists({})))).some(Boolean)) {
        throw new Error('Choose an empty demo database. Existing records were preserved.');
    }

    await PlayerStats.insertMany(seedPlayers);
    await Score.insertMany(seedScores);
    const insertedPuzzles = await Puzzle.insertMany(seedPuzzles);

    const heatwordPuzzle = insertedPuzzles.find((p) => p.slug === 'heatword-practice');
    const today = new Date().toISOString().slice(0, 10);
    await DailyChallenge.create({
        date: today,
        puzzleId: heatwordPuzzle?._id || null,
        answerWord: 'BRAIN',
        maxGuesses: 3,
    });

    await Feedback.insertMany(seedFeedback);
    console.log('Seeded PlayerStats, Score, Puzzle, DailyChallenge, and Feedback collections!');
    await mongoose.disconnect();
}

runSeed().catch((err) => {
    console.error('Seed error:', err);
    process.exit(1);
});
