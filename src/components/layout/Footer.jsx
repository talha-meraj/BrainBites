import BrandMark from '../common/BrandMark';
import styles from './Footer.module.css';

/**
 * BrainBites Footer with Help Launcher
 * ----------------------------------------------------
 * Academic and diagnostic application footer:
 * - Mini logo with 28px BrandMark and bold title
 * - Project tagline
 * - Fixed floating help bubble button '?'
 *
 * @param {Function} setScreen - State dispatcher to switch between routes
 * @param {Function} onOpenHelp - Opens the help dialog
 */
export default function Footer({ setScreen, onOpenHelp }) {
    return (
        <>
            {/* Primary Footer Container */}
            <footer className={styles.footer}>
                {/* Brand Mini Logo & Title */}
                <button
                    type="button"
                    onClick={() => setScreen('home')}
                    className={styles.miniLogo}
                    title="Return to BrainBites Home"
                >
                    <BrandMark size="small" />
                    <b>BrainBites</b>
                </button>

                {/* Project Tagline */}
                <p className={styles.tagline}>
                    A little puzzle every day.
                </p>

            </footer>

            {/* Floating Help Launcher Button */}
            <button
                type="button"
                className={styles.floatingHelp}
                aria-label="Open help and rules"
                onClick={(event) => onOpenHelp(event.currentTarget)}
                aria-haspopup="dialog"
                title="Help & Rules"
            >
                ?
            </button>
        </>
    );
}
