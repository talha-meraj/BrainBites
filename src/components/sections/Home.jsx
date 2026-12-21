import { ArrowRight } from 'lucide-react';
import Button from '../common/Button';
import CompletedPuzzleComponent from '../common/CompletedPuzzleComponent';
import { crosswords, dailyCrosswordSizes } from '../../data/crosswords';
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

function CrosswordIllustration({ type, puzzleId }) {
    const { size, solution } = crosswords[puzzleId] ?? crosswords[`${type}-crossword`];
    return <div className={`${styles.crosswordIllustration} ${styles[type]}`} aria-hidden="true">
        <div className={styles.crosswordBoard} style={{ '--crossword-size': size }}>
            {solution.map((cell, index) => <span key={index} className={cell === '#' ? styles.block : undefined} />)}
        </div>
    </div>;
}

function DailyPuzzleCard({ title, description, result, preview, illustration, source, onPlay, onPractice, disabled = false }) {
    const className = illustration ? `${styles.card} ${styles.crosswordCard}` : styles.card;
    const actions = <div className={styles.actions}>
        <Button size="small" onClick={onPlay} disabled={disabled}>
            {result ? `View ${title} result` : `Play ${title}`} <ArrowRight size={15} aria-hidden="true" />
        </Button>
        {result && onPractice && <button type="button" className={styles.practice} onClick={onPractice}>
            Play Infinite Heatword <ArrowRight size={15} aria-hidden="true" />
        </button>}
    </div>;
    const credit = source && <p className={styles.sourceCredit}>Today's crossword sourced from: {source}</p>;

    if (result) return <CompletedPuzzleComponent title={title} result={result} className={className}>
        {illustration}
        {preview}
        {actions}
        {credit}
    </CompletedPuzzleComponent>;

    return <article className={className} aria-label={title}>
        {illustration}
        <h2>{title}</h2>
        <p>{description}</p>
        {preview}
        {actions}
        {credit}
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
            {Object.entries(dailyCrosswordSizes).map(([type, { title, size, screen }]) => {
                const puzzleId = dailyCompletions.crosswordIds?.[type];
                return <DailyPuzzleCard
                    key={type}
                    title={`Daily ${title}`}
                    description={`Fill a ${size}×${size} grid using the Across and Down clues. A new puzzle unlocks at local midnight.`}
                    result={dailyCompletions.crosswords[type]}
                    illustration={<CrosswordIllustration type={type} puzzleId={puzzleId} />}
                    source={crosswords[puzzleId]?.source}
                    preview={!puzzleId && <p role="status">{dailyCompletions.crosswordLoadError || 'Loading today’s crossword…'}</p>}
                    disabled={!puzzleId}
                    onPlay={() => setScreen(screen)}
                />;
            })}
        </div>
    </section>;
}
