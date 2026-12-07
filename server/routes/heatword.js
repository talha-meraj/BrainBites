import express from 'express';
import { createHmac } from 'node:crypto';
import { DailyChallenge } from '../models/DailyChallenge.js';
import HeatwordAttempt from '../models/HeatwordAttempt.js';
import { authenticateOptional } from '../middleware/authMiddleware.js';
import rateLimit from '../middleware/rateLimit.js';
import heatwordDate from '../utils/heatwordDate.js';
import { gradeGuess, heatwordMaxGuesses } from '../../src/data/heatword.js';

const router = express.Router();

const DAILY_WORDS = ['ACORN', 'ALERT', 'AMBER', 'APPLE', 'BLEND', 'BRAVE', 'CEDAR', 'CHARM', 'COAST', 'CRANE', 'DANCE', 'DELTA', 'EMBER', 'FLARE', 'FLOOD', 'FROST', 'GRAIN', 'GROVE', 'HAZEL', 'HONEY', 'IVORY', 'LEMON', 'MAPLE', 'NORTH', 'OLIVE', 'OPERA', 'PEARL', 'PIANO', 'QUIET', 'RAVEN', 'RIVER', 'SHORE', 'SOLAR', 'TRAIL', 'WHEAT'];
const dayMs = 86_400_000;

async function resolveChallenge(date, secret) {
    const daily = await DailyChallenge.findOne({ date }).lean();
    if (daily) {
        return { date, answerWord: daily.answerWord, maxGuesses: daily.maxGuesses || heatwordMaxGuesses };
    }
    const parity = Math.floor(Date.parse(date) / dayMs) % 2;
    const words = DAILY_WORDS.filter((_, index) => index % 2 === parity);
    const index = createHmac('sha256', secret).update(`heatword:${date}`).digest().readUInt32BE() % words.length;
    return { date, answerWord: words[index], maxGuesses: heatwordMaxGuesses };
}

/**
 * GET /api/heatword/daily?timeZone=Asia/Riyadh
 * Returns challenge metadata without exposing answerWord.
 */
router.get('/daily', async (req, res) => {
    res.set('Cache-Control', 'no-store');
    const round = Number(req.query.round ?? 0);
    if (round !== 0) return res.status(400).json({ error: 'Play Infinite Heatword in the browser.' });
    const date = heatwordDate(req.query.timeZone);
    if (!date) return res.status(400).json({ error: 'Invalid time zone.' });
    const { maxGuesses } = await resolveChallenge(date, req.app.locals.config.jwtSecret);
    return res.json({ date, round, maxGuesses, wordLength: 5 });
});

const validAttemptId = (id) => typeof id === 'string' && /^[a-f0-9-]{36}$/.test(id);

function viewAttempt(attempt) {
    const finished = Boolean(attempt.finishedAt);
    return {
        id: attempt._id,
        date: attempt.date,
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
    const { round = 0, timeZone, attemptId } = req.body ?? {};
    if (round !== 0) return res.status(400).json({ error: 'Play Infinite Heatword in the browser.' });
    const now = new Date();
    const date = heatwordDate(timeZone, now);
    if (!date) return res.status(400).json({ error: 'Invalid time zone.' });
    if (!req.user && attemptId !== undefined) {
        if (!validAttemptId(attemptId)) return res.status(400).json({ error: 'Invalid Heatword attempt.' });
        const existing = await HeatwordAttempt.findOne({ _id: attemptId, date, userId: null, expiresAt: { $gt: now } });
        if (existing) return res.json(viewAttempt(existing));
    }

    const challenge = await resolveChallenge(date, req.app.locals.config.jwtSecret);
    const rankedKey = req.user ? `${req.user.id}:${date}` : null;
    const fields = {
        date: challenge.date,
        userId: req.user?.id ?? null,
        answer: challenge.answerWord,
        maxGuesses: challenge.maxGuesses,
        startedAt: now,
        expiresAt: new Date(now.getTime() + (rankedKey ? 7 : 2) * dayMs)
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
    const { guess, attemptId, expectedGuesses, timeZone } = req.body ?? {};
    if (typeof guess !== 'string' || !/^[A-Za-z]{5}$/.test(guess.trim()) ||
        !validAttemptId(attemptId) ||
        !Number.isInteger(expectedGuesses) || expectedGuesses < 0 || expectedGuesses > 6) {
        return res.status(400).json({ error: 'Provide a valid Heatword attempt and a five-letter guess.' });
    }
    const now = new Date();
    const date = heatwordDate(timeZone, now);
    if (!date) return res.status(400).json({ error: 'Invalid time zone.' });
    const filter = { _id: attemptId, date, userId: req.user?.id ?? null, expiresAt: { $gt: now } };
    const attempt = await HeatwordAttempt.findOne(filter).lean();
    if (!attempt) {
        return res.status(404).json({ error: 'This daily Heatword attempt expired. Open today’s puzzle to continue.' });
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
