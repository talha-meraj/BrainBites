import { requestJson } from '../../api';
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

const crosswordCards = Object.entries(crosswords).filter(([id]) => !id.startsWith('daily-')).map(([id, { title, size }]) => ({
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
    const [archivedPuzzles, setArchivedPuzzles] = useState([]);
    const [page, setPage] = useState(1);
    const [hasMore, setHasMore] = useState(false);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [retry, setRetry] = useState(0);

    useEffect(() => {
        const controller = new AbortController();
        setLoading(true);
        setError('');
        requestJson(`/puzzles?page=${page}`, { signal: controller.signal })
            .then(({ puzzles, hasMore: more }) => {
                const playable = puzzles.filter((p) => p.hasAnswer || Object.hasOwn(ICONS_BY_TYPE, p.slug) || Object.hasOwn(ICONS_BY_TYPE, p.type));
                setArchivedPuzzles((previous) => [...new Map([...previous, ...playable].map((p) => [p._id, p])).values()]);
                setHasMore(more);
            })
            .catch((problem) => { if (!controller.signal.aborted) setError(problem.message); })
            .finally(() => { if (!controller.signal.aborted) setLoading(false); });
        return () => controller.abort();
    }, [page, retry]);

    const cards = [...archivedPuzzles.map((puzzle) => ({
        id: puzzle.slug || puzzle._id,
        title: puzzle.title,
        description: puzzle.description,
        icon: ICONS_BY_TYPE[puzzle.slug] || ICONS_BY_TYPE[puzzle.type] || Puzzle,
    })), ...fallbackPuzzles.filter(({ id }) => !archivedPuzzles.some((puzzle) => puzzle.slug === id)), ...crosswordCards];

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
                {cards.map((puzzle) => {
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
            {error && <p role="status">{error}</p>}
            {(hasMore || error) && <button type="button" className={styles.actionButton} disabled={loading}
                onClick={() => error ? setRetry((previous) => previous + 1) : setPage((previous) => previous + 1)}>
                {error ? 'Try again' : loading ? 'Loading…' : 'Load more puzzles'}
            </button>}
        </section>
    );
}
