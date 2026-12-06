import { useEffect, useRef, useState } from 'react';
import { Menu, X } from 'lucide-react';
import BrandMark from '../common/BrandMark';
import styles from './Navbar.module.css';

/**
 * Workspace Navigation Tabs Configuration per Role
 */
const WORKSPACE_NAV_LINKS = {
    Guest: [
        { id: 'home', label: 'Daily puzzle' },
        { id: 'puzzles', label: 'Puzzles', sectionId: 'puzzle-library' },
        { id: 'archive', label: 'Archive' },
        { id: 'leaderboard', label: 'Leaderboard' },
        { id: 'help', label: 'Help' }
    ],
    Player: [
        { id: 'home', label: 'Daily puzzle' },
        { id: 'puzzles', label: 'Puzzles', sectionId: 'puzzle-library' },
        { id: 'archive', label: 'Archive' },
        { id: 'leaderboard', label: 'Leaderboard' },
        { id: 'help', label: 'Help' }
    ],
    Creator: [
        { id: 'creator-overview', label: 'Overview' },
        { id: 'creator-puzzles', label: 'My puzzles' },
        { id: 'creator-editor', label: 'Create puzzle' },
        { id: 'creator-feedback', label: 'Feedback' }
    ],
    Administrator: [
        { id: 'admin-overview', label: 'Overview' },
        { id: 'admin-users', label: 'Users' },
        { id: 'admin-puzzles', label: 'Puzzles' },
        { id: 'admin-audit', label: 'Score audit' }
    ]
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
 */
export default function Navbar({
    currentScreen,
    setScreen,
    user,
    theme,
    toggleTheme,
    onLogout,
    onOpenWorkspace
}) {
    const role = user?.role ?? 'Guest';
    // Mobile drawer open state
    const [menuOpen, setMenuOpen] = useState(false);
    const [homeSection, setHomeSection] = useState('home');
    const header = useRef(null);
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

    // Close the drawer when navigating, and support Escape and scroll locking.
    useEffect(() => {
        if (!menuOpen) return;
        const onKeyDown = (event) => {
            if (event.key === 'Escape') setMenuOpen(false);
        };
        const previousOverflow = document.body.style.overflow;
        document.body.style.overflow = 'hidden';
        document.addEventListener('keydown', onKeyDown);
        return () => {
            document.body.style.overflow = previousOverflow;
            document.removeEventListener('keydown', onKeyDown);
        };
    }, [menuOpen]);

    useEffect(() => {
        const onResize = () => {
            if (window.innerWidth > 900) setMenuOpen(false);
        };
        window.addEventListener('resize', onResize);
        return () => window.removeEventListener('resize', onResize);
    }, []);

    // Retrieve active role links
    const workspaceLinks = WORKSPACE_NAV_LINKS[role] || WORKSPACE_NAV_LINKS.Guest;
    const activeLink = currentScreen === 'home' ? homeSection : currentScreen;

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
            {menuOpen && (
                <button
                    type="button"
                    className={styles.drawerBackdrop}
                    aria-label="Close navigation menu"
                    onClick={() => setMenuOpen(false)}
                />
            )}
            {/* Tier 1: Brand Row */}
            <div className={styles.brandRow}>
                {/* Brand Logo & Title */}
                <button
                    type="button"
                    onClick={() => setScreen('home')}
                    className={styles.logo}
                    title="Return to BrainBites Home"
                >
                    <BrandMark size="large" />
                    <b>BrainBites</b>
                </button>
            
                {/* Mobile Navigation Drawer */}
                <nav
                    id="main-navigation"
                    aria-label="Main navigation"
                    className={`${styles.mainNav} ${menuOpen ? styles.navOpen : ''}`}
                    aria-hidden={!menuOpen}
                    inert={!menuOpen ? true : undefined}
                >
                    <div className={styles.drawerHeading}>
                        <strong>Navigation</strong>
                        <button type="button" aria-label="Close navigation menu" onClick={() => setMenuOpen(false)}>
                            <X size={22} />
                        </button>
                    </div>
                    {/* Navigation Links */}
                    {workspaceLinks.map((link) => (
                        <button
                            key={link.label}
                            type="button"
                            className={`${styles.mobileNavLink} ${activeLink === link.id ? styles.mobileNavActive : ''}`}
                            aria-current={activeLink === link.id ? 'location' : undefined}
                            onClick={() => handleNavClick(link)}
                        >
                            {link.label}
                        </button>
                    ))}

                    {/* Mobile Account Actions */}
                    <div className={styles.mobileAccountActions}>
                        {!user ? (
                            <>
                                <button type="button" onClick={() => { setScreen('login'); setMenuOpen(false); }}>
                                    Log in
                                </button>
                                <button type="button" onClick={() => { setScreen('register'); setMenuOpen(false); }}>
                                    Register
                                </button>
                            </>
                        ) : (
                            <button
                                type="button"
                                onClick={() => {
                                    onLogout();
                                    setMenuOpen(false);
                                }}
                            >
                                Log out
                            </button>
                        )}
                    </div>
                </nav>

                {/* Top Actions Controls */}
                <div className={styles.topActions}>
                    {/* Dark Mode Pill Slider Switch */}
                    <button
                        type="button"
                        className={styles.themeToggle}
                        onClick={toggleTheme}
                        aria-label="Toggle dark mode"
                        aria-pressed={theme === 'dark'}
                    >
                        <span>Dark mode</span>
                        <i className={theme === 'dark' ? styles.toggleOn : ''} />
                    </button>

                    {/* User Status / Auth CTA Button matching Figma */}
                    {!user ? (
                        <button
                            type="button"
                            className={styles.authButton}
                            onClick={() => setScreen('login')}
                        >
                            Login / Sign up
                        </button>
                    ) : (
                        <button
                            type="button"
                            className={styles.userChip}
                            onClick={onOpenWorkspace}
                        >
                            <span className={styles.chipInitial}>{user.avatarInitial || role[0]}</span>
                            {role}
                        </button>
                    )}

                    {/* Mobile Hamburger Menu Toggle Button */}
                    <button
                        type="button"
                        className={styles.menuButton}
                        aria-label={menuOpen ? 'Close menu' : 'Open menu'}
                        aria-controls="main-navigation"
                        aria-expanded={menuOpen}
                        onClick={() => setMenuOpen(!menuOpen)}
                    >
                        {menuOpen ? <X size={19} /> : <Menu size={19} />}
                    </button>
                </div>
            </div>

            {/* Tier 2: Workspace Navigation Black Bar */}
            <div className={styles.workspaceNav}>
                <span className={styles.prototypeLabel}>
                    {role === 'Guest' ? 'Play' : role === 'Administrator' ? 'Admin' : role}
                </span>
                <nav className={styles.prototypeLinks} aria-label="Primary navigation">
                    {workspaceLinks.map((link) => {
                        const isActive = activeLink === link.id;
                        return (
                            <button
                                key={link.label}
                                type="button"
                                className={`${styles.workspaceLinkBtn} ${isActive ? styles.active : ''}`}
                                aria-current={isActive ? 'location' : undefined}
                                onClick={() => handleNavClick(link)}
                            >
                                {link.label}
                            </button>
                        );
                    })}
                </nav>
            </div>
        </header>
    );
}
