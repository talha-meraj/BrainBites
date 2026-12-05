import { useEffect, useRef, useState } from 'react';
import { ArrowLeft, HelpCircle, RotateCcw } from 'lucide-react';
import Modal from '../common/Modal';
import styles from './Heatword.module.css';

const KEY_ROWS = ['QWERTYUIOP', 'ASDFGHJKL', 'ZXCVBNM'];

export default function Heatword({ setScreen }) {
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
  const startedAt = useRef(Date.now());
  const submittedRef = useRef(false);

  useEffect(() => {
    fetch(`/api/heatword/daily?round=${round}`)
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (data?.maxGuesses) setMaxGuesses(data.maxGuesses);
      })
      .catch(() => { });
  }, [round]);

  useEffect(() => {
    if (!finished || submittedRef.current) return;
    submittedRef.current = true;
    const timeSeconds = Math.max(1, Math.round((Date.now() - startedAt.current) / 1000));

    fetch('/api/scores', {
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
  }, [finished, won, guesses.length, round]);

  const submit = async () => {
    if (finished || submitting) return;
    if (guess.length !== 5) {
      setMessage('Enter five letters to submit your guess.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch('/api/heatword/guess', {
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

      setGuesses((previous) => [...previous, { word: data.guess, colors: data.colors }]);
      setGuess('');
      setMessage('');
      if (data.won) setWon(true);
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
    if (next) setRound((previous) => previous + 1);
    setGuess('');
    setGuesses([]);
    setWon(false);
    setFinished(false);
    setRevealedAnswer('');
    setMessage('');
    setScoreNotice('');
    startedAt.current = Date.now();
    submittedRef.current = false;
  };

  useEffect(() => {
    const handler = (event) => {
      if (showHelp || event.altKey || event.ctrlKey || event.metaKey || ['INPUT', 'TEXTAREA'].includes(event.target?.tagName)) return;
      if (/^[a-z]$/i.test(event.key)) { event.preventDefault(); input(event.key.toUpperCase()); }
      else if (event.key === 'Backspace') { event.preventDefault(); erase(); }
      else if (event.key === 'Enter') { event.preventDefault(); submit(); }
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  });

  const keyboardColors = {};
  const priority = { cold: 0, warm: 1, hot: 2, 'present-cold': 3, 'present-warm': 4, 'present-hot': 5, exact: 6 };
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
        <div className={styles.actions}>{finished ? <button className={styles.primaryButton} onClick={() => restart(true)}>Next puzzle →</button> : <button className={styles.primaryButton} onClick={submit} disabled={submitting}>Submit guess →</button>}<button className={styles.textButton} onClick={() => restart(false)}><RotateCcw size={15} /> Restart</button></div>
      </section>
    </div>

    <Modal isOpen={showHelp} onClose={() => setShowHelp(false)} title="How to read the heat" maxWidth="620px">
      <div className={styles.rulesPanel}>
        <p>Green means an exact match. A diagonal yellow tile means the letter is elsewhere in the word; its other half shows the alphabetical temperature relative to the answer letter at this position. Solid red, purple, or gray tiles show temperature when the letter isn't matched elsewhere.</p>
        <div className={styles.legend}>{[
          ['exact', 'A', 'EXACT', 'Right letter, right position'],
          ['present-hot', 'A', 'PRESENT + HOT', 'Elsewhere in the word; one alphabet step from this position'],
          ['present-warm', 'A', 'PRESENT + WARM', 'Elsewhere in the word; two to five steps from this position'],
          ['present-cold', 'A', 'PRESENT + COLD', 'Elsewhere in the word; more than five steps from this position'],
          ['hot', 'B', 'HOT', 'One alphabet step away'],
          ['warm', 'F', 'WARM', 'Two to five alphabet steps away'],
          ['cold', 'Z', 'COLD', 'More than five alphabet steps away']
        ].map(([color, letter, label, detail]) => <div className={styles.legendItem} key={color}><span className={`${styles.legendTile} ${styles[color]}`}>{letter}</span><div><strong>{label}</strong><small>{detail}</small></div></div>)}</div>
        <p className={styles.tip}>Example: If the answer letter at this position is A, B is hot and F is warm. The diagonal's yellow half independently indicates that the guessed letter also appears elsewhere in the word.</p>
      </div>
    </Modal>
  </section>;
}