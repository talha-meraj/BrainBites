import apiFetch from '../../api';
import { useEffect, useRef, useState } from 'react';
import { ArrowLeft, HelpCircle, RotateCcw } from 'lucide-react';
import Modal from '../common/Modal';
import PuzzleVictory, { usePuzzleVictory } from '../common/PuzzleVictory';
import styles from './Heatword.module.css';

const KEY_ROWS = ['QWERTYUIOP', 'ASDFGHJKL', 'ZXCVBNM'];

const ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
const alphabetDistance = (a, b) => Math.abs(a.charCodeAt(0) - b.charCodeAt(0));

export default function Heatword({ setScreen, playerId }) {
  const [round, setRound] = useState(0);
  const [maxGuesses, setMaxGuesses] = useState(3);
  const [guess, setGuess] = useState('');
  const [guesses, setGuesses] = useState([]);
  const [won, setWon] = useState(false);
  const [finished, setFinished] = useState(false);
  const [revealedAnswer, setRevealedAnswer] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [message, setMessage] = useState('');
  const [scoreNotice, setScoreNotice] = useState('');
  const [showHelp, setShowHelp] = useState(false);
  const [hoverLetter, setHoverLetter] = useState(null);
  const [pinnedLetter, setPinnedLetter] = useState(null);
  const [scrollbarVisible, setScrollbarVisible] = useState(false);
  const [scrollMetrics, setScrollMetrics] = useState({ left: 0, width: 1, content: 1 });
  const alphabetScrollRef = useRef(null);
  const hideScrollbarTimer = useRef(null);
  const touchStart = useRef(null);
  const draggingScrollbar = useRef(false);
  const activeLetter = hoverLetter ?? pinnedLetter;
  const revealScrollbar = () => {
    setScrollbarVisible(true);
    window.clearTimeout(hideScrollbarTimer.current);
    if (!draggingScrollbar.current) hideScrollbarTimer.current = window.setTimeout(() => setScrollbarVisible(false), 2600);
  };
  const updateScrollMetrics = () => {
    const node = alphabetScrollRef.current;
    if (node) setScrollMetrics({ left: node.scrollLeft, width: node.clientWidth, content: node.scrollWidth });
  };
  useEffect(() => {
    updateScrollMetrics();
    window.addEventListener('resize', updateScrollMetrics);
    return () => { window.removeEventListener('resize', updateScrollMetrics); window.clearTimeout(hideScrollbarTimer.current); };
  }, []);
  const thumbFraction = Math.min(1, scrollMetrics.width / scrollMetrics.content);
  const thumbOffset = scrollMetrics.content > scrollMetrics.width ? (scrollMetrics.left / (scrollMetrics.content - scrollMetrics.width)) * (1 - thumbFraction) : 0;
  const moveScrollbarTo = (event) => {
    const scroll = alphabetScrollRef.current;
    const track = event.currentTarget;
    if (!scroll || scroll.scrollWidth <= scroll.clientWidth) return;
    const rect = track.getBoundingClientRect();
    const fraction = Math.min(1, Math.max(0, (event.clientX - rect.left - rect.width * thumbFraction / 2) / (rect.width * (1 - thumbFraction))));
    scroll.scrollLeft = fraction * (scroll.scrollWidth - scroll.clientWidth);
    updateScrollMetrics();
  };
  const startScrollbarDrag = (event) => {
    if (scrollMetrics.content <= scrollMetrics.width) return;
    draggingScrollbar.current = true;
    window.clearTimeout(hideScrollbarTimer.current);
    setScrollbarVisible(true);
    event.currentTarget.setPointerCapture(event.pointerId);
    moveScrollbarTo(event);
  };
  const stopScrollbarDrag = (event) => {
    if (!draggingScrollbar.current) return;
    draggingScrollbar.current = false;
    if (event.currentTarget.hasPointerCapture(event.pointerId)) event.currentTarget.releasePointerCapture(event.pointerId);
    revealScrollbar();
  };
  const alphabetColor = (letter) => {
    if (!activeLetter) return '';
    const distance = alphabetDistance(letter, activeLetter);
    return distance === 0 ? styles.alphabetSelected : distance === 1 ? styles.alphabetHot : distance <= 5 ? styles.alphabetWarm : '';
  };
  const { victory, celebrate, resetVictory, elapsedSeconds, closeVictory } = usePuzzleVictory('heatword', playerId);
  const submittedRef = useRef(false);

  useEffect(() => {
    apiFetch(`/heatword/daily?round=${round}`)
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (data?.maxGuesses) setMaxGuesses(data.maxGuesses);
      })
      .catch(() => { });
  }, [round]);

  useEffect(() => {
    if (!finished || submittedRef.current) return;
    submittedRef.current = true;
    const timeSeconds = victory?.timeSeconds ?? elapsedSeconds();

    apiFetch('/scores', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        puzzleId: `heatword-round-${round + 1}`,
        category: 'heatword',
        timeSeconds,
        guessesUsed: guesses.length,
        completed: won,
      }),
    })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (data?.score && won) {
          setScoreNotice(`Saved +${data.score.points} pts · Streak: ${data.stats.currentStreak} day(s)`);
        }
      })
      .catch(() => { });
  }, [finished, won, guesses.length, round, victory, elapsedSeconds]);

  const submit = async () => {
    if (finished || submitting) return;
    if (guess.length !== 5) {
      setMessage('Enter five letters to submit your guess.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await apiFetch('/heatword/guess', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          guess,
          attemptNumber: guesses.length + 1,
          round,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setMessage(data.error || 'Could not submit guess.');
        return;
      }

      const colors = data.colors.map((color) => color === 'present-cold' ? 'present' : color);
      setGuesses((previous) => [...previous, { word: data.guess, colors }]);
      setGuess('');
      setMessage('');
      if (data.won) {
        setWon(true);
        setShowHelp(false);
        celebrate(guesses.length + 1);
      }
      if (data.finished) setFinished(true);
      if (data.answer) setRevealedAnswer(data.answer);
    } catch {
      setMessage('Unable to reach server.');
    } finally {
      setSubmitting(false);
    }
  };

  const input = (letter) => {
    if (!finished && !submitting) {
      setGuess((previous) => (previous + letter).slice(0, 5));
      setMessage('');
    }
  };
  const erase = () => {
    if (!finished && !submitting) setGuess((previous) => previous.slice(0, -1));
  };
  const restart = (next = false) => {
    if (submitting) return;
    if (next) setRound((previous) => previous + 1);
    setGuess('');
    setGuesses([]);
    setWon(false);
    setFinished(false);
    setRevealedAnswer('');
    setMessage('');
    setScoreNotice('');
    resetVictory();
    submittedRef.current = false;
  };

  useEffect(() => {
    const handler = (event) => {
      if (victory || showHelp || event.altKey || event.ctrlKey || event.metaKey || ['INPUT', 'TEXTAREA'].includes(event.target?.tagName)) return;
      if (/^[a-z]$/i.test(event.key)) { event.preventDefault(); input(event.key.toUpperCase()); }
      else if (event.key === 'Backspace') { event.preventDefault(); erase(); }
      else if (event.key === 'Enter') { event.preventDefault(); submit(); }
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  });

  const keyboardColors = {};
  const priority = { cold: 0, warm: 1, hot: 2, present: 3, 'present-warm': 4, 'present-hot': 5, exact: 6 };
  guesses.forEach(({ word, colors }) => [...word].forEach((letter, index) => {
    const color = colors[index];
    if (!keyboardColors[letter] || priority[color] > priority[keyboardColors[letter]]) keyboardColors[letter] = color;
  }));

  const rows = [...guesses.map((entry) => [...entry.word].map((letter, i) => ({ letter, color: entry.colors[i] })))];
  if (!finished && rows.length < maxGuesses) rows.push(Array.from({ length: 5 }, (_, i) => ({ letter: guess[i] || '', color: 'empty' })));
  while (rows.length < maxGuesses) rows.push(Array.from({ length: 5 }, () => ({ letter: '', color: 'empty' })));

  return <section className={styles.standardPage}>
    <header className={styles.sectionTitle}>
      <div><span className={styles.eyebrow}>DAILY CHALLENGE / WORD GAME</span><h1>Heatword</h1><p>Three guesses. Five letters. Follow the heat.</p></div>
      <div className={styles.headerActions}>
        <button type="button" className={styles.textButton} onClick={() => setShowHelp(true)}><HelpCircle size={16} /> How to play</button>
        <button type="button" className={styles.textButton} onClick={() => setScreen('home')}><ArrowLeft size={16} /> Back to home</button>
      </div>
    </header>
    <div className={styles.gameLayout}>
      <section className={styles.boardPanel} aria-label="Heatword game">
        <div className={styles.alphabetReference} aria-label="Interactive alphabet reference, A through Z">
          <span className={styles.alphabetLabel}>ALPHABET / LETTER NEIGHBORS</span>
          <div className={styles.alphabetArea} onPointerMove={(event) => { if (event.pointerType === 'mouse') revealScrollbar(); }} onPointerLeave={() => setHoverLetter(null)}>
            <div ref={alphabetScrollRef} className={styles.alphabetScroll} tabIndex={0} aria-label="Scroll horizontally to see all alphabet letters" onScroll={() => { updateScrollMetrics(); revealScrollbar(); }} onFocus={revealScrollbar} onTouchStart={revealScrollbar}>
              <div className={styles.alphabetGrid}>
                {[...ALPHABET].map((letter) => <button type="button" className={`${styles.alphabetLetter} ${alphabetColor(letter)}`} key={letter} aria-pressed={pinnedLetter === letter} aria-label={`${letter}: preview neighboring letters`} onPointerEnter={(event) => { if (event.pointerType === 'mouse') { setHoverLetter(letter); revealScrollbar(); } }} onPointerLeave={(event) => { if (event.pointerType === 'mouse') setHoverLetter(null); }} onTouchStart={(event) => { touchStart.current = { x: event.touches[0].clientX, y: event.touches[0].clientY }; }} onTouchMove={(event) => { if (touchStart.current && (Math.abs(event.touches[0].clientX - touchStart.current.x) > 8 || Math.abs(event.touches[0].clientY - touchStart.current.y) > 8)) touchStart.current.moved = true; }} onClick={(event) => { if (touchStart.current?.moved) { touchStart.current = null; return; } touchStart.current = null; setPinnedLetter((previous) => previous === letter ? null : letter); if (event.detail === 0) revealScrollbar(); }}>{letter}</button>)}
              </div>
            </div>
            <div className={`${styles.alphabetTrack} ${scrollbarVisible ? styles.alphabetTrackVisible : ''}`} role="scrollbar" aria-label="Alphabet horizontal scrollbar" aria-orientation="horizontal" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(scrollMetrics.content > scrollMetrics.width ? scrollMetrics.left / (scrollMetrics.content - scrollMetrics.width) * 100 : 0)} tabIndex={0} onFocus={revealScrollbar} onKeyDown={(event) => { const node = alphabetScrollRef.current; if (!node) return; if (event.key === 'ArrowRight' || event.key === 'ArrowLeft') { event.preventDefault(); node.scrollLeft += event.key === 'ArrowRight' ? 40 : -40; revealScrollbar(); } }} onPointerDown={startScrollbarDrag} onPointerMove={(event) => { if (draggingScrollbar.current) moveScrollbarTo(event); }} onPointerUp={stopScrollbarDrag} onPointerCancel={stopScrollbarDrag}>
              <div className={styles.alphabetThumb} style={{ width: `${thumbFraction * 100}%`, left: `${thumbOffset * 100}%` }} />
            </div>
          </div>
          <small className={styles.alphabetHint}>Hover or tap a letter: green = selected · red = ±1 · purple = ±2–5. Tap again to clear.</small>
        </div>
        <div className={styles.board} role="grid" aria-label="Three five-letter guesses">
          {rows.map((row, rowIndex) => <div className={styles.boardRow} role="row" key={rowIndex}>
            {row.map(({ letter, color }, colIndex) => <div role="gridcell" key={colIndex} aria-label={`Row ${rowIndex + 1}, letter ${colIndex + 1}: ${letter || 'empty'}${color !== 'empty' ? `, ${color}` : ''}`} className={`${styles.tile} ${styles[color]}`}>{letter}</div>)}
          </div>)}
        </div>
        <div className={styles.status} role="status">{finished ? won ? `Solved in ${guesses.length} ${guesses.length === 1 ? 'guess' : 'guesses'}!` : `Out of guesses. The word was ${revealedAnswer}.` : message || `Guess ${guesses.length + 1} of ${maxGuesses}`}{scoreNotice ? ` — ${scoreNotice}` : ''}</div>
        <div className={styles.keyboard} aria-label="On-screen keyboard">
          {KEY_ROWS.map((row) => <div className={styles.keyboardRow} key={row}>
            {[...row].map((letter) => <button key={letter} disabled={finished || submitting} type="button" onClick={() => input(letter)} className={`${styles.key} ${keyboardColors[letter] ? styles[keyboardColors[letter]] : ''}`}>{letter}</button>)}
          </div>)}
          <div className={styles.keyboardRow}><button className={styles.wideKey} onClick={submit} disabled={finished || submitting}>ENTER</button><button className={styles.wideKey} onClick={erase} disabled={finished || submitting}>DELETE</button></div>
        </div>
        <div className={styles.actions}>{finished ? <button className={styles.primaryButton} onClick={() => restart(true)}>Next puzzle →</button> : <button className={styles.primaryButton} onClick={submit} disabled={submitting}>Submit guess →</button>}<button className={styles.textButton} onClick={() => restart(false)} disabled={submitting}><RotateCcw size={15} /> Restart</button></div>
      </section>
    </div>

    <Modal isOpen={showHelp} onClose={() => setShowHelp(false)} title="How to read the heat" maxWidth="620px">
      <div className={styles.rulesPanel}>
        <p>Green means an exact match. Yellow means the letter is elsewhere in the word. A red or purple half adds a hot or warm hint for this position. Solid red, purple, or gray tiles show the temperature alone.</p>
        <div className={styles.legend}>{[
          ['exact', 'A', 'EXACT', 'Right letter, right position'],
          ['present-hot', 'A', 'PRESENT + HOT', 'Elsewhere in the word; one alphabet step from this position'],
          ['present-warm', 'A', 'PRESENT + WARM', 'Elsewhere in the word; two to five steps from this position'],
          ['present', 'A', 'PRESENT', 'Elsewhere in the word'],
          ['hot', 'B', 'HOT', 'One alphabet step away'],
          ['warm', 'F', 'WARM', 'Two to five alphabet steps away'],
          ['cold', 'Z', 'COLD', 'More than five alphabet steps away']
        ].map(([color, letter, label, detail]) => <div className={styles.legendItem} key={color}><span className={`${styles.legendTile} ${styles[color]}`}>{letter}</span><div><strong>{label}</strong><small>{detail}</small></div></div>)}</div>
        <p className={styles.tip}>Example: If the answer letter at this position is A, B is hot and F is warm. The diagonal's yellow half independently indicates that the guessed letter also appears elsewhere in the word.</p>
      </div>
    </Modal>
    <PuzzleVictory puzzle="Heatword" victory={victory} onClose={closeVictory} />
  </section>;
}
