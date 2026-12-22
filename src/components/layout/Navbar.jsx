import { useEffect, useRef, useState } from 'react';
import { Menu, X } from 'lucide-react';
import BrandMark from '../common/BrandMark';
import { dailyCrosswordSizes } from '../../data/crosswords';
import styles from './Navbar.module.css';

const PLAY_LINKS = [
    { id: 'home', label: 'Daily puzzles' },
    { id: 'archive', label: 'Archive' },
    { id: 'help', label: 'Help' }
];

const WORKSPACE_TABS = {
    Creator: { label: 'Creator', variant: 'creator' },
    Administrator: { label: 'Admin', variant: 'admin' }
};

/**
 * BrainBites Topbar Navigation Component
 * --------------------------------------
 * @param {string} currentScreen - Active screen route key
 * @param {Function} setScreen - State dispatcher to switch routes
 * @param {Object} user - User session data
 * @param {string} theme - Active theme ('light' | 'dark')
 * @param {Function} toggleTheme - Callback to toggle dark mode
 * @param {Function} onOpenHelp - Opens the puzzle help dialog
 * @param {Function} onLogout - Callback to log out
 * @param {Function} onOpenWorkspace - Callback to open the account workspace
 * @param {string[]} workspaceScreens - Screens available in the account's workspace
 */
