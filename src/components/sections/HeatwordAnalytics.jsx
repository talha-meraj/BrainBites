import { useEffect, useId, useRef, useState } from 'react';
import { X } from 'lucide-react';
import { requestJson } from '../../api';
import Button from '../common/Button';
import { heatwordMaxGuesses } from '../../data/heatword';
import styles from './HeatwordAnalytics.module.css';

function formatTime(seconds) {
    return seconds == null ? '—' : `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;
}

function GuessDistribution({ attempts, wins }) {
    const titleId = useId();
    const guessLimit = attempts.reduce((limit, { guessesUsed, maxGuesses }) => Math.max(limit, guessesUsed, maxGuesses ?? 0), heatwordMaxGuesses);
    const winsByGuess = Array(Math.ceil(guessLimit)).fill(0);
    for (const { guessesUsed } of wins) winsByGuess[guessesUsed - 1]++;
    const failures = attempts.filter(({ outcome }) => outcome === 'out-of-guesses').length;
    const highestCount = Math.max(1, failures, ...winsByGuess);
    const bars = winsByGuess.map((count, index) => ({ label: index + 1, count, failure: false }));
    bars.push({ label: 'Fail', count: failures, failure: true });

    return <section className={styles.distribution} aria-labelledby={titleId}>
        <h3 id={titleId}>Guess distribution</h3>
        <ul className={styles.chart} role="list" aria-label="Wins by guess count and failed attempts">
            {bars.map(({ label, count, failure }) => <li key={label}
                aria-label={failure ? `Failed attempts: ${count}` : `Wins in ${label} ${label === 1 ? 'guess' : 'guesses'}: ${count}`}>
                <div className={styles.barTrack} aria-hidden="true">
                    <div className={`${styles.bar} ${failure ? styles.failureBar : ''}`} style={{ height: `${count / highestCount * 100}%` }}>
                        <span>{count}</span>
                    </div>
                </div>
                <span className={styles.barLabel} aria-hidden="true">{label}</span>
            </li>)}
        </ul>
    </section>;
}

export default function HeatwordAnalytics({ onClose }) {
    const dialog = useRef(null);
    const titleId = useId();
    const [attempts, setAttempts] = useState(null);
    const [error, setError] = useState('');
    const [retry, setRetry] = useState(0);

    useEffect(() => {
        const node = dialog.current;
        node.showModal();
        return () => node.close();
    }, []);

    useEffect(() => {
        const controller = new AbortController();
        requestJson('/heatword/analytics', { signal: controller.signal })
            .then(({ attempts }) => { if (!controller.signal.aborted) setAttempts(attempts); })
            .catch((error) => { if (!controller.signal.aborted) setError(error.message); });
        return () => controller.abort();
    }, [retry]);

    const solved = attempts?.filter(({ outcome }) => outcome === 'solved') ?? [];
    const fastest = solved.reduce((best, { timeSeconds }) => best == null ? timeSeconds : Math.min(best, timeSeconds), null);
    const averageGuesses = solved.length ? solved.reduce((sum, { guessesUsed }) => sum + guessesUsed, 0) / solved.length : null;
    const stats = [
        ['Attempts', attempts?.length],
        ['Wins', solved.length],
        ['Fastest solve', formatTime(fastest)],
        ['Average guesses', averageGuesses?.toFixed(1) ?? '—']
    ];

    const close = () => {
        dialog.current.close();
        onClose();
    };

    return <dialog ref={dialog} className={styles.dialog} aria-labelledby={titleId}
        onCancel={(event) => { event.preventDefault(); close(); }}>
        <header className={styles.header}>
            <h2 id={titleId}>Daily Heatword Analytics</h2>
            <button type="button" className={styles.closeButton} onClick={close} aria-label="Close analytics"><X size={20} aria-hidden="true" /></button>
        </header>

        <div className={styles.content}>
            {error ? <div className={styles.notice}>
                <p role="alert">{error}</p>
                <Button variant="outline" onClick={() => { setError(''); setRetry((previous) => previous + 1); }}>Try again</Button>
            </div> : attempts == null ? <p role="status">Loading Daily Heatword statistics…</p> : <>
                <dl className={styles.stats} aria-label="Daily Heatword statistics">
                    {stats.map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}
                </dl>
                <GuessDistribution attempts={attempts} wins={solved} />
            </>}
        </div>
    </dialog>;
}
