export const workspaces = {
    Administrator: ['admin-overview', 'admin-users', 'admin-puzzles'],
    Creator: ['creator-overview', 'creator-puzzles', 'creator-editor', 'creator-feedback'],
    Player: ['player-dashboard'],
    Guest: []
};

export const workspaceScreens = new Set(Object.values(workspaces).flat());

export const screenPaths = {
    home: '/',
    heatword: '/heatword',
    'heatword-infinite': '/heatword/infinite',
    'daily-crossword': '/crossword/mini',
    'daily-crossword-midi': '/crossword/midi',
    'daily-crossword-large': '/crossword/large',
    archive: '/archive',
    login: '/login',
    register: '/register',
    'password-recovery': '/password-recovery',
    'admin-overview': '/admin',
    'admin-users': '/admin/users',
    'admin-puzzles': '/admin/puzzles',
    'creator-overview': '/creator',
    'creator-puzzles': '/creator/puzzles',
    'creator-editor': '/creator/editor',
    'creator-feedback': '/creator/feedback',
    'player-dashboard': '/player'
};

const pathScreens = new Map(Object.entries(screenPaths).map(([screen, path]) => [path, screen]));

export function routeFromLocation({ pathname, search = '', hash = '' }) {
    const resetToken = new URLSearchParams(hash.slice(1)).get('reset') || '';
    if (resetToken) return { screen: 'password-recovery', resetToken };

    const path = pathname === '/index.html' ? '/' : pathname.replace(/\/+$/, '') || '/';
    const archiveMatch = /^\/archive\/([^/]+)$/.exec(path);
    if (archiveMatch) {
        try {
            const puzzleId = decodeURIComponent(archiveMatch[1]);
            if (puzzleId === '.' || puzzleId === '..') return { screen: 'not-found' };
            return { screen: 'archive-game', puzzleId };
        } catch {
            return { screen: 'not-found' };
        }
    }

    const screen = pathScreens.get(path) ?? 'not-found';
    if (screen === 'login') {
        const requestedScreen = pathScreens.get(new URLSearchParams(search).get('next'));
        if (workspaceScreens.has(requestedScreen)) return { screen, returnTo: requestedScreen };
    }
    return { screen };
}

export function routeUrl(screen, { puzzleId, returnTo } = {}) {
    if (screen === 'archive-game') {
        if (typeof puzzleId !== 'string' || !puzzleId || puzzleId === '.' || puzzleId === '..') {
            throw new Error('A valid archive puzzle identifier is required.');
        }
        return `/archive/${encodeURIComponent(puzzleId)}`;
    }
    if (screen === 'login' && workspaceScreens.has(returnTo)) {
        return `/login?${new URLSearchParams({ next: screenPaths[returnTo] })}`;
    }
    if (Object.hasOwn(screenPaths, screen)) return screenPaths[screen];
    throw new Error(`Unknown screen: ${screen}`);
}

export function workspaceRedirect(screen, role, sessionStatus) {
    if (!workspaceScreens.has(screen) || sessionStatus !== 'ready') return null;
    const allowed = Object.hasOwn(workspaces, role) ? workspaces[role] : [];
    if (allowed.includes(screen)) return null;
    if (!role) return { screen: 'login', returnTo: screen };
    return { screen: allowed[0] ?? 'home' };
}

export function screenAfterLogin(role, returnTo) {
    const allowed = Object.hasOwn(workspaces, role) ? workspaces[role] : [];
    return allowed.includes(returnTo) ? returnTo : allowed[0] ?? 'home';
}
