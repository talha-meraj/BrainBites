import mongoose from 'mongoose';
import dotenv from 'dotenv';
import Score from './models/Score.js';
import { Puzzle } from './models/Puzzle.js';
import { DailyChallenge } from './models/DailyChallenge.js';
import { Feedback } from './models/Feedback.js';
import { readMongoUri } from './config/env.js';

dotenv.config();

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
    const collections = [Score, Puzzle, DailyChallenge, Feedback];
    if ((await Promise.all(collections.map((model) => model.exists({})))).some(Boolean)) {
        throw new Error('Choose an empty demo database. Existing records were preserved.');
    }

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
    console.log('Seeded puzzles, a Daily Heatword challenge, and feedback.');
    await mongoose.disconnect();
}

runSeed().catch((err) => {
    console.error('Seed error:', err);
    process.exit(1);
});
