import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { once } from 'node:events';
import test from 'node:test';
import mongoose from 'mongoose';
import createApp from '../server/app.js';
import connectDB from '../server/config/db.js';
import readConfig from '../server/config/env.js';
import rateLimit from '../server/middleware/rateLimit.js';
import HeatwordAttempt from '../server/models/HeatwordAttempt.js';
import User from '../server/models/User.js';
import Session from '../server/models/Session.js';
import Score from '../server/models/Score.js';
import { Puzzle } from '../server/models/Puzzle.js';
import { DailyChallenge } from '../server/models/DailyChallenge.js';
import DailyCrosswordCompletion from '../server/models/DailyCrosswordCompletion.js';
import { crosswords, dailyCrosswordSizes, getDailyCrosswordId, getDailyCrosswordIds } from '../src/data/crosswords.js';
import heatwordAnswer from '../server/utils/heatwordAnswer.js';
import heatwordDate from '../server/utils/heatwordDate.js';

const env = { JWT_SECRET: randomUUID(), MONGODB_URI: 'mongodb://127.0.0.1:27017' };

test('Heatword dates roll over at local midnight even before or after the UTC date changes', () => {
    assert.equal(heatwordDate('Asia/Riyadh', new Date('2026-12-07T20:59:59Z')), '2026-12-07');
    assert.equal(heatwordDate('Asia/Riyadh', new Date('2026-12-07T21:00:00Z')), '2026-12-08');
    assert.equal(heatwordDate('America/Los_Angeles', new Date('2026-12-08T00:00:00Z')), '2026-12-07');
    assert.equal(heatwordDate('Invalid/Zone'), null);
});

test('Daily Heatword hashes the site salt and date into a stable word and avoids consecutive repeats', () => {
    const seed = 'daily-picker-test-key';
    const dates = ['2026-12-15', '2026-12-16', '2026-12-17'];
    assert.deepEqual(dates.map(date => heatwordAnswer(date, seed)), ['QUIET', 'DELTA', 'WHEAT']);
});

test('Daily Crosswords repeat a complete salted rotation for all sizes', async () => {
    const largestPool = Math.max(...Object.keys(dailyCrosswordSizes).map(type =>
        Object.keys(crosswords).filter(id => id.startsWith(`daily-${type}-`)).length));
    const dates = Array.from({ length: largestPool * 2 + 1 }, (_, day) => new Date(Date.UTC(2026, 11, 10 + day)).toISOString().slice(0, 10));
    const dailyIds = await Promise.all(dates.map(date => getDailyCrosswordIds(date)));
    assert.deepEqual(await Promise.all(['2026-12-18', '2026-12-19', '2026-12-20'].map(date => getDailyCrosswordId(date))),
        ['daily-mini-stone', 'daily-mini-brave', 'daily-mini-earth']);
    assert.deepEqual(await Promise.all(['2026-12-19', '2026-12-20', '2026-12-21'].map(date => getDailyCrosswordId(date, 'large'))),
        ['daily-large-art', 'daily-large-weather', 'daily-large-music']);
    const firstExpandedDay = await getDailyCrosswordIds('2026-12-22');
    assert.ok(Object.values(firstExpandedDay).every(id => id.includes('-generated-')));
    for (const [type, { size }] of Object.entries(dailyCrosswordSizes)) {
        const ids = dailyIds.map(daily => daily[type]);
        const pool = Object.keys(crosswords).filter(id => id.startsWith(`daily-${type}-`));
        assert.equal(pool.length, 1000, type);
        assert.equal(new Set(pool.map(id => crosswords[id].solution.join(''))).size, pool.length, type);
        for (let start = 0; start <= ids.length - pool.length; start++) {
            assert.equal(new Set(ids.slice(start, start + pool.length)).size, pool.length);
        }
        for (const [index, id] of ids.entries()) {
            const puzzle = crosswords[id];
            if (index >= pool.length) assert.equal(id, ids[index - pool.length]);
            assert.notEqual(id, ids[index - 1]);
            if (index) assert.notEqual(puzzle.solution.map(letter => letter === '#').join(''),
                crosswords[ids[index - 1]].solution.map(letter => letter === '#').join(''));
            assert.equal(puzzle.size, size);
            assert.equal(puzzle.solution.length, size * size);
            assert.ok(puzzle.entries.every(entry => entry.clue));
            for (const [cell, letter] of puzzle.solution.entries()) {
                if (letter === '#') continue;
                assert.ok(puzzle.entries.some(entry => entry.cells.includes(cell)));
                if (type === 'mini') {
                    assert.ok(puzzle.entries.some(entry => entry.direction === 'Across' && entry.cells.includes(cell)));
                    assert.ok(puzzle.entries.some(entry => entry.direction === 'Down' && entry.cells.includes(cell)));
                }
            }
        }
    }
    const before = heatwordDate('Asia/Riyadh', new Date('2026-12-07T20:59:59Z'));
    const after = heatwordDate('Asia/Riyadh', new Date('2026-12-07T21:00:00Z'));
    const beforeIds = await getDailyCrosswordIds(before);
    const afterIds = await getDailyCrosswordIds(after);
    for (const size of Object.keys(dailyCrosswordSizes)) assert.notEqual(beforeIds[size], afterIds[size]);
});

