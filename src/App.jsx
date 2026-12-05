import { useState, useEffect } from 'react';
import Navbar from './components/layout/Navbar';
import Footer from './components/layout/Footer';
import Home from './components/sections/Home';
import Login from './components/sections/Login';
import Register from './components/sections/Register';
import Help from './components/sections/Help';
import Archive from './components/sections/Archive';
import Leaderboard from './components/sections/Leaderboard';
import ArchiveGame from './components/sections/ArchiveGame';
import Heatword from './components/sections/Heatword';
import WorkspaceDemo from './components/sections/WorkspaceDemo';

/**
 * BrainBites Root Application Component
 * -------------------------------------
 */
export default function App() {
    // Theme state persisted in localStorage
    const [theme, setTheme] = useState(() => {
        return localStorage.getItem('bb_theme') || 'light';
    });

    // Current active screen
    const [screen, setScreen] = useState('home');
    const [selectedPuzzle, setSelectedPuzzle] = useState(null);

    // Current authenticated role
    const [role, setRole] = useState('Guest');

    const playArchivedPuzzle = (puzzleId) => {
        setSelectedPuzzle(puzzleId);
        setScreen('archive-game');
    };

    // Restore authenticated session when the application loads
    useEffect(() => {
        const restoreSession = async () => {
            try {
                const response = await fetch(
                    'http://localhost:5000/api/auth/me',
                    {
                        method: 'GET',
                        credentials: 'include'
                    }
                );

                if (!response.ok) {
                    setRole('Guest');
                    return;
                }

                const data = await response.json();

                if (data.user?.role) {
                    setRole(data.user.role);
                }
            } catch (error) {
                console.error('Session restore error:', error);
                setRole('Guest');
            }
        };

        restoreSession();
    }, []);

    // Synchronize HTML root data-theme attribute whenever theme changes
    useEffect(() => {
        document.documentElement.setAttribute('data-theme', theme);
        localStorage.setItem('bb_theme', theme);
    }, [theme]);

    // Toggle between light and dark modes
    const toggleTheme = () => {
        setTheme((prev) => (prev === 'light' ? 'dark' : 'light'));
    };

    // Role update handler
    const handleRoleChange = (newRole) => {
        setRole(newRole);
    };

    // Log out through the backend and clear the authenticated UI state
    const handleLogout = async () => {
        try {
            const response = await fetch(
                'http://localhost:5000/api/auth/logout',
                {
                    method: 'POST',
                    credentials: 'include'
                }
            );

            if (!response.ok) {
                console.error('Logout request failed.');
                return;
            }

            setRole('Guest');
            setScreen('home');
        } catch (error) {
            console.error('Logout error:', error);
        }
    };

    return (
        <div className={`app ${theme === 'dark' ? 'dark' : ''}`}>
            {/* Skip to Content Link for Keyboard and Screen-Reader Accessibility */}
            <a
                className="skip-link"
                href="#main-content"
                style={{
                    position: 'fixed',
                    top: '-80px',
                    left: '16px'
                }}
            >
                Skip to content
            </a>

            {/* Two-Tier Sticky Navigation Header */}
            <Navbar
                currentScreen={screen}
                setScreen={setScreen}
                role={role}
                setRole={handleRoleChange}
                theme={theme}
                toggleTheme={toggleTheme}
                onLogout={handleLogout}
            />

            {/* Main Content View Switcher */}
            <main id="main-content" tabIndex={-1}>
                {screen === 'home' && (
                    <Home setScreen={setScreen} />
                )}

                {screen === 'login' && (
                    <Login
                        setScreen={setScreen}
                        setRole={handleRoleChange}
                    />
                )}

                {screen === 'register' && (
                    <Register
                        setScreen={setScreen}
                        setRole={handleRoleChange}
                    />
                )}

                {screen === 'help' && (
                    <Help setScreen={setScreen} />
                )}

                {screen === 'archive' && (
                    <Archive onPlay={playArchivedPuzzle} />
                )}

                {screen === 'archive-game' && (
                    <ArchiveGame
                        key={selectedPuzzle}
                        puzzleId={selectedPuzzle}
                        setScreen={setScreen}
                    />
                )}

                {screen === 'leaderboard' && (
                    <Leaderboard setScreen={setScreen} />
                )}

                {screen === 'heatword' && (
                    <Heatword setScreen={setScreen} />
                )}

                {[
                    'creator-overview',
                    'creator-puzzles',
                    'creator-editor',
                    'creator-feedback',
                    'admin-overview',
                    'admin-users',
                    'admin-puzzles',
                    'admin-audit',
                    'player-dashboard'
                ].includes(screen) && (
                    <WorkspaceDemo
                        key={role}
                        screen={screen}
                        setScreen={setScreen}
                    />
                )}
            </main>

            {/* Academic Footer */}
            <Footer setScreen={setScreen} />
        </div>
    );
}