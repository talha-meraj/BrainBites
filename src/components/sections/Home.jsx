import { ArrowRight } from 'lucide-react';
import Button from '../common/Button';
import CompletedPuzzleComponent from '../common/CompletedPuzzleComponent';
import { crosswords, dailyCrosswordId } from '../../data/crosswords';
import styles from './Home.module.css';

function HeatwordPreview() {
    return <div className={styles.heatPreview} aria-hidden="true">
        <span className={styles.warm}>S</span>
        <span className={styles.exact}>R</span>
        <span className={styles.hot}>E</span>
        <span className={styles.present}>A</span>
        <span className={styles.cold}>M</span>
    </div>;
}

function CrosswordPreview() {
    const { size, solution } = crosswords[dailyCrosswordId];
    return <div className={styles.crosswordPreview} style={{ gridTemplateColumns: `repeat(${size}, 1fr)` }} aria-hidden="true">
        {solution.map((cell, index) => <span key={index} className={cell === '#' ? styles.block : undefined} />)}
    </div>;
}

function DailyPuzzleCard({ title, description, result, preview, onPlay, onPractice }) {
    const actions = <div className={styles.actions}>
        <Button size="small" onClick={onPlay}>
            {result ? `View ${title} result` : `Play ${title}`} <ArrowRight size={15} aria-hidden="true" />
        </Button>
        {result && onPractice && <button type="button" className={styles.practice} onClick={onPractice}>
            Play Infinite Heatword <ArrowRight size={15} aria-hidden="true" />
        </button>}
    </div>;

    if (result) return <CompletedPuzzleComponent title={title} result={result} className={styles.card}>
        {preview}
        {actions}
    </CompletedPuzzleComponent>;

    return <article className={styles.card} aria-label={title}>
        <h2>{title}</h2>
        <p>{description}</p>
        {preview}
        {actions}
    </article>;
}

export default function Home({ setScreen, dailyCompletions }) {
    return <section className={styles.home}>
        <h1>Daily puzzles</h1>
        <div className={styles.dailyGrid}>
            <DailyPuzzleCard
                title="Daily Heatword"
                description="Find the five-letter word using the color clues. A new word unlocks at local midnight."
                result={dailyCompletions.heatword}
                preview={<HeatwordPreview />}
                onPlay={() => setScreen('heatword')}
                onPractice={() => setScreen('heatword-infinite')}
            />
            <DailyPuzzleCard
                title="Daily Crossword"
                description="Fill a 5×5 grid using the Across and Down clues."
                result={dailyCompletions.crossword}
                preview={<CrosswordPreview />}
                onPlay={() => setScreen('daily-crossword')}
            />
        </div>
    </section>;
}
