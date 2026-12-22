import { requestJson } from '../../api';
import { useEffect, useState } from 'react';
import { ArrowLeft, RotateCcw, Check } from 'lucide-react';
import CrosswordGame from './MiniCrossword';
import { crosswords } from '../../data/crosswords';
import styles from './ArchiveGame.module.css';

const fallbackQuestions = {
    teaser: [
        { question: 'What comes next: 2, 4, 8, 16, ...?', options: ['18', '24', '32', '36'], answer: 2, explanation: 'Each number doubles.' },
        { question: 'Which item does not belong?', options: ['Triangle', 'Square', 'Circle', 'Cube'], answer: 3, explanation: 'A cube is three-dimensional.' },
        { question: 'If yesterday was Monday, what day is tomorrow?', options: ['Tuesday', 'Wednesday', 'Thursday', 'Sunday'], answer: 1, explanation: 'Today is Tuesday, so tomorrow is Wednesday.' },
    ],
    logic: [
        { question: 'All squares are rectangles. Therefore, every square has four sides.', answer: true, explanation: 'Yes. A square is a four-sided rectangle.' },
        { question: 'Some birds cannot fly. Therefore, no birds can fly.', answer: false, explanation: 'No. “Some” does not mean “all”.' },
        { question: 'If it rains, the ground gets wet. The ground is wet, so it must have rained.', answer: false, explanation: 'No. Other things, such as sprinklers, can wet the ground.' },
        { question: 'Every red tile is round. This tile is red. Therefore it is round.', answer: true, explanation: 'Yes. The conclusion follows from the given rule.' },
    ],
};
const fallbackScrambleWords = [
    { word: 'BRAIN', clue: 'The organ used for thinking', shuffled: 'NIRAB' },
    { word: 'LOGIC', clue: 'Reasoning according to rules', shuffled: 'CIGOL' },
    { word: 'PUZZLE', clue: 'A challenge to solve', shuffled: 'ZLPEUZ' },
];
const fallbackMemorySymbols = ['◆', '●', '▲', '■', '★', '✦'];
const gameNames = { teaser: 'Daily Brain Teaser', logic: 'Logic Puzzles', memory: 'Memory Match', scramble: 'Word Scramble' };

function QuestionGame({ type, items }) {
    const [index, setIndex] = useState(0);
    const [choice, setChoice] = useState(null);
    const [correctCount, setCorrectCount] = useState(0);
    const finished = index === items.length;
    const question = items[index];
    const submit = (value) => {
        if (choice !== null) return;
        setChoice(value);
        if (value === question.answer) setCorrectCount((previous) => previous + 1);
    };
    const next = () => { setIndex((previous) => previous + 1); setChoice(null); };
    const reset = () => { setIndex(0); setChoice(null); setCorrectCount(0); };
    return <div className={styles.gamePanel}>
        {finished ? <div className={styles.result}><h2>Round complete!</h2><p>You answered {correctCount} of {items.length} correctly.</p><button className={styles.primaryButton} onClick={reset}><RotateCcw size={16} /> Play again</button></div> : <>
            <div className={styles.meta}>QUESTION {index + 1} OF {items.length}</div>
            <h2>{question.question}</h2>
            <div className={styles.choiceGrid}>
                {(type === 'logic' ? [{ label: 'Yes', value: true }, { label: 'No', value: false }] : question.options.map((label, value) => ({ label, value }))).map(({ label, value }) => <button key={label} disabled={choice !== null} className={`${styles.choiceButton} ${choice !== null && value === question.answer ? styles.correct : ''} ${choice === value && value !== question.answer ? styles.incorrect : ''}`} onClick={() => submit(value)}>{label}</button>)}
            </div>
            {choice !== null && <div className={styles.feedback} role="status"><strong>{choice === question.answer ? 'Correct!' : 'Not quite.'}</strong> {question.explanation}</div>}
            {choice !== null && <button className={styles.primaryButton} onClick={next}>{index === items.length - 1 ? 'See results' : 'Next question'} →</button>}
        </>}
    </div>;
}

