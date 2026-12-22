import assert from 'node:assert/strict';
import test from 'node:test';
import { readFile } from 'node:fs/promises';
import { routeFromLocation, routeUrl, screenAfterLogin, screenPaths, workspaceRedirect } from '../src/navigation.js';

const readRoute = path => routeFromLocation(new URL(path, 'https://brainbites.example'));

test('every screen has a reloadable URL and archive identifiers survive navigation', () => {
    for (const [screen, path] of Object.entries(screenPaths)) {
        assert.equal(routeUrl(screen), path);
        assert.equal(readRoute(path).screen, screen);
    }
    const puzzleId = 'quiz with spaces & symbols';
    assert.deepEqual(readRoute(routeUrl('archive-game', { puzzleId })), { screen: 'archive-game', puzzleId });
    assert.equal(readRoute('/archive/%E0%A4%A').screen, 'not-found');
    assert.equal(readRoute('/unknown').screen, 'not-found');
    assert.equal(readRoute('/index.html').screen, 'home');
    assert.throws(() => routeUrl('archive-game'));
});

test('protected routes wait for session verification and return to an authorized workspace after login', () => {
    const requested = 'admin-users';
    assert.equal(workspaceRedirect(requested, undefined, 'loading'), null);
    assert.equal(workspaceRedirect(requested, undefined, 'unavailable'), null);
    const login = workspaceRedirect(requested, undefined, 'ready');
    assert.deepEqual(login, { screen: 'login', returnTo: requested });
    assert.deepEqual(readRoute(routeUrl(login.screen, login)), login);
    assert.equal(screenAfterLogin('Administrator', readRoute(routeUrl(login.screen, login)).returnTo), 'admin-users');
    assert.equal(screenAfterLogin('Player', requested), 'player-dashboard');
    assert.equal(workspaceRedirect(requested, 'Administrator', 'ready'), null);
    assert.deepEqual(workspaceRedirect(requested, 'Player', 'ready'), { screen: 'player-dashboard' });
    assert.deepEqual(workspaceRedirect('creator-editor', 'Administrator', 'ready'), { screen: 'admin-overview' });
    assert.equal(workspaceRedirect('heatword', undefined, 'ready'), null);
    assert.deepEqual(readRoute('/login?next=https://example.com/admin/users'), { screen: 'login' });
    assert.deepEqual(readRoute('/login?next=//example.com/admin/users'), { screen: 'login' });
});

test('password reset email fragments remain compatible with URL-based routing', () => {
    assert.deepEqual(readRoute('/#reset=old-token'), { screen: 'password-recovery', resetToken: 'old-token' });
    assert.deepEqual(readRoute('/password-recovery#reset=new-token'), { screen: 'password-recovery', resetToken: 'new-token' });
    assert.deepEqual(readRoute('/password-recovery'), { screen: 'password-recovery' });
    assert.deepEqual(readRoute('/crossword/large#main-content'), { screen: 'daily-crossword-large' });
});

test('Vercel serves the app on direct frontend routes while preserving API rewrites', async () => {
    const config = JSON.parse(await readFile(new URL('../vercel.json', import.meta.url), 'utf8'));
    for (const path of [...Object.values(screenPaths).filter(path => path !== '/'), '/archive/example-puzzle']) {
        const matches = config.rewrites.filter(rule => {
            const pattern = rule.source.replace(/:[a-zA-Z]+/g, '[^/]+');
            return new RegExp(`^${pattern}$`).test(path);
        });
        assert.ok(matches.some(rule => rule.destination === '/index.html'), path);
    }
    assert.deepEqual(config.rewrites[0], { source: '/api/:__brainbitesRoute*', destination: '/api/brainbites' });
});
