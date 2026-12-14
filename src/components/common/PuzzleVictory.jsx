import { useCallback, useEffect, useId, useRef, useState } from 'react';
import Button from './Button';
import styles from './PuzzleVictory.module.css';

const phrases = ['Well done!', 'Good job!', 'Congratulations!', 'Nice work!'];

function readCount(value) {
    return Number.isSafeInteger(value) && value >= 0 ? value : 0;
}

export function usePuzzleVictory(game, playerId, { persist = true } = {}) {
    const [victory, setVictory] = useState(null);
    const startedAt = useRef(performance.now());
    const recorded = useRef(false);
    const inMemoryTotals = useRef({});
    const storageKey = `brainbites:victories:v1:${playerId ? `player:${playerId}` : 'guest'}`;
    const elapsedSeconds = useCallback(() => Math.max(1, Math.round((performance.now() - startedAt.current) / 1000)), []);

    function celebrate(guesses, verifiedSeconds) {
        if (recorded.current) return;
        recorded.current = true;
        const timeSeconds = verifiedSeconds ?? elapsedSeconds();
        const phrase = phrases[Math.floor(Math.random() * phrases.length)];
        if (!persist) {
            setVictory({ phrase, timeSeconds, game, guesses });
            return;
        }
        let previous = inMemoryTotals.current[storageKey];
        try {
            previous = JSON.parse(localStorage.getItem(storageKey)) ?? previous;
        } catch {
            // Keep this session's totals when browser storage is unavailable.
        }

        const totals = { crossword: readCount(previous?.crossword), heatword: readCount(previous?.heatword) };
        totals[game] += 1;
        inMemoryTotals.current[storageKey] = totals;
        try {
            localStorage.setItem(storageKey, JSON.stringify(totals));
        } catch {
            // The completion dialog still works with in-memory totals.
        }

        setVictory({ phrase, timeSeconds, game, wins: totals[game], guesses });
    }

    function resetVictory() {
        startedAt.current = performance.now();
        recorded.current = false;
        setVictory(null);
    }

    return { victory, celebrate, resetVictory, elapsedSeconds, closeVictory: () => setVictory(null) };
}

function formatTime(seconds) {
    const minutes = Math.floor(seconds / 60);
    const remaining = String(seconds % 60).padStart(2, '0');
    return `${minutes}:${remaining}`;
}

export default function PuzzleVictory({ puzzle, victory, onClose, children }) {
    const dialog = useRef(null);
    const titleId = useId();
    const isOpen = Boolean(victory);

    useEffect(() => {
        if (!isOpen) return;
        const node = dialog.current;
        node.showModal();
        return () => node.close();
    }, [isOpen]);

    if (!victory) return null;

    const { phrase, timeSeconds, game, wins, guesses, won, answer } = victory;
    return <dialog ref={dialog} className={styles.dialog} aria-labelledby={titleId}
        onCancel={(event) => { event.preventDefault(); onClose(); }}>
        <div className={styles.header}>
            <h2 id={titleId}>{phrase}</h2>
            <p>{won === false ? `Out of guesses. The word was ${answer}.` : `You solved ${puzzle}${guesses ? ` in ${guesses} ${guesses === 1 ? 'guess' : 'guesses'}` : ''}.`}</p>
        </div>
        <dl className={styles.stats}>
            <div><dt>{won === false ? 'Time played' : 'Solve time'}</dt><dd>{formatTime(timeSeconds)}</dd></div>
            {wins != null && <div><dt>{game === 'heatword' ? 'Heatword wins' : 'Crossword wins'}</dt><dd>{wins}</dd></div>}
        </dl>
        <div className={styles.actions}>
            <Button onClick={onClose} className={styles.continue}>Continue</Button>
            {children}
        </div>
    </dialog>;
}