function ScrambleGame({ words }) {
    const [index, setIndex] = useState(0);
    const [tiles, setTiles] = useState(() => words[0].shuffled.split(''));
    const [selected, setSelected] = useState(null);
    const [checked, setChecked] = useState(false);
    const [solved, setSolved] = useState(0);
    const current = words[index];
    const finished = index >= words.length;
    const correct = !finished && tiles.join('') === current.word;
    const swap = (position) => {
        if (checked && correct) return;
        if (selected === null) { setSelected(position); return; }
        if (selected !== position) setTiles((previous) => { const next = [...previous];[next[selected], next[position]] = [next[position], next[selected]]; return next; });
        setSelected(null); setChecked(false);
    };
    const move = (from, to) => {
        if (checked && correct || from === to || from < 0 || to < 0 || from >= tiles.length || to >= tiles.length) return;
        setTiles((previous) => { const next = [...previous];[next[from], next[to]] = [next[to], next[from]]; return next; });
        setSelected(null); setChecked(false);
    };
    const next = () => { const nextIndex = index + 1; setIndex(nextIndex); if (nextIndex < words.length) setTiles(words[nextIndex].shuffled.split('')); setChecked(false); setSelected(null); };
    const reset = () => { setIndex(0); setTiles(words[0].shuffled.split('')); setSelected(null); setChecked(false); setSolved(0); };
    return <div className={styles.gamePanel}>
        {finished ? <div className={styles.result}><h2>All words solved!</h2><p>You completed {solved} of {words.length} words.</p><button className={styles.primaryButton} onClick={reset}><RotateCcw size={16} /> Play again</button></div> : <>
            <div className={styles.meta}>WORD {index + 1} OF {words.length}</div>
            <h2>Arrange the letters</h2><p className={styles.hint}>Clue: {current.clue}</p>
            <div className={styles.tiles} aria-label="Letter tiles">
                {tiles.map((letter, position) => <button key={position} type="button" draggable={!checked || !correct} onDragStart={(event) => event.dataTransfer.setData('text/plain', String(position))} onDragOver={(event) => event.preventDefault()} onDrop={(event) => { event.preventDefault(); move(Number(event.dataTransfer.getData('text/plain')), position); }} aria-label={`Letter ${letter}, position ${position + 1}${selected === position ? ', selected' : ''}`} aria-pressed={selected === position} className={`${styles.tile} ${selected === position ? styles.selectedTile : ''}`} onClick={() => swap(position)}>{letter}</button>)}
            </div>
            <p className={styles.hint}>Click two letters to swap them, or drag one onto another.</p>
            {checked && <div className={styles.feedback} role="status">{correct ? 'Correct! Great work.' : 'Not quite. Rearrange the tiles and try again.'}</div>}
            {checked && correct ? <button className={styles.primaryButton} onClick={next}>Next word →</button> : <button className={styles.primaryButton} onClick={() => { setChecked(true); if (correct && !checked) setSolved((previous) => previous + 1); }}>Check answer</button>}
            <button className={styles.secondaryButton} onClick={() => { setTiles(current.shuffled.split('')); setSelected(null); setChecked(false); }}>Reset letters</button>
        </>}
    </div>;
}

function buildDeck(symbols) {
    return [...symbols, ...symbols].map((symbol, index) => ({ id: index, symbol })).sort(() => Math.random() - 0.5);
}
function MemoryGame({ symbols }) {
    const [deck, setDeck] = useState(() => buildDeck(symbols));
    const [flipped, setFlipped] = useState([]);
    const [matched, setMatched] = useState([]);
    const [moves, setMoves] = useState(0);
    const locked = flipped.length === 2;
    const finished = matched.length === deck.length;
    useEffect(() => {
        if (!locked) return undefined;
        const [a, b] = flipped;
        if (deck[a].symbol === deck[b].symbol) { setMatched((previous) => [...previous, a, b]); setFlipped([]); return undefined; }
        const timer = window.setTimeout(() => setFlipped([]), 850);
        return () => window.clearTimeout(timer);
    }, [flipped, deck, locked]);
    const flip = (position) => {
        if (locked || flipped.includes(position) || matched.includes(position)) return;
        setFlipped((previous) => [...previous, position]);
        if (flipped.length === 1) setMoves((previous) => previous + 1);
    };
    const reset = () => { setDeck(buildDeck(symbols)); setFlipped([]); setMatched([]); setMoves(0); };
    return <div className={styles.gamePanel}>
        <div className={styles.meta}>PAIRS {matched.length / 2} / {symbols.length}<span>Moves: {moves}</span></div>
        <h2>Find the matching pairs</h2><p className={styles.hint}>Flip two cards at a time and remember their positions.</p>
        <div className={styles.memoryGrid}>{deck.map((card, position) => { const visible = flipped.includes(position) || matched.includes(position); return <button key={card.id} type="button" className={`${styles.memoryCard} ${visible ? styles.memoryRevealed : ''} ${matched.includes(position) ? styles.memoryMatched : ''}`} onClick={() => flip(position)} aria-label={visible ? `Card ${position + 1}: ${card.symbol}` : `Hidden card ${position + 1}`} aria-pressed={visible} disabled={matched.includes(position)}>{visible ? card.symbol : '?'}</button>; })}</div>
        {finished && <div className={styles.feedback} role="status"><Check size={18} /> All pairs found in {moves} moves!</div>}
        <button className={styles.secondaryButton} onClick={reset}><RotateCcw size={16} /> New game</button>
    </div>;
}

