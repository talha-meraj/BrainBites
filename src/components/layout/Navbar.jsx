import { useEffect, useRef, useState } from 'react';
import { Menu, X } from 'lucide-react';
import BrandMark from '../common/BrandMark';
import styles from './Navbar.module.css';

const PLAY_LINKS = [
    { id: 'home', label: 'Daily puzzle' },
    { id: 'puzzles', label: 'Puzzles', sectionId: 'puzzle-library' },
    { id: 'archive', label: 'Archive' },
    { id: 'leaderboard', label: 'Leaderboard' },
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
    onOpenWorkspace,
    workspaceScreens
}) {
    const role = user?.role ?? 'Guest';
    const [menuOpen, setMenuOpen] = useState(false);
    const [homeSection, setHomeSection] = useState('home');
    const header = useRef(null);
    const menuButton = useRef(null);
    const drawer = useRef(null);
    const closeButton = useRef(null);
    useEffect(() => {
        if (currentScreen !== 'home') { setHomeSection('home'); return; }
        const library = document.getElementById('puzzle-library');
        const scrollRoot = document.scrollingElement;
        const toolbar = header.current;
        if (!library || !scrollRoot || !toolbar) return;

        const updateSection = () => {
            const { top, bottom } = library.getBoundingClientRect();
            const headerBottom = toolbar.getBoundingClientRect().bottom;
            const visible = top < scrollRoot.clientHeight && bottom > headerBottom;
            const remaining = scrollRoot.scrollHeight - scrollRoot.clientHeight - scrollRoot.scrollTop;
            const atPageEnd = scrollRoot.scrollTop > 0 && remaining <= 2;
            setHomeSection((top <= headerBottom + 48 || (atPageEnd && visible)) ? 'puzzles' : 'home');
        };
        updateSection();
        const observer = new ResizeObserver(updateSection);
        observer.observe(toolbar);
        observer.observe(document.body);
        window.addEventListener('scroll', updateSection, { passive: true });
        window.addEventListener('resize', updateSection);
        return () => {
            observer.disconnect();
            window.removeEventListener('scroll', updateSection);
            window.removeEventListener('resize', updateSection);
        };
    }, [currentScreen]);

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
    const activeScreen = currentScreen === 'home' ? homeSection : currentScreen;
    const activeLink = workspaceTab && workspaceScreens.includes(currentScreen) ? workspaceHome : activeScreen;

    // Handle navigation click with smooth section scrolling on Home
    const handleNavClick = (link) => {
        setMenuOpen(false);

        if (link.sectionId) {
            if (currentScreen !== 'home') {
                setScreen('home');
                requestAnimationFrame(() => {
                    requestAnimationFrame(() => {
                        document.getElementById(link.sectionId)?.scrollIntoView({ behavior: 'smooth' });
                    });
                });
            } else {
                document.getElementById(link.sectionId)?.scrollIntoView({ behavior: 'smooth' });
            }
            return;
        }

        if (link.id === 'home' && currentScreen === 'home') {
            window.scrollTo({ top: 0, behavior: 'smooth' });
            return;
        }
        setScreen(link.id);
    };

    return (
        <header className={styles.siteHeader} ref={header}>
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
                            onClick={() => handleNavClick(link)}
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
                            onClick={() => handleNavClick(link)}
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
