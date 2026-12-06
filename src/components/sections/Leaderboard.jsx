import apiFetch from '../../api';
import { useEffect, useState } from 'react';
import { Trophy, ArrowRight } from 'lucide-react';
import styles from './Leaderboard.module.css';

const categories = [
    { id: 'overall', label: 'Overall' },
    { id: 'heatword', label: 'Heatword' },
];

const formatScore = (score) => Number(score || 0).toLocaleString('en-US');

/** BrainBites leaderboard screen; navigates using the same dispatcher as Help and Archive. */
export default function Leaderboard({ setScreen }) {
    const [category, setCategory] = useState('overall');
    const [rankedPlayers, setRankedPlayers] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');

    useEffect(() => {
        let cancelled = false;
        setLoading(true);
        setError('');

        apiFetch(`/leaderboard?category=${category}`)
            .then((res) => {
                if (!res.ok) throw new Error('Failed to load leaderboard');
                return res.json();
            })
            .then((data) => {
                if (!cancelled) setRankedPlayers(data.players || []);
            })
            .catch((err) => {
                if (!cancelled) setError(err.message);
            })
            .finally(() => {
                if (!cancelled) setLoading(false);
            });

        return () => {
            cancelled = true;
        };
    }, [category]);

    return (
        <section className={styles.standardPage}>
            <header className={styles.sectionTitle}>
                <div>
                    <span className={styles.eyebrow}>COMMUNITY RANKINGS</span>
                    <h1>Leaderboard</h1>
                    <p className={styles.sectionDescription}>Solve the daily Heatword while signed in to earn ranked points.</p>
                </div>
            </header>

            <div className={styles.categoryTabs} role="group" aria-label="Leaderboard category">
                {categories.map((item) => (
                    <button key={item.id} type="button" className={`${styles.categoryButton} ${category === item.id ? styles.categoryActive : ''}`}
                        aria-pressed={category === item.id} onClick={() => setCategory(item.id)}>
                        {item.label}
                    </button>
                ))}
            </div>

            <div className={styles.podiumGrid} aria-label="Top three players">
                {rankedPlayers.slice(0, 3).map((player, index) => (
                    <article className={`${styles.panel} ${styles.podiumCard}`} key={player.id}>
                        <span className={styles.eyebrow}>RANK {String(index + 1).padStart(2, '0')}</span>
                        <div className={styles.podiumIcon} aria-hidden="true"><Trophy size={24} /></div>
                        <h2>{player.name}</h2>
                        <strong className={styles.podiumScore}>{formatScore(player.scores[category])}</strong>
                        <span className={styles.scoreLabel}>POINTS</span>
                    </article>
                ))}
            </div>

            <section className={`${styles.panel} ${styles.rankingPanel}`} aria-labelledby="rankings-heading">
                <div className={styles.rankingHeader}>
                    <div>
                        <span className={styles.eyebrow}>ALL PLAYERS</span>
                        <h2 id="rankings-heading">Full rankings</h2>
                    </div>
                    <span className={styles.demoLabel}>{loading ? 'Loading...' : error ? 'Offline' : 'Live rankings'}</span>
                </div>
                <div className={styles.tableScroll}>
                    <table className={styles.rankingsTable}>
                        <thead><tr><th scope="col">Rank</th><th scope="col">Player</th><th scope="col">Score</th><th scope="col">Completed</th><th scope="col">Streak</th></tr></thead>
                        <tbody>
                            {!rankedPlayers.length && !loading && <tr><td colSpan={5}>{error || 'No ranked solves yet.'}</td></tr>}
                            {rankedPlayers.map((player, index) => (
                                <tr key={player.id}>
                                    <td className={styles.rankNumber}>{String(index + 1).padStart(2, '0')}</td>
                                    <td><span className={styles.playerCell}><span className={styles.avatar} aria-hidden="true">{player.name.slice(0, 2).toUpperCase()}</span><strong>{player.name}</strong></span></td>
                                    <td className={styles.scoreCell}>{formatScore(player.scores[category])}</td>
                                    <td>{player.completed}</td>
                                    <td>{player.streak} days</td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
                <div className={styles.buttonRow}>
                    <button className={styles.actionButton} type="button" onClick={() => setScreen('home')}>
                        Choose a puzzle <ArrowRight size={16} aria-hidden="true" />
                    </button>
                </div>
            </section>
        </section>
    );
}
