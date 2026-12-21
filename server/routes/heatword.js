import express from 'express';
import { DailyChallenge } from '../models/DailyChallenge.js';
import HeatwordAttempt from '../models/HeatwordAttempt.js';
import Score from '../models/Score.js';
import { authenticate, authenticateOptional } from '../middleware/authMiddleware.js';
import rateLimit from '../middleware/rateLimit.js';
import heatwordAnswer from '../utils/heatwordAnswer.js';
import heatwordDate from '../utils/heatwordDate.js';
import { gradeGuess, heatwordMaxGuesses } from '../../src/data/heatword.js';

const router = express.Router();

const dayMs = 86_400_000;

async function resolveChallenge(date, secret) {
    const existing = await DailyChallenge.findOne({ date }).lean();
    if (existing) return existing;

    const fields = { answerWord: heatwordAnswer(date, secret), maxGuesses: heatwordMaxGuesses };
    try {
        return await DailyChallenge.findOneAndUpdate({ date }, { $setOnInsert: fields },
            { upsert: true, returnDocument: 'after' }).lean();
    } catch (error) {
        if (error.code !== 11000) throw error;
        const challenge = await DailyChallenge.findOne({ date }).lean();
        if (!challenge) throw error;
        return challenge;
    }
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
    const daily = await DailyChallenge.findOne({ date }).select('maxGuesses').lean();
    return res.json({ date, round, maxGuesses: daily?.maxGuesses || heatwordMaxGuesses, wordLength: 5 });
});

const validAttemptId = (id) => typeof id === 'string' && /^[a-f0-9-]{36}$/.test(id);
const attemptTime = (attempt) => attempt.finishedAt
    ? Math.max(1, Math.round((attempt.finishedAt - attempt.startedAt) / 1000))
    : null;

router.get('/analytics', authenticate, async (req, res) => {
    const userId = req.user.id;
    const [attempts, scores] = await Promise.all([
        HeatwordAttempt.find({ userId, rankedKey: { $exists: true }, 'guesses.0': { $exists: true } })
            .select('date guesses maxGuesses won startedAt finishedAt').lean(),
        Score.find({ userId, category: 'heatword', puzzleId: 'heatword-daily', verified: true, completed: true,
            guessesUsed: { $gte: 1 }, challengeDate: { $type: 'string' } }).select('challengeDate guessesUsed timeSeconds').lean()
    ]);
    // Older Daily wins can still be recovered from their verified scores.
    const byDate = new Map(scores.map(({ challengeDate, guessesUsed, timeSeconds }) => [challengeDate, {
        date: challengeDate, outcome: 'solved', guessesUsed, maxGuesses: null, timeSeconds
    }]));
    for (const attempt of attempts) {
        byDate.set(attempt.date, {
            date: attempt.date,
            outcome: attempt.finishedAt ? (attempt.won ? 'solved' : 'out-of-guesses') : 'unfinished',
            guessesUsed: attempt.guesses.length,
            maxGuesses: attempt.maxGuesses,
            timeSeconds: attemptTime(attempt)
        });
    }
    return res.json({ attempts: [...byDate.values()].sort((a, b) => b.date.localeCompare(a.date)) });
});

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
        timeSeconds: attemptTime(attempt),
        startedAt: attempt.startedAt,
        solution: attempt.answer,
        answer: finished ? attempt.answer : null
    };
}

router.post('/attempts', rateLimit(40, 60_000), authenticateOptional, async (req, res) => {
    res.set('Cache-Control', 'no-store');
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
        maxGuesses: challenge.maxGuesses || heatwordMaxGuesses,
        startedAt: now
    };
    if (!rankedKey) {
        const expiresAt = new Date(now.getTime() + 2 * dayMs);
        return res.status(201).json(viewAttempt(await HeatwordAttempt.create({ ...fields, expiresAt })));
    }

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

router.put('/complete', rateLimit(40, 60_000), authenticateOptional, async (req, res) => {
    const { attemptId, guesses, timeZone, timeSeconds } = req.body ?? {};
    if (!validAttemptId(attemptId) || !Array.isArray(guesses) || guesses.length < 1 || guesses.length > 6 ||
        !guesses.every(word => typeof word === 'string' && /^[A-Z]{5}$/.test(word)) ||
        !Number.isSafeInteger(timeSeconds) || timeSeconds < 1) {
        return res.status(400).json({ error: 'Provide a completed Heatword round and a valid play time.' });
    }
    const now = new Date();
    const date = heatwordDate(timeZone, now);
    if (!date) return res.status(400).json({ error: 'Invalid time zone.' });
    const filter = { _id: attemptId, date, userId: req.user?.id ?? null };
    if (!req.user) filter.expiresAt = { $gt: now };
    const attempt = await HeatwordAttempt.findOne(filter).lean();
    if (!attempt) return res.status(404).json({ error: 'This daily Heatword attempt expired.' });
    if (attempt.finishedAt) return res.json(viewAttempt(attempt));

    const correctIndex = guesses.indexOf(attempt.answer);
    const won = correctIndex === guesses.length - 1;
    if (guesses.length > attempt.maxGuesses || (correctIndex !== -1 && !won) ||
        (!won && guesses.length !== attempt.maxGuesses) ||
        !attempt.guesses.every((word, index) => guesses[index] === word)) {
        return res.status(400).json({ error: 'The guesses must describe a completed daily Heatword round.' });
    }

    const finishedAt = new Date(attempt.startedAt.getTime() + Math.min(timeSeconds * 1000, now - attempt.startedAt));
    const updated = await HeatwordAttempt.findOneAndUpdate(
        { ...filter, finishedAt: { $exists: false }, guesses: attempt.guesses },
        { $set: { guesses, won, finishedAt } },
        { returnDocument: 'after' }
    );
    const current = updated ?? await HeatwordAttempt.findOne(filter);
    if (!current?.finishedAt) return res.status(409).json({ error: 'The attempt changed. Reopen today’s puzzle to continue.' });
    return res.json(viewAttempt(current));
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
    const filter = { _id: attemptId, date, userId: req.user?.id ?? null };
    if (!req.user) filter.expiresAt = { $gt: now };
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
