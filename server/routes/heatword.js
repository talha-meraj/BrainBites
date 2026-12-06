import express from 'express';
import { DailyChallenge } from '../models/DailyChallenge.js';

const router = express.Router();

const FALLBACK_WORDS = ['BRAIN', 'PLANT', 'CLOUD', 'STONE', 'LIGHT'];
const DEFAULT_MAX_GUESSES = 3;

const alphabetDistance = (a, b) => Math.abs(a.charCodeAt(0) - b.charCodeAt(0));

// Wordle duplicate-letter accounting is applied before the extra heat hints.
function gradeGuess(guess, answer) {
    const result = Array(5).fill(null);
    const remaining = {};

    for (let i = 0; i < 5; i++) {
        if (guess[i] === answer[i]) {
            result[i] = 'exact';
        } else {
            remaining[answer[i]] = (remaining[answer[i]] || 0) + 1;
        }
    }

    for (let i = 0; i < 5; i++) {
        if (result[i]) continue;
        const distance = alphabetDistance(guess[i], answer[i]);
        const temperature = distance === 1 ? 'hot' : distance <= 5 ? 'warm' : 'cold';

        if (remaining[guess[i]] > 0) {
            result[i] = temperature === 'cold' ? 'present' : `present-${temperature}`;
            remaining[guess[i]]--;
        } else {
            result[i] = temperature;
        }
    }

    return result;
}

async function resolveChallenge(round = 0) {
    const today = new Date().toISOString().slice(0, 10);

    if (Number(round) === 0) {
        const daily = await DailyChallenge.findOne({ date: today }).lean();
        if (daily) {
            return {
                date: daily.date,
                answerWord: daily.answerWord,
                maxGuesses: daily.maxGuesses || DEFAULT_MAX_GUESSES,
            };
        }
    }

    const index = Math.abs(Number(round) || 0) % FALLBACK_WORDS.length;
    return {
        date: today,
        answerWord: FALLBACK_WORDS[index],
        maxGuesses: DEFAULT_MAX_GUESSES,
    };
}

/**
 * GET /api/heatword/daily?round=0
 * Returns challenge metadata without exposing answerWord.
 */
router.get('/daily', async (req, res) => {
    try {
        const round = Number(req.query.round) || 0;
        const challenge = await resolveChallenge(round);

        res.json({
            date: challenge.date,
            round,
            maxGuesses: challenge.maxGuesses,
            wordLength: 5,
        });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

/**
 * POST /api/heatword/guess
 * Body: { guess: string, attemptNumber?: number, round?: number }
 */
router.post('/guess', async (req, res) => {
    try {
        const rawGuess = String(req.body.guess || '').trim().toUpperCase();
        if (!/^[A-Z]{5}$/.test(rawGuess)) {
            return res.status(400).json({ error: 'Guess must be exactly 5 letters (A-Z).' });
        }

        const round = Number(req.body.round) || 0;
        const attemptNumber = Number(req.body.attemptNumber) || 1;
        const challenge = await resolveChallenge(round);

        const colors = gradeGuess(rawGuess, challenge.answerWord);
        const won = rawGuess === challenge.answerWord;
        const finished = won || attemptNumber >= challenge.maxGuesses;

        res.json({
            guess: rawGuess,
            colors,
            won,
            finished,
            answer: finished ? challenge.answerWord : null,
        });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

export default router;
