import { useEffect, useId, useRef, useState } from 'react';
import { Check, Clock, RotateCcw } from 'lucide-react';
import PuzzleVictory, { usePuzzleVictory } from '../common/PuzzleVictory';
import archiveStyles from './ArchiveGame.module.css';
import styles from './MiniCrossword.module.css';

const arrowMoves = {
    ArrowLeft: { direction: 'Across', step: -1 },
    ArrowRight: { direction: 'Across', step: 1 },
    ArrowUp: { direction: 'Down', step: -1 },
    ArrowDown: { direction: 'Down', step: 1 },
};

function nextPosition(entries, entry, index, letters) {
    const cellIndex = entry.cells.indexOf(index);
    const remainingCells = [...entry.cells.slice(cellIndex + 1), ...entry.cells.slice(0, cellIndex)];
    const nextCell = remainingCells.find((cell) => !letters[cell]);
    if (nextCell !== undefined) return { cell: nextCell, direction: entry.direction };

    const entryIndex = entries.indexOf(entry);
    const followingEntries = entries.slice(entryIndex + 1);
    const earlierEntries = entries.slice(0, entryIndex);
    const remainingEntries = entry.direction === 'Across'
        ? [...followingEntries, ...earlierEntries]
        : [...earlierEntries.filter(({ direction }) => direction === 'Across'), ...followingEntries, ...earlierEntries.filter(({ direction }) => direction === 'Down')];
    const nextEntry = remainingEntries.find(({ cells }) => cells.some((cell) => !letters[cell]));
    if (nextEntry) {
        return {
            cell: nextEntry.cells.find((cell) => !letters[cell]),
            direction: nextEntry.direction,
        };
    }
}

function CrosswordClueList({ heading, entries, activeEntry, onSelect }) {
    const listId = useId();
    const viewport = useRef(null);
    const activeClue = useRef(null);
    const dragOffset = useRef(null);
    const hideTimer = useRef(null);
    const [visible, setVisible] = useState(false);
    const [metrics, setMetrics] = useState({ height: 0, content: 0, top: 0 });
    const overflow = metrics.content > metrics.height;
    const thumbFraction = overflow ? metrics.height / metrics.content : 1;
    const progress = overflow ? metrics.top / (metrics.content - metrics.height) : 0;

    function measure(node) {
        setMetrics({ height: node.clientHeight, content: node.scrollHeight, top: node.scrollTop });
    }

    useEffect(() => {
        const node = viewport.current;
        measure(node);
        const observer = new ResizeObserver(() => measure(node));
        observer.observe(node);
        observer.observe(node.firstElementChild);
        return () => {
            observer.disconnect();
            window.clearTimeout(hideTimer.current);
        };
    }, []);

    useEffect(() => {
        if (!activeClue.current) return;
        const node = viewport.current;
        const bounds = node.getBoundingClientRect();
        const clue = activeClue.current.getBoundingClientRect();
        if (clue.top < bounds.top) node.scrollTop += clue.top - bounds.top;
        else if (clue.bottom > bounds.bottom) node.scrollTop += clue.bottom - bounds.bottom;
    }, [activeEntry]);

    function revealScrollbar() {
        setVisible(true);
        window.clearTimeout(hideTimer.current);
        if (dragOffset.current === null) {
            hideTimer.current = window.setTimeout(() => setVisible(false), 2600);
        }
    }

    function moveThumb(event) {
        if (dragOffset.current === null) return;
        const track = event.currentTarget.getBoundingClientRect();
        const fraction = (event.clientY - track.top - dragOffset.current) / (track.height * (1 - thumbFraction));
        viewport.current.scrollTop = fraction * (metrics.content - metrics.height);
    }

    function startDrag(event) {
        if (event.button !== 0) return;
        const track = event.currentTarget.getBoundingClientRect();
        const thumbHeight = track.height * thumbFraction;
        const offset = event.clientY - track.top - progress * (track.height - thumbHeight);
        dragOffset.current = offset >= 0 && offset <= thumbHeight ? offset : thumbHeight / 2;
        event.currentTarget.setPointerCapture(event.pointerId);
        revealScrollbar();
        moveThumb(event);
    }

    function stopDrag() {
        dragOffset.current = null;
        revealScrollbar();
    }

    function scrollWithKeyboard(event) {
        const node = viewport.current;
        const offsets = { ArrowUp: -40, ArrowDown: 40, PageUp: -node.clientHeight, PageDown: node.clientHeight, Home: -node.scrollHeight, End: node.scrollHeight };
        if (!Object.hasOwn(offsets, event.key)) return;
        event.preventDefault();
        node.scrollTop += offsets[event.key];
        revealScrollbar();
    }

    return <section className={styles.clueList} aria-labelledby={`${listId}-heading`}>
        <h2 id={`${listId}-heading`}>{heading}</h2>
        <div className={styles.clueScroll}>
            <div id={listId} className={styles.clueViewport} ref={viewport} onScroll={(event) => {
                measure(event.currentTarget);
                revealScrollbar();
            }}>
                <ul className={styles.clues}>{entries.map((entry) => (
                    <li key={entry.number}>
                        <button type="button" ref={entry === activeEntry ? activeClue : undefined}
                            aria-pressed={entry === activeEntry} onClick={() => onSelect(entry)}>
                            <strong>{entry.number}</strong><span>{entry.clue}</span>
                        </button>
                    </li>
                ))}</ul>
            </div>
            {overflow && <div className={styles.clueTrack} data-visible={visible} role="scrollbar"
                aria-label={`${heading} clues`} aria-orientation="vertical" aria-controls={listId}
                aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.min(100, Math.max(0, Math.round(progress * 100)))}
                tabIndex={0} onKeyDown={scrollWithKeyboard} onFocus={revealScrollbar}
                onPointerDown={startDrag} onPointerMove={moveThumb} onLostPointerCapture={stopDrag}>
                <div className={styles.clueThumb} style={{ height: `${thumbFraction * 100}%`, top: `${progress * (1 - thumbFraction) * 100}%` }} />
            </div>}
        </div>
    </section>;
}