export default function Navbar({
    currentScreen,
    setScreen,
    user,
    theme,
    toggleTheme,
    onLogout,
    onOpenHelp,
    onOpenWorkspace,
    workspaceScreens
}) {
    const role = user?.role ?? 'Guest';
    const [menuOpen, setMenuOpen] = useState(false);
    const menuButton = useRef(null);
    const drawer = useRef(null);
    const closeButton = useRef(null);
    useEffect(() => setMenuOpen(false), [currentScreen]);
    useEffect(() => {
        if (!menuOpen) return;
        const trigger = menuButton.current;
        const focusFrame = requestAnimationFrame(() => closeButton.current?.focus());
        const onKeyDown = (event) => {
            if (event.key === 'Escape') {
                setMenuOpen(false);
            }
            if (event.key !== 'Tab') return;

            const buttons = drawer.current?.querySelectorAll('button:not(:disabled)');
            const first = buttons?.[0];
            const last = buttons?.[buttons.length - 1];
            if (event.shiftKey && document.activeElement === first) {
                event.preventDefault();
                last?.focus();
            } else if (!event.shiftKey && document.activeElement === last) {
                event.preventDefault();
                first?.focus();
            }
        };
        const previousOverflow = document.body.style.overflow;
        document.body.style.overflow = 'hidden';
        document.addEventListener('keydown', onKeyDown);
        return () => {
            cancelAnimationFrame(focusFrame);
            document.body.style.overflow = previousOverflow;
            document.removeEventListener('keydown', onKeyDown);
            trigger?.focus();
        };
    }, [menuOpen]);

    const workspaceTab = WORKSPACE_TABS[role];
    const workspaceHome = workspaceScreens[0];
    const links = workspaceTab
        ? [...PLAY_LINKS, { id: workspaceHome, ...workspaceTab }]
        : PLAY_LINKS;
    const dailyScreens = ['heatword', 'heatword-infinite', ...Object.values(dailyCrosswordSizes).map(({ screen }) => screen)];
    const activeScreen = dailyScreens.includes(currentScreen) ? 'home' : currentScreen === 'archive-game' ? 'archive' : currentScreen;
    const activeLink = workspaceTab && workspaceScreens.includes(currentScreen) ? workspaceHome : activeScreen;

    const handleNavClick = (link, event) => {
        setMenuOpen(false);

        if (link.id === 'help') {
            onOpenHelp(menuOpen ? menuButton.current : event.currentTarget);
            return;
        }

        if (link.id === 'home' && currentScreen === 'home') {
            window.scrollTo({ top: 0, behavior: 'smooth' });
            return;
        }
        setScreen(link.id);
    };

    return (
        <header className={styles.siteHeader}>
            <div className={styles.workspaceNav} inert={menuOpen || undefined}>
                <button
                    type="button"
                    onClick={() => handleNavClick({ id: 'home' })}
                    className={styles.logo}
                    aria-label="BrainBites home"
                >
                    <BrandMark />
                    <b>BrainBites</b>
                </button>
                <nav className={styles.workspaceLinks} aria-label="Primary navigation">
                    <span className={styles.workspaceLabel}>Play</span>
                    {links.map((link) => (
                        <button
                            key={link.id}
                            type="button"
                            className={styles.workspaceLink}
                            data-workspace-tab={link.variant}
                            aria-current={activeLink === link.id ? 'location' : undefined}
                            aria-haspopup={link.id === 'help' ? 'dialog' : undefined}
                            onClick={(event) => handleNavClick(link, event)}
                        >
                            {link.label}
                        </button>
                    ))}
                </nav>
                <button
                    type="button"
                    ref={menuButton}
                    className={styles.menuButton}
                    aria-label="Open navigation menu"
                    aria-controls="navigation-drawer"
                    aria-expanded={menuOpen}
                    onClick={() => setMenuOpen(true)}
                >
                    <Menu size={22} aria-hidden="true" />
                </button>
            </div>
            {menuOpen && (
                <div
                    className={`${styles.drawerBackdrop} popup-fade-in`}
                    aria-hidden="true"
                    onClick={() => setMenuOpen(false)}
                />
            )}
            <div
                id="navigation-drawer"
                ref={drawer}
                role="dialog"
                aria-modal="true"
                aria-labelledby="navigation-drawer-title"
                className={`${styles.drawer} ${menuOpen ? `${styles.drawerOpen} popup-fade-in` : ''}`}
                inert={!menuOpen || undefined}
            >
                <div className={styles.drawerHeading}>
                    <strong id="navigation-drawer-title">Navigation</strong>
                    <button type="button" ref={closeButton} aria-label="Close navigation menu" onClick={() => setMenuOpen(false)}>
                        <X size={22} aria-hidden="true" />
                    </button>
                </div>
                <nav className={styles.drawerLinks} aria-label="Menu navigation">
                    {links.map((link) => (
                        <button
                            key={link.id}
                            type="button"
                            className={styles.drawerButton}
                            data-workspace-tab={link.variant}
                            aria-current={activeLink === link.id ? 'location' : undefined}
                            aria-haspopup={link.id === 'help' ? 'dialog' : undefined}
                            onClick={(event) => handleNavClick(link, event)}
                        >
                            {link.label}
                        </button>
                    ))}
                </nav>
                <div className={styles.drawerActions}>
                    <button
                        type="button"
                        className={`${styles.drawerButton} ${styles.themeToggle}`}
                        onClick={toggleTheme}
                        aria-pressed={theme === 'dark'}
                    >
                        <span>Dark mode</span>
                        <span className={styles.themeTrack} aria-hidden="true" />
                    </button>
                    {user ? (
                        <>
                            <button type="button" className={styles.drawerButton} onClick={() => { onOpenWorkspace(); setMenuOpen(false); }}>
                                <span className={styles.chipInitial} aria-hidden="true">{user.avatarInitial || role[0]}</span>
                                {role} workspace
                            </button>
                            <button type="button" className={styles.drawerButton} onClick={() => { onLogout(); setMenuOpen(false); }}>
                                Log out
                            </button>
                        </>
                    ) : (
                        <>
                            <button type="button" className={styles.drawerButton} onClick={() => handleNavClick({ id: 'login' })}>
                                Log in
                            </button>
                            <button type="button" className={styles.drawerButton} onClick={() => handleNavClick({ id: 'register' })}>
                                Register
                            </button>
                        </>
                    )}
                </div>
            </div>
        </header>
    );
}