test('Generated crosswords have unique fills, complete clues and connected entries', () => {
    const grids = new Set();
    const answerSets = new Set();
    for (const [type, { size }] of Object.entries(dailyCrosswordSizes)) {
        const puzzles = Object.entries(crosswords).filter(([id]) => id.startsWith(`daily-${type}-generated-`));
        assert.equal(puzzles.length, type === 'mini' ? 984 : 988);
        for (const [id, puzzle] of puzzles) {
            const grid = puzzle.solution.join('');
            assert.equal(grid.length, size * size, id);
            assert.match(grid, /^[A-Z#]+$/, id);
            assert.ok(!grids.has(grid), id);
            grids.add(grid);

            const answers = puzzle.entries.map(entry => entry.cells.map(cell => puzzle.solution[cell]).join(''));
            const answerSet = [...answers].sort().join(':');
            assert.equal(new Set(answers).size, answers.length, id);
            assert.ok(!answerSets.has(answerSet), id);
            answerSets.add(answerSet);
            assert.ok(puzzle.entries.every(entry => entry.cells.length >= 3 && typeof entry.clue === 'string' && entry.clue.trim()), id);
            assert.equal(new Set(puzzle.entries.map(entry => entry.clue)).size, puzzle.entries.length, id);
            for (const [index, entry] of puzzle.entries.entries()) {
                assert.ok(!new RegExp(`\\b${answers[index]}\\b`, 'i').test(entry.clue), id);
            }

            const memberships = new Map();
            for (const entry of puzzle.entries) {
                for (const cell of entry.cells) {
                    if (!memberships.has(cell)) memberships.set(cell, []);
                    memberships.get(cell).push(entry);
                }
            }
            const openCells = puzzle.solution.filter(letter => letter !== '#').length;
            assert.equal(memberships.size, openCells, id);
            const intersections = [...memberships.values()].filter(entries => entries.length === 2).length;
            if (type === 'mini') assert.equal(intersections, openCells, id);
            if (type === 'midi') {
                assert.ok(puzzle.entries.length >= 8 && openCells >= 27 && intersections >= 8, id);
            }
            if (type === 'large') {
                assert.ok(puzzle.entries.length >= 13 && openCells >= 70 && intersections >= 20, id);
            }

            const visited = new Set([puzzle.entries[0]]);
            for (const entry of visited) {
                for (const cell of entry.cells) {
                    for (const intersecting of memberships.get(cell)) visited.add(intersecting);
                }
            }
            assert.equal(visited.size, puzzle.entries.length, id);
        }
    }
    assert.equal(grids.size, 2960);
});

test('production requires HTTPS and limits proxy trust to loopback', () => {
    const production = { ...env, NODE_ENV: 'production', APP_PUBLIC_URL: 'https://example.test' };
    assert.throws(() => readConfig(production), /Production requires HTTPS/);
    assert.throws(() => readConfig({ ...production, HTTPS_BEHIND_PROXY: 'true', HOST: '0.0.0.0' }), /loopback/);
    const config = readConfig({ ...production, HTTPS_BEHIND_PROXY: 'true' });
    assert.equal(config.host, '127.0.0.1');
    assert.equal(config.sessionCookie.secure, true);
    assert.equal(config.sessionCookie.httpOnly, true);
});

test('rate-limit responses ask the caller to retry', () => {
    const limit = rateLimit(1, 60_000);
    const req = { ip: '127.0.0.1' };
    let result;
    const res = { set(key, value) { assert.equal(key, 'Retry-After'); assert.ok(Number(value) > 0); return this; },
        status(code) { result = code; return this; }, json() {} };
    limit(req, res, () => { result = 200; });
    assert.equal(result, 200);
    limit(req, res, () => assert.fail('Second request should be limited'));
    assert.equal(result, 429);
});

test('launch API flows against a fresh local MongoDB database', async () => {
    const dbName = `brainbites_test_${randomUUID().replaceAll('-', '')}`;
    const config = readConfig({ ...env, MONGODB_URI: `${env.MONGODB_URI}/${dbName}` });
    let server;
    try {
        await mongoose.connect(config.mongoUri, { serverSelectionTimeoutMS: 3000 });
        await Promise.all([User.init(), Session.init(), HeatwordAttempt.init(), Score.init(), Puzzle.init(), DailyChallenge.init()]);
        const today = new Date().toISOString().slice(0, 10);
        await DailyChallenge.create({ date: today, answerWord: 'STONE', maxGuesses: 3 });
        const app = createApp(config);
        let resetToken;
        app.locals.mailer = { async sendPasswordReset(email, token) {
            if (email === 'testplayer@example.test') resetToken = token;
        } };
        server = app.listen(0, '127.0.0.1');
        await once(server, 'listening');
        const base = `http://127.0.0.1:${server.address().port}`;
        async function call(path, { status = 200, method = 'GET', body, cookie } = {}) {
            const response = await fetch(`${base}/api${path}`, { method, headers: {
                ...(body !== undefined && { 'Content-Type': 'application/json' }),
                ...(cookie && { Cookie: cookie })
            }, body: JSON.stringify(body) });
            const data = await response.json();
            assert.equal(response.status, status, `${method} ${path}: ${data.error ?? data.message ?? ''}`);
            return { data, cookie: response.headers.get('set-cookie')?.split(';')[0] };
        }
        const password = 'Local test password!';
        async function account(username, role = 'Player') {
            await call('/auth/register', { status: 201, method: 'POST', body: { username, password, email: `${username}@example.test` } });
            if (role !== 'Player') await User.updateOne({ username }, { $set: { role } });
            const { cookie } = await call('/auth/login', { method: 'POST', body: { usernameOrEmail: username, password } });
            assert.ok(cookie);
            return cookie;
        }

        await call('/health');
        await call('/auth/me', { status: 401 });
        await call('/auth/register', { status: 400, method: 'POST', body: { username: 'longpass', email: 'long@example.test', password: 'é'.repeat(37) } });
        const player = await account('testplayer');
        const creator = await account('testcreator', 'Creator');
        const admin = await account('testadmin', 'Administrator');
        const { data: dailyBefore } = await call('/daily-completions', { cookie: player });
        assert.deepEqual(dailyBefore, {
            date: today, heatwordDate: today, heatword: null, crossword: null,
            crosswords: { mini: null, midi: null, large: null }
        });
        await call('/daily-completions', { status: 401 });
        const todayCrosswordIds = await getDailyCrosswordIds(today);
        const todayCrosswordId = todayCrosswordIds.mini;
        const crossword = { date: today, timeSeconds: 32, grid: crosswords[todayCrosswordId].solution.join('') };
        assert.deepEqual((await call('/daily-completions/crossword')).data, { date: today, puzzleId: todayCrosswordId });
        assert.deepEqual((await call('/daily-completions/crossword?size=all')).data, { date: today, puzzleIds: todayCrosswordIds });
        assert.deepEqual((await call('/daily-completions/crossword?size=midi')).data, { date: today, puzzleId: todayCrosswordIds.midi });
        await call('/daily-completions/crossword?size=invalid', { status: 400 });
        await call('/daily-completions/crossword?timeZone=Invalid%2FZone', { status: 400 });
        const saveCrossword = (body, status) => call('/daily-completions/crossword', { method: 'PUT', status, body, cookie: player });
        await saveCrossword({ ...crossword, grid: 'INVALID' }, 400);
        await saveCrossword({ ...crossword, size: 'invalid' }, 400);
        await saveCrossword({ ...crossword, date: '2000-01-01' }, 409);
        await saveCrossword({ ...crossword, timeZone: 'Invalid/Zone' }, 400);
        await saveCrossword({ ...crossword, grid: crosswords['mini-crossword'].solution.join('') }, 400);
        const { data: crosswordPlayer } = await call('/auth/me', { cookie: player });
        await DailyCrosswordCompletion.create({ _id: `${crosswordPlayer.user.id}:${today}`, timeSeconds: 99 });
        assert.equal((await call('/daily-completions', { cookie: player })).data.crossword, null);
        await saveCrossword(crossword, 200);
        const { data: repeatedCrossword } = await saveCrossword({ ...crossword, timeSeconds: 40 }, 200);
        assert.equal(repeatedCrossword.crossword.timeSeconds, 32);
        assert.deepEqual((await call('/daily-completions', { cookie: player })).data.crosswords,
            { mini: { timeSeconds: 32 }, midi: null, large: null });
        const solvedCrosswords = { mini: { timeSeconds: 32 }, midi: { timeSeconds: 65 }, large: { timeSeconds: 100 } };
        for (const size of ['midi', 'large']) {
            await saveCrossword({ ...crossword, size }, 400);
            const submission = { date: today, size, grid: crosswords[todayCrosswordIds[size]].solution.join(''), ...solvedCrosswords[size] };
            await saveCrossword(submission, 200);
            const { data } = await saveCrossword({ ...submission, timeSeconds: 200 }, 200);
            assert.deepEqual(data.crossword, solvedCrosswords[size]);
        }
        await call('/auth/me', { cookie: player });
        await call('/users', { cookie: player, status: 403 });
        await call('/users', { cookie: admin });
        const { data: administrator } = await call('/auth/me', { cookie: admin });
        const adminId = administrator.user.id.toUpperCase();
        await call(`/users/${adminId}/status`, { status: 409, method: 'PATCH', cookie: admin, body: { active: false } });
        await call(`/users/${adminId}/role`, { status: 409, method: 'PATCH', cookie: admin, body: { role: 'Player' } });

        const { data: draft } = await call('/workspace/creator/puzzles', { method: 'POST', status: 201, cookie: creator,
            body: { title: 'Test riddle', instructions: 'The color of a clear daytime sky.', answer: 'Blue' } });
        const id = draft.puzzle._id;
        await call(`/puzzles/${id}`, { status: 404 });
        await call(`/workspace/creator/puzzles/${id}/publication`, { method: 'PATCH', cookie: creator, body: { published: true } });
        const { data: catalog } = await call('/puzzles?limit=1');
        assert.equal(catalog.puzzles[0].hasAnswer, true);
        assert.equal(catalog.puzzles[0].answer, undefined);
        assert.equal(catalog.puzzles[0].content, undefined);
        const { data: detail } = await call(`/puzzles/${id}`);
        assert.equal(detail.puzzle.answer, undefined);
        assert.equal((await call(`/puzzles/${id}/answer`, { method: 'POST', body: { answer: ' blue ' } })).data.correct, true);

        const { data: attempt } = await call('/heatword/attempts', { method: 'POST', cookie: player, body: { round: 0 } });
        assert.equal(attempt.ranked, true);
        assert.equal(attempt.answer, null);
        assert.equal(attempt.solution, 'STONE');
        assert.ok(attempt.startedAt);
        assert.equal((await HeatwordAttempt.findById(attempt.id).lean()).expiresAt, undefined);
        assert.deepEqual((await call('/heatword/analytics', { cookie: player })).data.attempts, []);
        const { data: firstGuess } = await call('/heatword/guess', { method: 'POST', cookie: player,
            body: { attemptId: attempt.id, guess: 'OXNXS', expectedGuesses: 0 } });
        assert.deepEqual(firstGuess.guesses[0].colors, ['present-warm', 'warm', 'present-hot', 'cold', 'present']);
        assert.equal(firstGuess.answer, null);
        assert.deepEqual((await call('/heatword/analytics', { cookie: player })).data.attempts, [
            { date: today, outcome: 'unfinished', guessesUsed: 1, maxGuesses: 3, timeSeconds: null }
        ]);
        const { data: resumed } = await call('/heatword/attempts', { method: 'POST', cookie: player, body: { round: 0 } });
        assert.equal(resumed.id, attempt.id);
        assert.equal(resumed.guesses.length, 1);
        const winningSubmission = { attemptId: attempt.id, guesses: ['OXNXS', 'STONE'], timeSeconds: 1 };
        await call('/heatword/complete', { method: 'PUT', cookie: creator, body: winningSubmission, status: 404 });
        await call('/heatword/complete', { method: 'PUT', cookie: player,
            body: { ...winningSubmission, guesses: ['OTHER', 'STONE'] }, status: 400 });
        const { data: win } = await call('/heatword/complete', { method: 'PUT', cookie: player, body: winningSubmission });
        assert.equal(win.won, true);
        assert.deepEqual((await call('/heatword/complete', { method: 'PUT', cookie: player, body: winningSubmission })).data, win);
        assert.ok(win.timeSeconds >= 1);
        assert.equal(win.date, today);
        const { data: dailyAfter } = await call('/daily-completions', { cookie: player });
        assert.deepEqual(dailyAfter, {
            date: today, heatwordDate: today,
            heatword: { timeSeconds: win.timeSeconds, guessesUsed: 2, won: true, guessColors: win.guesses.map(({ colors }) => colors) },
            crossword: { timeSeconds: 32 },
            crosswords: solvedCrosswords
        });
        assert.deepEqual((await call('/daily-completions', { cookie: creator })).data, dailyBefore);

        const { data: creatorAttempt } = await call('/heatword/attempts', { method: 'POST', cookie: creator, body: {} });
        const creatorComplete = (guesses, status = 200) => call('/heatword/complete', { method: 'PUT', cookie: creator,
            body: { attemptId: creatorAttempt.id, guesses, timeSeconds: 1 }, status });
        await creatorComplete(['AAAAA', 'BBBBB'], 400);
        await creatorComplete(['STONE', 'AAAAA'], 400);
        assert.deepEqual((await HeatwordAttempt.findById(creatorAttempt.id).lean()).guesses, []);
        assert.equal((await call('/daily-completions', { cookie: creator })).data.heatword, null);
        const { data: loss } = await creatorComplete(['AAAAA', 'BBBBB', 'CCCCC']);
        assert.equal(loss.finished, true);
        assert.equal(loss.won, false);
        const { data: creatorResults } = await call('/daily-completions', { cookie: creator });
        assert.deepEqual(creatorResults.heatword, {
            timeSeconds: loss.timeSeconds, guessesUsed: 3, won: false,
            guessColors: loss.guesses.map(({ colors }) => colors)
        });

        const now = new Date();
        const timeZone = ['Pacific/Kiritimati', 'Pacific/Pago_Pago'].find(zone => heatwordDate(zone, now) !== today);
        const localDate = heatwordDate(timeZone, now);
        const localQuery = `?timeZone=${encodeURIComponent(timeZone)}`;
        assert.deepEqual((await call(`/heatword/daily${localQuery}`)).data, { date: localDate, round: 0, maxGuesses: 3, wordLength: 5 });
        assert.equal(await DailyChallenge.countDocuments({ date: localDate }), 0);
        await call('/heatword/attempts', { method: 'POST', body: { round: 1 }, status: 400 });
        await call('/heatword/attempts', { method: 'POST', body: { timeZone: 'Invalid/Zone' }, status: 400 });
        const startGuest = () => call('/heatword/attempts', { method: 'POST', body: { timeZone }, status: 201 });
        const [{ data: guestAttempt }, { data: otherGuest }] = await Promise.all([startGuest(), startGuest()]);
        assert.equal(guestAttempt.date, localDate);
        assert.equal(guestAttempt.answer, null);
        assert.equal(await DailyChallenge.countDocuments({ date: localDate }), 1);
        const wordSeed = config.jwtSecret;
        const localAnswer = heatwordAnswer(localDate, wordSeed);
        assert.equal((await DailyChallenge.findOne({ date: localDate }).lean()).answerWord, localAnswer);
        assert.equal((await HeatwordAttempt.findById(otherGuest.id).lean()).answer, localAnswer);

        try {
            config.jwtSecret = randomUUID();
            const { data: afterKeyChange } = await startGuest();
            assert.equal((await HeatwordAttempt.findById(afterKeyChange.id).lean()).answer, localAnswer);
        } finally {
            config.jwtSecret = wordSeed;
        }
        const guestGuess = { attemptId: guestAttempt.id, guess: 'STONE', expectedGuesses: 0 };
        await call('/heatword/guess', { method: 'POST', body: guestGuess, status: 404 });
        await call('/heatword/guess', { method: 'POST', body: { ...guestGuess, timeZone } });
        const { data: resumedGuest } = await call('/heatword/attempts', { method: 'POST', body: { timeZone, attemptId: guestAttempt.id } });
        assert.equal(resumedGuest.id, guestAttempt.id);
        assert.equal(resumedGuest.guesses[0].word, 'STONE');
        const { data: guestWin } = await call('/heatword/complete', { method: 'PUT',
            body: { attemptId: guestAttempt.id, guesses: ['STONE', localAnswer], timeSeconds: 1, timeZone } });
        assert.equal(guestWin.won, true);
        assert.equal(guestWin.ranked, false);
        const { data: localAttempt } = await call('/heatword/attempts', { method: 'POST', body: { timeZone }, cookie: player });
        assert.equal(localAttempt.date, localDate);
        assert.notEqual(localAttempt.id, attempt.id);
        const localGuess = { attemptId: localAttempt.id, guesses: [localAnswer], timeSeconds: 1, timeZone };
        await call('/heatword/complete', { method: 'PUT', body: localGuess, cookie: player });
        const { data: localResults } = await call(`/daily-completions${localQuery}`, { cookie: player });
        assert.equal(localResults.date, localDate);
        assert.equal(localResults.heatwordDate, localDate);
        assert.equal(localResults.heatword.guessesUsed, 1);
        assert.equal(localResults.crossword, null);
        assert.deepEqual(localResults.crosswords, { mini: null, midi: null, large: null });
        await saveCrossword({ ...crossword, timeZone }, 409);
        await saveCrossword({ ...crossword, date: localDate, timeZone }, 400);
        const localCrosswordId = await getDailyCrosswordId(localDate);
        assert.deepEqual((await call(`/daily-completions/crossword${localQuery}`)).data, { date: localDate, puzzleId: localCrosswordId });
        const localCrosswordIds = await getDailyCrosswordIds(localDate);
        assert.deepEqual((await call(`/daily-completions/crossword${localQuery}&size=all`)).data,
            { date: localDate, puzzleIds: localCrosswordIds });
        const localCrossword = {
            date: localDate, timeZone, timeSeconds: 45,
            grid: crosswords[localCrosswordId].solution.join('')
        };
        await saveCrossword(localCrossword, 200);
        await saveCrossword({ ...localCrossword, size: 'large', grid: crosswords[todayCrosswordIds.large].solution.join('') }, 400);
        await saveCrossword({ ...localCrossword, size: 'large', grid: crosswords[localCrosswordIds.large].solution.join('') }, 200);
        assert.deepEqual((await call(`/daily-completions${localQuery}`, { cookie: player })).data.crossword, { timeSeconds: 45 });
        assert.deepEqual((await call(`/daily-completions${localQuery}`, { cookie: player })).data.crosswords,
            { mini: { timeSeconds: 45 }, midi: null, large: { timeSeconds: 45 } });
        assert.deepEqual((await call('/daily-completions', { cookie: player })).data.crosswords, solvedCrosswords);

        await call('/scores', { method: 'POST', cookie: player, body: { attemptId: attempt.id }, status: 404 });
        await call('/leaderboard', { status: 404 });
        await call('/dashboard/stats', { cookie: player, status: 404 });
        await call('/workspace/admin/scores', { cookie: admin, status: 404 });
        await call('/admin/audit', { cookie: admin, status: 404 });
        assert.equal(await Score.countDocuments(), 0);

        await call('/heatword/analytics', { status: 401 });
        const { data: playerProfile } = await call('/auth/me', { cookie: player });
        const playerId = playerProfile.user.id;
        const historicalAttempt = {
            rankedKey: `${playerId}:2000-01-02`, userId: playerId, date: '2000-01-02',
            startedAt: new Date('2000-01-02T09:00:00Z'), expiresAt: new Date(Date.now() + 86_400_000),
            answer: 'STONE', maxGuesses: 3
        };
        const pastLoss = await HeatwordAttempt.create({ ...historicalAttempt,
            finishedAt: new Date('2000-01-02T09:00:20Z'), guesses: ['AAAAA', 'BBBBB', 'CCCCC'] });
        await HeatwordAttempt.create({ ...historicalAttempt, rankedKey: `${playerId}:2000-01-03`, date: '2000-01-03',
            startedAt: new Date('2000-01-03T09:00:00Z'), maxGuesses: 6, guesses: ['AAAAA'] });
        const historicalScore = { userId: playerId, username: 'testplayer', category: 'heatword',
            points: 20, timeSeconds: 30, guessesUsed: 2, verified: true };
        await Score.create({ ...historicalScore, puzzleId: 'heatword-daily', challengeDate: '2000-01-01' });
        await Score.create({ ...historicalScore, puzzleId: 'heatword-infinite', challengeDate: '2000-01-04' });
        await Score.create({ ...historicalScore, puzzleId: 'heatword-daily', challengeDate: '2000-01-05', guessesUsed: 0 });

        await connectDB(config.mongoUri);
        assert.equal((await HeatwordAttempt.findById(pastLoss.id).lean()).expiresAt, undefined);
        assert.ok((await HeatwordAttempt.findById(guestAttempt.id).lean()).expiresAt instanceof Date);
        const { data: analytics } = await call('/heatword/analytics', { cookie: player });
        assert.deepEqual(analytics.attempts, [
            { date: today, outcome: 'solved', guessesUsed: 2, maxGuesses: 3, timeSeconds: win.timeSeconds },
            { date: localDate, outcome: 'solved', guessesUsed: 1, maxGuesses: 3, timeSeconds: localResults.heatword.timeSeconds },
            { date: '2000-01-03', outcome: 'unfinished', guessesUsed: 1, maxGuesses: 6, timeSeconds: null },
            { date: '2000-01-02', outcome: 'out-of-guesses', guessesUsed: 3, maxGuesses: 3, timeSeconds: 20 },
            { date: '2000-01-01', outcome: 'solved', guessesUsed: 2, maxGuesses: null, timeSeconds: 30 }
        ].sort((a, b) => b.date.localeCompare(a.date)));
        const { data: otherAnalytics } = await call('/heatword/analytics', { cookie: creator });
        assert.deepEqual(otherAnalytics.attempts, [
            { date: today, outcome: 'out-of-guesses', guessesUsed: 3, maxGuesses: 3, timeSeconds: loss.timeSeconds }
        ]);

        await call('/auth/password-reset/request', { status: 202, method: 'POST', body: { email: 'testplayer@example.test' } });
        assert.match(resetToken, /^[a-f0-9]{64}$/);
        const newPassword = 'New local test password!';
        await call('/auth/password-reset', { method: 'POST', body: { token: resetToken, password: newPassword } });
        await call('/auth/me', { status: 401, cookie: player });
        await call('/auth/password-reset', { status: 400, method: 'POST', body: { token: resetToken, password: newPassword } });
        const { cookie: newSession } = await call('/auth/login', { method: 'POST', body: { usernameOrEmail: 'testplayer', password: newPassword } });
        await call('/auth/logout', { method: 'POST', cookie: newSession });
        await call('/auth/me', { status: 401, cookie: newSession });
    } finally {
        if (server) await new Promise((resolve) => server.close(resolve));
        if (mongoose.connection.name === dbName && mongoose.connection.readyState === 1) await mongoose.connection.dropDatabase();
        await mongoose.disconnect();
    }
});