export default function CrosswordGame({ puzzle, playerId, completion, onComplete, daily = false }) {
    const { size, solution, entries, numbers } = puzzle;
    const emptyGrid = () => solution.map(() => '');
    const firstCell = entries[0].start;
    const [letters, setLetters] = useState(emptyGrid);
    const [selected, setSelected] = useState(firstCell);
    const [direction, setDirection] = useState('Across');
    const [checked, setChecked] = useState(false);
    const [localSolveTime, setLocalSolveTime] = useState(null);
    const { victory, celebrate, resetVictory, closeVictory, elapsedSeconds } = usePuzzleVictory('crossword', playerId);
    const inputs = useRef([]);
    const matchingEntries = entries.filter(({ cells }) => cells.includes(selected));
    const activeEntry = matchingEntries.find((entry) => entry.direction === direction) ?? matchingEntries[0];
    const displayedLetters = completion ? solution : letters;
    const mistakes = displayedLetters.filter((letter, index) => letter && letter !== solution[index]).length;
    const isSolved = (grid) => solution.every((letter, index) => letter === '#' || grid[index] === letter);
    const solved = isSolved(displayedLetters);
    const solveTime = completion?.timeSeconds ?? localSolveTime;

    function focusCell(index) {
        if (index === undefined) return;
        setSelected(index);
        inputs.current[index]?.focus();
    }

    function updateLetter(index, letter) {
        if (solved) return;
        const nextLetters = letters.map((value, position) => position === index ? letter : value);
        setLetters(nextLetters);
        setChecked(false);
        if (!letter) return;
        if (isSolved(nextLetters)) {
            const timeSeconds = elapsedSeconds();
            setLocalSolveTime(timeSeconds);
            celebrate(undefined, timeSeconds);
            onComplete?.(timeSeconds, nextLetters.map((value, position) => solution[position] === '#' ? '#' : value).join(''));
            return;
        }

        const next = nextPosition(entries, activeEntry, index, nextLetters);
        if (next) {
            setDirection(next.direction);
            focusCell(next.cell);
        }
    }

    function handleKey(event, index) {
        const move = arrowMoves[event.key];
        const position = activeEntry.cells.indexOf(index);
        if (move) {
            event.preventDefault();
            if (move.direction !== activeEntry.direction) {
                setDirection(move.direction);
                return;
            }
            focusCell(activeEntry.cells[position + move.step]);
        } else if (event.key === ' ' || event.key === 'Enter') {
            event.preventDefault();
            setDirection(activeEntry.direction === 'Across' ? 'Down' : 'Across');
        } else if (event.key === 'Backspace' && !letters[index] && !solved) {
            event.preventDefault();
            if (position > 0) {
                focusCell(activeEntry.cells[position - 1]);
            } else {
                const previousEntry = entries[entries.indexOf(activeEntry) - 1];
                if (previousEntry) {
                    setDirection(previousEntry.direction);
                    focusCell(previousEntry.cells.at(-1));
                }
            }
        }
    }

    function reset() {
        if (completion || (solved && onComplete)) return;
        setLetters(emptyGrid());
        setDirection('Across');
        setChecked(false);
        setLocalSolveTime(null);
        resetVictory();
        focusCell(firstCell);
    }

    function selectClue(entry) {
        setDirection(entry.direction);
        focusCell(entry.cells.find((index) => !displayedLetters[index]) ?? entry.start);
    }

    return <div className={`${archiveStyles.gamePanel} ${styles.panel}`} style={{ '--grid-size': size, '--board-width': `${Math.min(size * 68, 510)}px` }}>
        {solved && <div className={styles.completionSummary} role="status">
            <span className={styles.completionLabel}><Check size={18} aria-hidden="true" /> {completion ? 'Completed today' : 'Crossword solved!'}</span>
            {solveTime != null && <span className={styles.solveTime}>
                <Clock size={16} aria-hidden="true" /> Solve time <strong>{Math.floor(solveTime / 60)}:{String(solveTime % 60).padStart(2, '0')}</strong>
            </span>}
        </div>}
        <p className={styles.activeClue} id="mini-crossword-clue" aria-live="polite">
            <strong>{activeEntry.number} {activeEntry.direction}</strong> {activeEntry.clue}
        </p>
        <div className={styles.layout}>
            <div>
                <div className={styles.board} role="group" aria-label={`${size} by ${size} crossword grid`}>
                    {solution.map((letter, index) => letter === '#' ? (
                        <div key={index} className={styles.block} aria-hidden="true" />
                    ) : (
                        <div key={index} className={styles.cell} data-active={selected === index} data-word={activeEntry.cells.includes(index)}>
                            {numbers.has(index) && <span className={styles.number} aria-hidden="true">{numbers.get(index)}</span>}
                            <input
                                ref={(element) => { inputs.current[index] = element; }}
                                aria-label={`Row ${Math.floor(index / size) + 1}, column ${index % size + 1}${numbers.has(index) ? `, clue ${numbers.get(index)}` : ''}`}
                                aria-describedby={index === selected ? 'mini-crossword-clue' : undefined}
                                autoCapitalize="characters"
                                autoComplete="off"
                                spellCheck={false}
                                tabIndex={index === selected ? 0 : -1}
                                value={displayedLetters[index]}
                                readOnly={solved}
                                onFocus={(event) => { setSelected(index); event.currentTarget.select(); }}
                                onClick={(event) => event.currentTarget.select()}
                                onKeyDown={(event) => handleKey(event, index)}
                                onChange={(event) => {
                                    const input = event.target.value;
                                    const value = input.replace(/[^a-z]/gi, '').slice(-1).toUpperCase();
                                    if (input && !value) return;
                                    updateLetter(index, value);
                                }}
                            />
                        </div>
                    ))}
                </div>
                <p className={styles.instructions}>{solved
                    ? 'Choose a clue or tap a square to review your completed crossword.'
                    : 'Choose a clue or tap a square to type. Arrow keys switch direction or move within a word. Backspace on an empty square moves back.'}</p>
            </div>
            <div className={styles.clueLists}>
                {['Across', 'Down'].map((heading) => <CrosswordClueList key={heading} heading={heading}
                    entries={entries.filter((entry) => entry.direction === heading)}
                    activeEntry={activeEntry.direction === heading ? activeEntry : null} onSelect={selectClue} />)}
            </div>
        </div>
        {!solved && <button type="button" className={archiveStyles.primaryButton} onClick={() => setChecked(true)} disabled={!letters.some(Boolean)}><Check size={16} /> Check puzzle</button>}
        {!completion && (!solved || !onComplete) && <button type="button" className={archiveStyles.secondaryButton} onClick={reset}><RotateCcw size={16} /> Start over</button>}
        <div role="status">
            {!solved && checked && <p className={archiveStyles.feedback}>{mistakes ? `${mistakes} ${mistakes === 1 ? 'letter needs' : 'letters need'} another look.` : 'The letters you’ve filled in are correct.'}</p>}
        </div>
        {daily && <p className={styles.sourceCredit}>
            Today's crossword sourced from: {puzzle.sources.length ? puzzle.sources.map((source, index) => <span key={source.url}>
                {index > 0 && ' & '}<a href={source.url} target="_blank" rel="noreferrer">{source.name}</a>
            </span>) : 'Source unrecorded'}
        </p>}
        <PuzzleVictory puzzle={puzzle.title} victory={victory} onClose={closeVictory} />
    </div>;
}