function WrittenPuzzle({ puzzle }) {
    const [answer, setAnswer] = useState('');
    const [message, setMessage] = useState('');
    const [pending, setPending] = useState(false);
    const [solved, setSolved] = useState(false);

    async function check(event) {
        event.preventDefault();
        if (!answer.trim() || pending || solved) return;
        setPending(true);
        try {
            const { correct } = await requestJson(`/puzzles/${puzzle._id}/answer`, { method: 'POST', body: { answer } });
            setSolved(correct);
            setMessage(correct ? 'Puzzle solved!' : 'Try another answer.');
        } catch (error) {
            setMessage(error.message);
        } finally {
            setPending(false);
        }
    }

    return <form className={styles.gamePanel} onSubmit={check}>
        <p className={styles.puzzleInstructions}>{puzzle.description}</p>
        <label className={styles.answerField}>Your answer
            <input value={answer} onChange={(event) => { setAnswer(event.target.value); setMessage(''); }} maxLength={1000} readOnly={solved} />
        </label>
        <button type="submit" className={styles.primaryButton} disabled={!answer.trim() || pending || solved}>{pending ? 'Checking…' : 'Check answer'}</button>
        {message && <p className={styles.feedback} role="status">{message}</p>}
    </form>;
}

export default function ArchiveGame({ puzzleId, setScreen, playerId, daily = false, completion, onComplete }) {
    const crossword = (daily || !puzzleId?.startsWith('daily-')) && Object.hasOwn(crosswords, puzzleId)
        ? crosswords[puzzleId] : undefined;
    const hasFallback = Object.hasOwn(gameNames, puzzleId);
    const initialType = hasFallback ? puzzleId : 'teaser';
    const [puzzleData, setPuzzleData] = useState(null);
    const [loadError, setLoadError] = useState('');

    useEffect(() => {
        if (!puzzleId || crossword) return;
        const controller = new AbortController();
        requestJson(`/puzzles/${encodeURIComponent(puzzleId)}`, { signal: controller.signal })
            .then(({ puzzle }) => setPuzzleData(puzzle))
            .catch((error) => { if (!controller.signal.aborted) setLoadError(error.message); });
        return () => controller.abort();
    }, [puzzleId, crossword]);

    const resolvedType = Object.hasOwn(gameNames, puzzleData?.slug) ? puzzleData.slug : puzzleData?.type || initialType;
    const type = Object.hasOwn(gameNames, resolvedType) ? resolvedType : initialType;
    const title = crossword?.title || puzzleData?.title || (hasFallback ? gameNames[type] : 'Puzzle');

    const { questions, words, symbols } = puzzleData?.content ?? {};
    const questionItems = Array.isArray(questions) && questions.length && questions.every((item) => (
        typeof item?.question === 'string' && typeof item.explanation === 'string' && (type === 'logic'
            ? typeof item.answer === 'boolean'
            : Array.isArray(item.options) && item.options.every((option) => typeof option === 'string') &&
                Number.isInteger(item.answer) && item.answer >= 0 && item.answer < item.options.length)
    )) ? questions
        : fallbackQuestions[type] || fallbackQuestions.teaser;

    const scrambleItems = Array.isArray(words) && words.length && words.every((item) => (
        typeof item?.word === 'string' && typeof item.shuffled === 'string' && typeof item.clue === 'string'
    )) ? words
        : fallbackScrambleWords;

    const memoryItems = Array.isArray(symbols) && symbols.length && symbols.every((symbol) => typeof symbol === 'string') ? symbols
        : fallbackMemorySymbols;

    return <section className={crossword ? `${styles.standardPage} ${styles.crosswordPage}` : styles.standardPage}>
        <button type="button" className={styles.backButton} onClick={() => setScreen(daily ? 'home' : 'archive')}><ArrowLeft size={17} /> {daily ? 'Back to home' : 'Back to archive'}</button>
        <header className={styles.sectionTitle}><span className={styles.eyebrow}>{daily ? 'DAILY CHALLENGE / CROSSWORD' : 'ARCHIVE / PUZZLE'}</span><h1>{title}</h1>{!daily && <p>Practice puzzle · Playable archive</p>}</header>
        {crossword ? (
            <CrosswordGame key={puzzleId} puzzle={crossword} playerId={playerId} completion={completion} onComplete={onComplete} daily={daily} />
        ) : puzzleData?.hasAnswer ? (
            <WrittenPuzzle key={puzzleData._id} puzzle={puzzleData} />
        ) : !puzzleData && !hasFallback ? (
            <p role="status">{loadError || 'Loading puzzle…'}</p>
        ) : type === 'scramble' ? (
            <ScrambleGame key={puzzleData?._id || 'fallback-scramble'} words={scrambleItems} />
        ) : type === 'memory' ? (
            <MemoryGame key={puzzleData?._id || 'fallback-memory'} symbols={memoryItems} />
        ) : (
            <QuestionGame key={puzzleData?._id || type} type={type} items={questionItems} />
        )}
    </section>;
}
