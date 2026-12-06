import apiFetch from '../../api';
import { useEffect, useState } from 'react';
import { Puzzle, Search, Brain, CaseUpper, Grid2X2 } from 'lucide-react';
import { crosswords } from '../../data/crosswords';
import styles from './Archive.module.css';

const ICONS_BY_TYPE = {
    teaser: Puzzle,
    logic: Search,
    memory: Brain,
    scramble: CaseUpper,
};

const crosswordCards = Object.entries(crosswords).map(([id, { title, size }]) => ({
    id,
    title,
    description: `Solve the across and down clues in a ${size}×${size} grid.`,
    icon: Grid2X2,
}));

const fallbackPuzzles = [
    {
        id: 'teaser',
        title: 'Daily Brain Teaser',
        description: 'A fresh challenge to get your mind moving.',
        icon: Puzzle,
    },
    {
        id: 'logic',
        title: 'Logic Puzzles',
        description: 'Follow the clues and find the answer.',
        icon: Search,
    },
    {
        id: 'memory',
        title: 'Memory Match',
        description: 'See what you can remember in a quick round.',
        icon: Brain,
    },
    {
        id: 'scramble',
        title: 'Word Scramble',
        description: 'Untangle the letters and discover the words.',
        icon: CaseUpper,
    },
];

/**
 * Puzzle archive screen.
 * @param {Function} onPlay - Opens the selected archive puzzle.
 */
export default function Archive({ onPlay }) {
    const [archivedPuzzles, setArchivedPuzzles] = useState(fallbackPuzzles);

    useEffect(() => {
        apiFetch('/puzzles?status=Published')
            .then((res) => (res.ok ? res.json() : null))
            .then((data) => {
                if (!data?.puzzles?.length) return;
                const playable = data.puzzles.filter((p) =>
                    ['teaser', 'logic', 'memory', 'scramble'].includes(p.slug || p.type)
                );
                if (playable.length) {
                    const missingGames = fallbackPuzzles.filter(({ id }) =>
                        ['logic', 'memory'].includes(id) && !playable.some((p) => (p.slug || p.type) === id)
                    );
                    setArchivedPuzzles([...playable.map((p) => ({
                        id: p.slug || p._id,
                        title: p.title,
                        description: p.description,
                        icon: ICONS_BY_TYPE[p.slug || p.type] || Puzzle,
                    })), ...missingGames]);
                }
            })
            .catch(() => { });
    }, []);

    return (
        <section className={styles.standardPage}>
            <header className={styles.sectionTitle}>
                <div>
                    <span className={styles.eyebrow}>PUZZLE ARCHIVE</span>
                    <h1>Play a past favorite</h1>
                    <p className={styles.sectionDescription}>
                        Revisit older puzzles and give them another try.
                    </p>
                </div>
            </header>

            <div className={styles.archiveGrid}>
                {[...archivedPuzzles, ...crosswordCards].map((puzzle) => {
                    const Icon = puzzle.icon;
                    return (
                        <article className={styles.panel} key={puzzle.id}>
                            <span className={styles.puzzleIcon} aria-hidden="true">
                                <Icon size={28} strokeWidth={1.7} />
                            </span>
                            <h2>{puzzle.title}</h2>
                            <p className={styles.puzzleDescription}>{puzzle.description}</p>
                            <div className={styles.buttonRow}>
                                <button
                                    className={styles.actionButton}
                                    type="button"
                                    onClick={() => onPlay(puzzle.id)}
                                    aria-label={`Play ${puzzle.title}`}
                                >
                                    Play puzzle <span aria-hidden="true">→</span>
                                </button>
                            </div>
                        </article>
                    );
                })}
            </div>
        </section>
    );
}
