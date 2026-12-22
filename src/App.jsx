import { useCallback, useEffect, useRef, useState } from 'react';
import apiFetch from './api';
import Navbar from './components/layout/Navbar';
import Footer from './components/layout/Footer';
import Home from './components/sections/Home';
import Login from './components/sections/Login';
import Register from './components/sections/Register';
import PasswordRecovery from './components/sections/PasswordRecovery';
import Help from './components/sections/Help';
import Archive from './components/sections/Archive';
import ArchiveGame from './components/sections/ArchiveGame';
import Heatword from './components/sections/Heatword';
import WorkspaceDemo from './components/sections/WorkspaceDemo';
import useDailyCompletions from './useDailyCompletions';
import { dailyCrosswordSizes } from './data/crosswords';
import { routeFromLocation, routeUrl, screenAfterLogin, workspaceRedirect, workspaces, workspaceScreens } from './navigation.js';

const gameScreens = new Set(['heatword', 'heatword-infinite', 'archive-game',
    ...Object.values(dailyCrosswordSizes).map(({ screen }) => screen)]);

/**
 * BrainBites Root Application Component
 * -------------------------------------
 */
export default function App() {
    // Theme state persisted in localStorage
    const [theme, setTheme] = useState(() => {
        return localStorage.getItem('bb_theme') || 'light';
    });

    const [route, setRoute] = useState(() => routeFromLocation(window.location));
    const [showHelp, setShowHelp] = useState(false);
    const helpTrigger = useRef(null);
    const [accountNotice, setAccountNotice] = useState('');

    const [session, setSession] = useState(null);
    const [sessionStatus, setSessionStatus] = useState('loading');
    const [logoutError, setLogoutError] = useState('');
    const sessionCheck = useRef(null);
    const user = session?.user;
    const dailyCompletions = useDailyCompletions(user?.id);
    const signedIn = Boolean(user);
    const allowedWorkspace = workspaces[user?.role] ?? [];
    const redirect = workspaceRedirect(route.screen, user?.role, sessionStatus);
    const redirectScreen = redirect?.screen;
    const redirectReturnTo = redirect?.returnTo;
    const waitingForSession = (workspaceScreens.has(route.screen) && sessionStatus !== 'ready') ||
        (gameScreens.has(route.screen) && sessionStatus === 'loading');
    const currentScreen = waitingForSession || redirectScreen ? null : route.screen;
    const resetToken = route.resetToken ?? '';
    const dailyCrosswordSize = Object.keys(dailyCrosswordSizes).find(size => dailyCrosswordSizes[size].screen === currentScreen);
    const dailyCrosswordId = dailyCompletions.crosswordIds?.[dailyCrosswordSize];

    const setScreen = useCallback((screen, options = {}) => {
        const url = routeUrl(screen, options);
        const { pathname, search, hash } = window.location;
        if (url !== pathname + search + hash) {
            if (options.replace) window.history.replaceState(null, '', url);
            else {
                window.history.pushState(null, '', url);
                window.scrollTo(0, 0);
            }
        }
        setRoute(routeFromLocation(window.location));
        setShowHelp(false);
    }, []);

    useEffect(() => {
        if (redirectScreen) setScreen(redirectScreen, { replace: true, returnTo: redirectReturnTo });
    }, [redirectScreen, redirectReturnTo, setScreen]);

    useEffect(() => {
        const readLocation = () => {
            setRoute(routeFromLocation(window.location));
            setShowHelp(false);
        };
        window.addEventListener('popstate', readLocation);
        window.addEventListener('hashchange', readLocation);
        return () => {
            window.removeEventListener('popstate', readLocation);
            window.removeEventListener('hashchange', readLocation);
        };
    }, []);

    const playArchivedPuzzle = (puzzleId) => {
        setScreen('archive-game', { puzzleId });
    };

    const openHelp = (trigger) => {
        helpTrigger.current = trigger;
        setShowHelp(true);
    };

    const closeHelp = () => {
        setShowHelp(false);
        helpTrigger.current?.focus({ preventScroll: true });
    };

    const refreshSession = useCallback(async () => {
        sessionCheck.current?.abort();
        const controller = new AbortController();
        sessionCheck.current = controller;

        try {
            const response = await apiFetch('/auth/me', { signal: controller.signal, cache: 'no-store' });
            if (response.status === 401 || response.status === 403) {
                if (!controller.signal.aborted) {
                    setSession(null);
                    setSessionStatus('ready');
                }
            } else if (response.ok) {
                const data = await response.json();
                if (!controller.signal.aborted) {
                    setSession(data);
                    setSessionStatus('ready');
                }
            } else {
                throw new Error(`Session verification failed (${response.status}).`);
            }
        } catch (error) {
            if (!controller.signal.aborted) {
                setSession(previous => previous?.expiresAt && Date.parse(previous.expiresAt) <= Date.now() ? null : previous);
                setSessionStatus(previous => previous === 'ready' ? previous : 'unavailable');
                console.error('Session refresh error:', error);
            }
        } finally {
            if (sessionCheck.current === controller) sessionCheck.current = null;
        }
    }, []);

    useEffect(() => {
        const refreshWhenVisible = () => {
            if (!document.hidden) refreshSession();
        };
        refreshSession();
        window.addEventListener('focus', refreshWhenVisible);
        window.addEventListener('pageshow', refreshWhenVisible);
        document.addEventListener('visibilitychange', refreshWhenVisible);
        return () => {
            window.removeEventListener('focus', refreshWhenVisible);
            window.removeEventListener('pageshow', refreshWhenVisible);
            document.removeEventListener('visibilitychange', refreshWhenVisible);
            sessionCheck.current?.abort();
        };
    }, [refreshSession]);

    useEffect(() => {
        if (!signedIn) return;
        const timer = window.setInterval(() => {
            if (!document.hidden) refreshSession();
        }, 30_000);
        return () => window.clearInterval(timer);
    }, [signedIn, refreshSession]);

    const expiresAt = session?.expiresAt;
    useEffect(() => {
        if (!expiresAt) return;
        const remaining = Date.parse(expiresAt) - Date.now();
        if (remaining > 2_147_483_647) return;
        const timer = window.setTimeout(refreshSession, Math.max(0, remaining));
        return () => window.clearTimeout(timer);
    }, [expiresAt, refreshSession]);

    // Synchronize HTML root data-theme attribute whenever theme changes
    useEffect(() => {
        document.documentElement.setAttribute('data-theme', theme);
        localStorage.setItem('bb_theme', theme);
    }, [theme]);

    // Toggle between light and dark modes
    const toggleTheme = () => {
        setTheme((prev) => (prev === 'light' ? 'dark' : 'light'));
    };

    const handleLogin = (newSession) => {
        sessionCheck.current?.abort();
        setLogoutError('');
        setAccountNotice('');
        setSession(newSession);
        setSessionStatus('ready');
        const location = routeFromLocation(window.location);
        if (location.screen === 'login') {
            setScreen(screenAfterLogin(newSession.user.role, location.returnTo), { replace: true });
        }
    };

    const exitPasswordRecovery = (notice = '') => {
        setAccountNotice(notice);
        if (notice) refreshSession();
        setScreen('login', { replace: Boolean(resetToken) });
    };

    // Log out through the backend and clear the authenticated UI state
    const handleLogout = async () => {
        setLogoutError('');
        try {
            const response = await apiFetch('/auth/logout', { method: 'POST' });

            if (!response.ok) {
                setLogoutError('Unable to log out. Please try again.');
                return;
            }

            sessionCheck.current?.abort();
            setSession(null);
            setSessionStatus('ready');
            setScreen('home', { replace: true });
        } catch (error) {
            console.error('Logout error:', error);
            setLogoutError('Unable to log out. Please try again.');
        }
    };

    return (
        <div className={`app ${theme === 'dark' ? 'dark' : ''}`}>
            {/* Skip to Content Link for Keyboard and Screen-Reader Accessibility */}
            <a
                className="skip-link"
                href="#main-content"
                onClick={(event) => {
                    event.preventDefault();
                    document.getElementById('main-content')?.focus();
                }}
                style={{
                    position: 'fixed',
                    top: '-80px',
                    left: '16px'
                }}
            >
                Skip to content
            </a>

            <Navbar
                currentScreen={currentScreen}
                setScreen={setScreen}
                user={user}
                theme={theme}
                toggleTheme={toggleTheme}
                onLogout={handleLogout}
                onOpenHelp={openHelp}
                onOpenWorkspace={() => setScreen(allowedWorkspace[0] ?? 'home')}
                workspaceScreens={allowedWorkspace}
            />

            {/* Main Content View Switcher */}
            <main id="main-content" tabIndex={-1}>
                {logoutError && <p role="alert">{logoutError}</p>}
                {accountNotice && currentScreen === 'login' && <p role="status">{accountNotice}</p>}
                {!currentScreen && (sessionStatus === 'unavailable' ? (
                    <div role="status">Unable to verify your session. <button type="button" onClick={refreshSession}>Try again</button></div>
                ) : <p role="status">Checking your session…</p>)}
                {currentScreen === 'not-found' && (
                    <div><h1>Page not found</h1><button type="button" onClick={() => setScreen('home')}>Back to home</button></div>
                )}

                {currentScreen === 'home' && (
                    <Home setScreen={setScreen} dailyCompletions={dailyCompletions} />
                )}

                {currentScreen === 'login' && (
                    <Login
                        setScreen={setScreen}
                        onLogin={handleLogin}
                    />
                )}

                {currentScreen === 'register' && (
                    <Register setScreen={setScreen} />
                )}

                {currentScreen === 'password-recovery' && (
                    <PasswordRecovery key={resetToken || 'request'} token={resetToken} onReset={exitPasswordRecovery} onBack={() => exitPasswordRecovery()} />
                )}

                {currentScreen === 'archive' && (
                    <Archive onPlay={playArchivedPuzzle} />
                )}

                {currentScreen === 'archive-game' && (
                    <ArchiveGame
                        key={route.puzzleId}
                        puzzleId={route.puzzleId}
                        setScreen={setScreen}
                        playerId={user?.id}
                    />
                )}

                {dailyCrosswordSize && (dailyCrosswordId ? (
                    <ArchiveGame
                        key={`${dailyCompletions.date}:${dailyCrosswordId}:${user?.id ?? 'guest'}`}
                        puzzleId={dailyCrosswordId}
                        setScreen={setScreen}
                        playerId={user?.id}
                        daily
                        completion={dailyCompletions.crosswords[dailyCrosswordSize]}
                        onComplete={(timeSeconds, grid) => dailyCompletions.recordCrossword(dailyCrosswordSize, timeSeconds, grid)}
                    />
                ) : <p role="status">{dailyCompletions.crosswordLoadError || 'Loading today’s crossword…'}</p>)}

                {currentScreen === 'heatword' && (
                    <Heatword
                        key={`daily:${dailyCompletions.heatwordDate}:${user?.id ?? 'guest'}`}
                        setScreen={setScreen}
                        playerId={user?.id}
                        timeZone={dailyCompletions.timeZone}
                        playerName={user?.username}
                        puzzleDate={dailyCompletions.heatwordDate}
                        completion={dailyCompletions.heatword}
                        savedAttempt={dailyCompletions.heatwordAttempt}
                        pendingResult={dailyCompletions.heatwordPending}
                        guestAttemptId={dailyCompletions.guestAttemptId}
                        onAttempt={dailyCompletions.recordHeatword}
                    />
                )}

                {currentScreen === 'heatword-infinite' && <Heatword key="infinite" setScreen={setScreen} playerName={user?.username} infinite />}

                {allowedWorkspace.includes(currentScreen) && (
                    <WorkspaceDemo
                        key={user.role}
                        screen={currentScreen}
                        setScreen={setScreen}
                        refreshSession={refreshSession}
                        user={user}
                        heatwordFinished={Boolean(dailyCompletions.heatword)}
                    />
                )}
            </main>

            {/* Academic Footer */}
            <Footer setScreen={setScreen} onOpenHelp={openHelp} />
            {showHelp && <Help onClose={closeHelp} onRegister={signedIn ? undefined : () => setScreen('register')} />}
        </div>
    );
}
