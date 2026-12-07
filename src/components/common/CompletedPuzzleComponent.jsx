import { Check, Clock, ListChecks } from 'lucide-react';
import styles from './CompletedPuzzleComponent.module.css';

export default function CompletedPuzzleComponent({ title, result, heading: Heading = 'h2', children }) {
    const { timeSeconds, guessesUsed } = result;
    const minutes = Math.floor(timeSeconds / 60);
    const seconds = String(timeSeconds % 60).padStart(2, '0');

    return <article className={styles.completed} aria-label={`${title} completed`}>
        <p className={styles.status}><Check size={16} aria-hidden="true" /> Completed today</p>
        <Heading>{title}</Heading>
        <dl className={styles.stats}>
            <div>
                <dt><Clock size={16} aria-hidden="true" /> Solve time</dt>
                <dd>{minutes}:{seconds}</dd>
            </div>
            {guessesUsed != null && <div>
                <dt><ListChecks size={16} aria-hidden="true" /> Guesses used</dt>
                <dd>{guessesUsed}</dd>
            </div>}
        </dl>
        {children}
    </article>;
}
