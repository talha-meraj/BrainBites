import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { once } from 'node:events';
import { createServer, request } from 'node:http';
import test from 'node:test';
import mongoose from 'mongoose';
import handler from '../api/brainbites.js';
import readConfig from '../server/config/env.js';
import { Puzzle } from '../server/models/Puzzle.js';
import { DailyChallenge } from '../server/models/DailyChallenge.js';

test('Vercel preview uses a secure session and its own deployment URL', () => {
    const env = {
        MONGODB_URI: 'mongodb://127.0.0.1:27017/brainbites',
        JWT_SECRET: randomUUID(),
        VERCEL_ENV: 'preview',
        VERCEL_URL: 'brainbites-preview.vercel.app',
        VERCEL_PROJECT_PRODUCTION_URL: 'brainbites.example.com'
    };
    const config = readConfig(env, { vercel: true });
    assert.equal(config.publicOrigin, 'https://brainbites-preview.vercel.app');
    assert.equal(config.sessionCookie.secure, true);
    assert.equal(config.tls, null);
    assert.equal(readConfig({ ...env, VERCEL_ENV: 'development' }, { vercel: true }).sessionCookie.secure, false);
});

test('Vercel handler serves rewritten API routes with query strings and secure cookies', async () => {
    const dbName = `brainbites_vercel_${randomUUID().replaceAll('-', '')}`;
    Object.assign(process.env, {
        VERCEL_ENV: 'preview',
        VERCEL_URL: 'brainbites-preview.vercel.app',
        MONGODB_URI: `mongodb://127.0.0.1:27017/${dbName}`,
        JWT_SECRET: randomUUID(),
        APP_PUBLIC_URL: '',
        SMTP_URL: ''
    });
    const host = 'brainbites-branch.vercel.app';
    const server = createServer(handler).listen(0, '127.0.0.1');
    await once(server, 'listening');

    function call(path, { body, cookie, https = true, method = body ? 'POST' : 'GET' } = {}) {
        return new Promise((resolve, reject) => {
            const req = request({ hostname: '127.0.0.1', port: server.address().port, path,
                method, headers: {
                    Host: host,
                    'X-Forwarded-Proto': https ? 'https' : 'http',
                    'X-Forwarded-For': '203.0.113.4',
                    ...(body && { 'Content-Type': 'application/json', Origin: `https://${host}` }),
                    ...(cookie && { Cookie: cookie })
                } }, (response) => {
                let data = '';
                response.setEncoding('utf8');
                response.on('data', (chunk) => { data += chunk; });
                response.on('end', () => {
                    try { resolve({ status: response.statusCode, headers: response.headers, data: JSON.parse(data) }); }
                    catch (error) { reject(error); }
                });
                response.on('error', reject);
            });
            req.on('error', reject);
            req.end(body ? JSON.stringify(body) : undefined);
        });
    }

    try {
        const health = await Promise.all([call('/api/brainbites?__brainbitesRoute=health'), call('/api/health')]);
        assert.deepEqual(health.map(({ status }) => status), [200, 200]);
        assert.equal((await call('/api/health', { https: false })).status, 400);
        await Puzzle.create([{ title: 'Preview One', status: 'Published' }, { title: 'Preview Two', status: 'Published' }]);
        const catalog = await call('/api/brainbites?__brainbitesRoute=puzzles&limit=1');
        assert.equal(catalog.status, 200);
        assert.equal(catalog.data.puzzles.length, 1);
        assert.equal(catalog.data.hasMore, true);

        const username = 'previewplayer';
        const password = 'Preview-only test password!';
        const registered = await call('/api/brainbites?__brainbitesRoute=auth%2Fregister', {
            body: { username, email: 'preview@example.test', password }
        });
        assert.equal(registered.status, 201);
        const login = await call('/api/auth/login', { body: { usernameOrEmail: username, password } });
        assert.equal(login.status, 200);
        const cookie = login.headers['set-cookie'][0];
        assert.match(cookie, /; Secure/);
        assert.match(cookie, /; HttpOnly/);
        const session = cookie.split(';')[0];
        const profile = await call('/api/auth/me', { cookie: session });
        assert.equal(profile.data.user.username, username);
        await DailyChallenge.create({ date: new Date().toISOString().slice(0, 10), answerWord: 'BRAVE' });
        const attempt = await call('/api/brainbites?__brainbitesRoute=heatword%2Fattempts', { body: { round: 0 }, cookie: session });
        assert.equal(attempt.data.ranked, true);
        const win = await call('/api/heatword/complete', {
            method: 'PUT', body: { attemptId: attempt.data.id, guesses: ['BRAVE'], timeSeconds: 1 }, cookie: session
        });
        assert.equal(win.data.won, true);
        const analytics = await call('/api/brainbites?__brainbitesRoute=heatword%2Fanalytics', { cookie: session });
        assert.deepEqual(analytics.data.attempts, [{ date: win.data.date, outcome: 'solved', guessesUsed: 1, maxGuesses: 3, timeSeconds: win.data.timeSeconds }]);
        assert.equal((await call('/api/brainbites?__brainbitesRoute=scores', { body: { attemptId: attempt.data.id }, cookie: session })).status, 404);
    } finally {
        await new Promise((resolve) => server.close(resolve));
        if (mongoose.connection.name === dbName && mongoose.connection.readyState === 1) await mongoose.connection.dropDatabase();
        await mongoose.disconnect();
    }
});
