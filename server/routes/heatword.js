import express from 'express';
import { createHmac } from 'node:crypto';
import { DailyChallenge } from '../models/DailyChallenge.js';
import HeatwordAttempt from '../models/HeatwordAttempt.js';
import { authenticateOptional } from '../middleware/authMiddleware.js';
import rateLimit from '../middleware/rateLimit.js';

const router = express.Router();

const FALLBACK_WORDS = ['BRAIN', 'PLANT', 'CLOUD', 'STONE', 'LIGHT'];
const DAILY_WORDS = ['ACORN', 'ALERT', 'AMBER', 'APPLE', 'BLEND', 'BRAVE', 'CEDAR', 'CHARM', 'COAST', 'CRANE', 'DANCE', 'DELTA', 'EMBER', 'FLARE', 'FLOOD', 'FROST', 'GRAIN', 'GROVE', 'HAZEL', 'HONEY', 'IVORY', 'LEMON', 'MAPLE', 'NORTH', 'OLIVE', 'OPERA', 'PEARL', 'PIANO', 'QUIET', 'RAVEN', 'RIVER', 'SHORE', 'SOLAR', 'TRAIL', 'WHEAT'];
const DEFAULT_MAX_GUESSES = 3;
const dayMs = 86_400_000;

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

async function resolveChallenge(round, secret) {
    const today = new Date().toISOString().slice(0, 10);

    if (round === 0) {
        const daily = await DailyChallenge.findOne({ date: today }).lean();
        if (daily) {
            return {
                date: daily.date,
                answerWord: daily.answerWord,
                maxGuesses: daily.maxGuesses || DEFAULT_MAX_GUESSES,
            };
        }
        const parity = Math.floor(Date.parse(today) / dayMs) % 2;
        const words = DAILY_WORDS.filter((_, index) => index % 2 === parity);
        const index = createHmac('sha256', secret).update(`heatword:${today}`).digest().readUInt32BE() % words.length;
        return { date: today, answerWord: words[index], maxGuesses: DEFAULT_MAX_GUESSES };
    }

    const index = round % FALLBACK_WORDS.length;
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
    const round = Number(req.query.round ?? 0);
    if (!validRound(round)) return res.status(400).json({ error: 'Invalid puzzle round.' });
    const { date, maxGuesses } = await resolveChallenge(round, req.app.locals.config.jwtSecret);
    return res.json({ date, round, maxGuesses, wordLength: 5 });
});

function validRound(round) {
    return Number.isSafeInteger(round) && round >= 0;
}

function viewAttempt(attempt) {
    const finished = Boolean(attempt.finishedAt);
    return {
        id: attempt._id,
        maxGuesses: attempt.maxGuesses,
        ranked: Boolean(attempt.rankedKey),
        guesses: attempt.guesses.map((word) => ({ word, colors: gradeGuess(word, attempt.answer) })),
        won: attempt.won,
        finished,
        timeSeconds: finished ? Math.max(1, Math.round((attempt.finishedAt - attempt.startedAt) / 1000)) : null,
        answer: finished ? attempt.answer : null
    };
}

router.post('/attempts', rateLimit(40, 60_000), authenticateOptional, async (req, res) => {
    const round = req.body?.round ?? 0;
    if (!validRound(round)) return res.status(400).json({ error: 'Invalid puzzle round.' });
    const challenge = await resolveChallenge(round, req.app.locals.config.jwtSecret);
    const now = new Date();
    const rankedKey = round === 0 && req.user ? `${req.user.id}:${challenge.date}` : null;
    const fields = {
        date: challenge.date,
        userId: req.user?.id ?? null,
        answer: challenge.answerWord,
        maxGuesses: challenge.maxGuesses,
        startedAt: now,
        expiresAt: new Date(now.getTime() + (rankedKey ? 7 : 1) * dayMs)
    };
    if (!rankedKey) return res.status(201).json(viewAttempt(await HeatwordAttempt.create(fields)));

    try {
        const attempt = await HeatwordAttempt.findOneAndUpdate({ rankedKey }, { $setOnInsert: fields },
            { upsert: true, returnDocument: 'after' });
        return res.json(viewAttempt(attempt));
    } catch (error) {
        if (error.code !== 11000) throw error;
        const attempt = await HeatwordAttempt.findOne({ rankedKey });
        if (!attempt) throw error;
        return res.json(viewAttempt(attempt));
    }
});

router.post('/guess', rateLimit(90, 60_000), authenticateOptional, async (req, res) => {
    const { guess, attemptId, expectedGuesses } = req.body ?? {};
    if (typeof guess !== 'string' || !/^[A-Za-z]{5}$/.test(guess.trim()) ||
        typeof attemptId !== 'string' || !/^[a-f0-9-]{36}$/.test(attemptId) ||
        !Number.isInteger(expectedGuesses) || expectedGuesses < 0 || expectedGuesses > 6) {
        return res.status(400).json({ error: 'Provide a valid Heatword attempt and a five-letter guess.' });
    }
    const now = new Date();
    const filter = { _id: attemptId, userId: req.user?.id ?? null, expiresAt: { $gt: now } };
    const attempt = await HeatwordAttempt.findOne(filter).lean();
    if (!attempt || (attempt.rankedKey && attempt.date !== now.toISOString().slice(0, 10))) {
        return res.status(404).json({ error: 'This Heatword attempt expired. Start a new puzzle.' });
    }
    if (attempt.finishedAt || attempt.guesses.length !== expectedGuesses) return res.json(viewAttempt(attempt));

    const word = guess.trim().toUpperCase();
    const won = word === attempt.answer;
    const finished = won || expectedGuesses + 1 >= attempt.maxGuesses;
    const updated = await HeatwordAttempt.findOneAndUpdate(
        { ...filter, finishedAt: { $exists: false }, guesses: { $size: expectedGuesses } },
        { $push: { guesses: word }, ...(finished && { $set: { won, finishedAt: now } }) },
        { returnDocument: 'after' }
    );
    const current = updated ?? await HeatwordAttempt.findOne(filter);
    if (!current) return res.status(404).json({ error: 'This Heatword attempt expired. Start a new puzzle.' });
    return res.json(viewAttempt(current));
});

export default router;
