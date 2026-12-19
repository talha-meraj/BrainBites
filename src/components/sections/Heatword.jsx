import { requestJson } from '../../api';
import { useEffect, useRef, useState } from 'react';
import { ArrowLeft, Check, Copy, HelpCircle, RotateCcw } from 'lucide-react';
import Modal from '../common/Modal';
import PuzzleVictory, { usePuzzleVictory } from '../common/PuzzleVictory';
import CompletedPuzzleComponent from '../common/CompletedPuzzleComponent';
import {
  alphabetDistance, gradeGuess, heatwordMaxGuesses, heatwordRevealDurationMs, heatwordRevealStepMs, scheduleHeatwordReveal
} from '../../data/heatword';
import createHeatwordShareImage from '../../data/heatwordShareImage';
import HeatwordAnalytics from './HeatwordAnalytics';
import styles from './Heatword.module.css';

const KEY_ROWS = ['QWERTYUIOP', 'ASDFGHJKL', 'ZXCVBNM'];
const COPY_PENDING = 'Preparing image…';
const COPY_SUCCESS = 'Image copied to clipboard.';

const ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
const infiniteWords = [
  'BADGE', 'BAKER', 'BIRCH', 'BLOOM', 'BRAIN', 'BRICK', 'BRUSH', 'CANDY', 'CIDER', 'CLEAN',
  'CLOUD', 'CORAL', 'CROWN', 'DAISY', 'DOUGH', 'DRIFT', 'EAGLE', 'EARTH', 'ELBOW', 'FABLE',
  'FIELD', 'FINCH', 'FLINT', 'FLOUR', 'GHOST', 'GLASS', 'GLOBE', 'GRAPE', 'HEART', 'HERON',
  'JUICE', 'KOALA', 'LATCH', 'LIGHT', 'LILAC', 'MANGO', 'MARSH', 'METAL', 'MOUSE', 'OCEAN',
  'PAINT', 'PANDA', 'PATCH', 'PEACH', 'PILOT', 'PLANT', 'PLAZA', 'QUILL', 'ROBIN', 'ROCKY',
  'SCALE', 'SHADE', 'SHEEP', 'SILKY', 'SKATE', 'SLATE', 'SMILE', 'STONE', 'TIGER', 'TOAST',
  'TULIP', 'WATER', 'WHALE', 'WINDY', 'YEAST', 'ZEBRA'
];

function infiniteAttempt(previousSolution) {
  const words = infiniteWords.filter((word) => word !== previousSolution);
  return {
    solution: words[Math.floor(Math.random() * words.length)],
    maxGuesses: heatwordMaxGuesses,
    guesses: []
  };
}

function HeatwordCopyToast({ status }) {
  const [dismissed, setDismissed] = useState(false);

  useEffect(() => {
    const fadeInMs = window.matchMedia('(prefers-reduced-motion: no-preference)').matches ? 180 : 0;
    const timeout = window.setTimeout(() => setDismissed(true), fadeInMs + 2000);
    return () => window.clearTimeout(timeout);
  }, []);

  return <div className={`${styles.copyToast} ${dismissed ? styles.copyToastDismissed : ''}`} aria-hidden="true">
    <button type="button" className={`${styles.copyToastButton} popup-fade-in`} tabIndex={-1}
      onMouseDown={(event) => event.preventDefault()} onClick={() => setDismissed(true)}>
      {status === COPY_SUCCESS && <Check size={15} aria-hidden="true" />}{status}
    </button>
  </div>;
}

function HeatwordShare({ result, allowSolution = false, children }) {
  const [status, setStatus] = useState('');
  const [copying, setCopying] = useState(false);
  const [download, setDownload] = useState(null);
  const copyInProgress = useRef(false);
  const downloadLink = useRef(null);
  const hasLetters = result.guesses.every(({ word }) => word?.length === 5);
  const showToast = status === COPY_PENDING || status === COPY_SUCCESS;

  useEffect(() => {
    if (!download) return;
    const url = URL.createObjectURL(download.blob);
    downloadLink.current.href = url;
    return () => URL.revokeObjectURL(url);
  }, [download]);

  const copyResult = async (event, showLetters) => {
    if (copyInProgress.current) return;
    copyInProgress.current = true;
    setCopying(true);
    setDownload(null);
    setStatus(COPY_PENDING);
    try {
      const png = createHeatwordShareImage({ ...result, showLetters, theme: getComputedStyle(event.currentTarget) });
      let feedback;
      if (!window.isSecureContext) {
        feedback = 'Copying images requires HTTPS or localhost. You can download the PNG.';
      } else if (!navigator.clipboard?.write || typeof ClipboardItem !== 'function' || ClipboardItem.supports?.('image/png') === false) {
        feedback = 'This browser does not support copying PNG images. You can download the PNG.';
      } else {
        try {
          // Request clipboard access during the click, while PNG encoding is pending.
          await navigator.clipboard.write([new ClipboardItem({ 'image/png': png })]);
          setStatus(COPY_SUCCESS);
          return;
        } catch (error) {
          feedback = ['NotAllowedError', 'SecurityError'].includes(error?.name)
            ? 'Clipboard access was blocked. Keep this tab active and check its clipboard permissions, or download the PNG.'
            : 'Could not copy the image. Try again or download the PNG.';
        }
      }
      setDownload({ blob: await png, filename: showLetters ? 'heatword-solution.png' : 'heatword-hidden.png' });
      setStatus(feedback);
    } catch {
      setStatus('Could not create the result image. Try sharing again.');
    } finally {
      copyInProgress.current = false;
      setCopying(false);
    }
  };

  return <div className={styles.share}>
    <div className={styles.shareButtons}>
      {allowSolution && <button type="button" className={styles.textButton} disabled={!hasLetters} aria-disabled={copying || undefined}
        title={hasLetters ? undefined : 'Letters are unavailable for this saved result'} onClick={(event) => copyResult(event, true)}>
        <Copy size={15} aria-hidden="true" /> Share Solution
      </button>}
      <button type="button" className={styles.textButton} aria-disabled={copying || undefined} onClick={(event) => copyResult(event, false)}>
        <Copy size={15} aria-hidden="true" /> {allowSolution ? 'Share Hidden' : 'Share'}
      </button>
      {children}
    </div>
    <span className={showToast ? styles.shareAnnouncement : styles.shareStatus} role="status">{status}</span>
    {showToast && <HeatwordCopyToast key={status} status={status} />}
    {download && <a ref={downloadLink} className={styles.textButton} download={download.filename}>Download PNG</a>}
  </div>;
}

export default function Heatword({ setScreen, playerId, playerName, infinite = false, timeZone, puzzleDate, completion, guestAttemptId, onAttempt }) {
  const [attempt, setAttempt] = useState(() => infinite ? infiniteAttempt() : null);
  const [reload, setReload] = useState(0);
  const dailyAttemptId = useRef(guestAttemptId);
  const guestResultOnly = !infinite && !playerId && !guestAttemptId && Boolean(completion);
  const title = infinite ? 'Infinite Heatword' : 'Daily Heatword';
  const [guess, setGuess] = useState('');
  const { maxGuesses = heatwordMaxGuesses, guesses = [], won = false, finished = false, answer: revealedAnswer } = attempt ?? {};
  const [submitting, setSubmitting] = useState(false);
  const [reveal, setReveal] = useState(null);
  const inputLock = useRef(false);
  const cancelReveal = useRef(null);
  const submissionController = useRef(null);
  const revealing = reveal !== null;
  const roundComplete = finished && !revealing;
  const keyboardDisabled = !attempt || finished || submitting || revealing;
  const [message, setMessage] = useState('');
  const [showHelp, setShowHelp] = useState(false);
  const [showAnalytics, setShowAnalytics] = useState(false);
  const analyticsTrigger = useRef(null);
  const [lossSummary, setLossSummary] = useState(null);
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
  const selectAlphabetLetter = (event, letter) => {
    const moved = touchStart.current?.moved;
    touchStart.current = null;
    if (moved) return;
    setPinnedLetter((previous) => previous === letter ? null : letter);
    if (event.detail === 0) revealScrollbar();
    else event.currentTarget.blur();
  };
  const { victory, celebrate, resetVictory, closeVictory, elapsedSeconds } = usePuzzleVictory('heatword', playerId, { persist: !infinite });
  const summary = revealing ? null : victory ?? lossSummary;

  useEffect(() => () => {
    cancelReveal.current?.();
    submissionController.current?.abort();
  }, []);

  useEffect(() => {
    if (infinite || guestResultOnly) return;
    const controller = new AbortController();
    requestJson('/heatword/attempts', {
      method: 'POST', body: { timeZone, attemptId: dailyAttemptId.current }, signal: controller.signal
    }).then((data) => {
      if (controller.signal.aborted) return;
      dailyAttemptId.current = data.id;
      setAttempt(data);
    })
      .catch((error) => { if (!controller.signal.aborted) setMessage(error.message); });
    return () => controller.abort();
  }, [infinite, reload, guestResultOnly, timeZone]);

  useEffect(() => {
    if (!infinite && attempt) onAttempt(attempt);
  }, [infinite, attempt, onAttempt]);

  const showRoundSummary = (result) => {
    if (!result.finished) return;
    setShowHelp(false);
    const guessesUsed = result.guesses.length;
    if (result.won) celebrate(guessesUsed, result.timeSeconds);
    else setLossSummary({ phrase: 'Complete', won: false, guesses: guessesUsed, timeSeconds: result.timeSeconds });
  };

  const applyGuessResult = (result) => {
    const matchesGuess = result.guesses.at(-1)?.word === guess;
    const newGuess = matchesGuess && result.guesses.length > guesses.length;
    setAttempt(result);
    setGuess('');
    setMessage('');

    if (newGuess) {
      const rowIndex = result.guesses.length - 1;
      const letterCount = result.guesses[rowIndex].word.length;
      setReveal({ rowIndex, revealed: 0 });
      cancelReveal.current = scheduleHeatwordReveal(
        letterCount,
        revealed => setReveal({ rowIndex, revealed }),
        () => {
          if (result.finished) setShowHelp(false);
          setReveal(null);
          inputLock.current = false;
          cancelReveal.current = null;
        }
      );
    } else {
      inputLock.current = false;
    }

    // Record the result immediately, while keeping its summary hidden until the tiles are revealed.
    if (matchesGuess) showRoundSummary(result);
  };

  const submit = async () => {
    if (!attempt || finished || inputLock.current) return;
    if (guess.length !== 5) {
      setMessage('Enter five letters to submit your guess.');
      return;
    }
    inputLock.current = true;

    if (infinite) {
      const wonRound = guess === attempt.solution;
      const nextGuesses = [...guesses, { word: guess, colors: gradeGuess(guess, attempt.solution) }];
      const finishedRound = wonRound || nextGuesses.length === maxGuesses;
      const result = {
        ...attempt,
        guesses: nextGuesses,
        won: wonRound,
        finished: finishedRound,
        answer: finishedRound ? attempt.solution : null,
        timeSeconds: finishedRound ? elapsedSeconds() : null
      };
      applyGuessResult(result);
      return;
    }

    const controller = new AbortController();
    submissionController.current = controller;
    setSubmitting(true);
    try {
      const data = await requestJson('/heatword/guess', {
        method: 'POST',
        body: { guess, attemptId: attempt.id, expectedGuesses: guesses.length, timeZone },
        signal: controller.signal,
      });
      if (!controller.signal.aborted) applyGuessResult(data);
    } catch (error) {
      if (!controller.signal.aborted) {
        inputLock.current = false;
        setMessage(error.message);
      }
    } finally {
      if (!controller.signal.aborted) setSubmitting(false);
      if (submissionController.current === controller) submissionController.current = null;
    }
  };

  const input = (letter) => {
    if (attempt && !finished && !inputLock.current) {
      setGuess((previous) => (previous + letter).slice(0, 5));
      setMessage('');
    }
  };
  const erase = () => {
    if (attempt && !finished && !inputLock.current) setGuess((previous) => previous.slice(0, -1));
  };
  const nextInfinitePuzzle = () => {
    if (inputLock.current) return;
    setAttempt((previous) => infiniteAttempt(previous.solution));
    setGuess('');
    setMessage('');
    setLossSummary(null);
    resetVictory();
  };

  useEffect(() => {
    const handler = (event) => {
      if (roundComplete || summary || showHelp || event.defaultPrevented || event.isComposing || event.altKey || event.ctrlKey || event.metaKey ||
          event.target?.closest?.('input, textarea, select, [contenteditable], dialog[open], [aria-modal="true"]')) return;
      if (/^[a-z]$/i.test(event.key)) { event.preventDefault(); input(event.key.toUpperCase()); }
      else if (event.key === 'Backspace') { event.preventDefault(); erase(); }
      else if (event.key === 'Enter' && !event.target?.closest?.('button, a')) {
        event.preventDefault();
        if (!event.repeat) submit();
      }
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  });

  const keyboardColors = {};
  const priority = { cold: 0, warm: 1, hot: 2, present: 3, 'present-warm': 4, 'present-hot': 5, exact: 6 };
  guesses.forEach(({ word, colors }, rowIndex) => [...word].forEach((letter, index) => {
    if (reveal?.rowIndex === rowIndex && index >= reveal.revealed) return;
    const color = colors[index];
    if (!keyboardColors[letter] || priority[color] > priority[keyboardColors[letter]]) keyboardColors[letter] = color;
  }));

  const rows = guesses.map((entry, rowIndex) => [...entry.word].map((letter, i) => {
    const revealingRow = reveal?.rowIndex === rowIndex;
    const visible = !revealingRow || i < reveal.revealed;
    return {
      letter,
      color: visible ? entry.colors[i] : 'empty',
      revealColor: visible ? null : entry.colors[i],
      revealDelay: i * heatwordRevealStepMs
    };
  }));
  if (!finished && rows.length < maxGuesses) rows.push(Array.from({ length: 5 }, (_, i) => ({ letter: guess[i] || '', color: 'empty' })));
  while (rows.length < maxGuesses) rows.push(Array.from({ length: 5 }, () => ({ letter: '', color: 'empty' })));
  const puzzleLabel = infinite ? title : `Daily · ${attempt?.date ?? puzzleDate}`;
  const shareResult = { guesses, maxGuesses, won, timeSeconds: attempt?.timeSeconds, puzzleLabel, playerName };
  const analyticsButton = <button type="button" className={styles.textButton} aria-haspopup={playerId ? 'dialog' : undefined}
    onClick={(event) => {
      if (!playerId) return setScreen('register');
      analyticsTrigger.current = event.currentTarget;
      setShowAnalytics(true);
    }}>
    {playerId ? 'View Analytics' : 'Register to get statistics'}
  </button>;
  const shareActions = roundComplete && <HeatwordShare result={shareResult} allowSolution={infinite}>
    {!infinite && analyticsButton}
  </HeatwordShare>;

  if (guestResultOnly && !attempt) {
    return <section className={styles.standardPage}>
      <CompletedPuzzleComponent title={title} result={completion} heading="h1">
        <div className={styles.actions}>
          {completion.guessColors?.length > 0 ? <HeatwordShare result={{
            ...shareResult, ...completion, guesses: completion.guessColors.map(colors => ({ colors }))
          }}>{analyticsButton}</HeatwordShare> : analyticsButton}
          <button type="button" className={styles.primaryButton} onClick={() => setScreen('heatword-infinite')}>Play Infinite Heatword</button>
          <button type="button" className={styles.textButton} onClick={() => setScreen('home')}><ArrowLeft size={16} /> Back to home</button>
        </div>
      </CompletedPuzzleComponent>
    </section>;
  }

  return <section className={styles.standardPage}>
    <header className={styles.sectionTitle}>
      <div><span className={styles.eyebrow}>WORD GAME</span><h1>{title}</h1><p>{infinite ? 'Play as many rounds as you like. Results stay in this round.' : `${maxGuesses} guesses. A new puzzle at local midnight.`}</p></div>
      <div className={styles.headerActions}>
        {(infinite || roundComplete) && <button type="button" className={styles.textButton} onClick={() => setScreen(infinite ? 'heatword' : 'heatword-infinite')}>
          {infinite ? 'Daily Heatword' : 'Infinite Heatword'}
        </button>}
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
                {[...ALPHABET].map((letter) => <button type="button" className={`${styles.alphabetLetter} ${alphabetColor(letter)}`} key={letter} aria-pressed={pinnedLetter === letter} aria-label={`${letter}: preview neighboring letters`} onPointerEnter={(event) => { if (event.pointerType === 'mouse') { setHoverLetter(letter); revealScrollbar(); } }} onPointerLeave={(event) => { if (event.pointerType === 'mouse') setHoverLetter(null); }} onTouchStart={(event) => { touchStart.current = { x: event.touches[0].clientX, y: event.touches[0].clientY }; }} onTouchMove={(event) => { if (touchStart.current && (Math.abs(event.touches[0].clientX - touchStart.current.x) > 8 || Math.abs(event.touches[0].clientY - touchStart.current.y) > 8)) touchStart.current.moved = true; }} onClick={(event) => selectAlphabetLetter(event, letter)}>{letter}</button>)}
              </div>
            </div>
            <div className={`${styles.alphabetTrack} ${scrollbarVisible ? styles.alphabetTrackVisible : ''}`} role="scrollbar" aria-label="Alphabet horizontal scrollbar" aria-orientation="horizontal" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(scrollMetrics.content > scrollMetrics.width ? scrollMetrics.left / (scrollMetrics.content - scrollMetrics.width) * 100 : 0)} tabIndex={0} onFocus={revealScrollbar} onKeyDown={(event) => { const node = alphabetScrollRef.current; if (!node) return; if (event.key === 'ArrowRight' || event.key === 'ArrowLeft') { event.preventDefault(); node.scrollLeft += event.key === 'ArrowRight' ? 40 : -40; revealScrollbar(); } }} onPointerDown={startScrollbarDrag} onPointerMove={(event) => { if (draggingScrollbar.current) moveScrollbarTo(event); }} onPointerUp={stopScrollbarDrag} onPointerCancel={stopScrollbarDrag}>
              <div className={styles.alphabetThumb} style={{ width: `${thumbFraction * 100}%`, left: `${thumbOffset * 100}%` }} />
            </div>
          </div>
          <small className={styles.alphabetHint}>Hover or tap a letter: green = selected · red = ±1 · purple = ±2–5. Tap again to clear.</small>
        </div>
        <div className={styles.board} role="grid" aria-label={`${maxGuesses} five-letter guesses`} aria-busy={revealing}
          style={{ '--tile-reveal-duration': `${heatwordRevealDurationMs}ms` }}>
          {rows.map((row, rowIndex) => <div className={styles.boardRow} role="row" key={rowIndex}>
            {row.map(({ letter, color, revealColor, revealDelay }, colIndex) => (
              <div role="gridcell" key={colIndex}
                aria-label={`Row ${rowIndex + 1}, letter ${colIndex + 1}: ${letter || 'empty'}${color !== 'empty' ? `, ${color}` : ''}`}
                className={`${styles.tile} ${revealColor ? styles.flippingTile : styles[color]}`}>
                {revealColor ? <div className={styles.tileFlip} aria-hidden="true" style={{ '--tile-reveal-delay': `${revealDelay}ms` }}>
                  <span className={styles.tileFace}>{letter}</span>
                  <span className={`${styles.tileFace} ${styles.tileBack} ${styles[revealColor]}`}>{letter}</span>
                </div> : letter}
              </div>
            ))}
          </div>)}
        </div>
        <div className={styles.status} role="status">{revealing ? 'Revealing guess…' : submitting ? 'Checking guess…' : finished ? won ? `Solved in ${guesses.length} ${guesses.length === 1 ? 'guess' : 'guesses'}!` : `Out of guesses. The word was ${revealedAnswer}.` : message || (attempt ? `Guess ${guesses.length + 1} of ${maxGuesses}` : 'Loading puzzle…')}</div>
        {shareActions && <div className={styles.resultActions}>{shareActions}</div>}
        <div className={styles.keyboard} aria-label="On-screen keyboard" onClick={(event) => {
          // Pointer users can resume typing without Enter activating the last clicked key.
          if (event.detail > 0) event.target.closest('button')?.blur();
        }}>
          {KEY_ROWS.map((row) => <div className={styles.keyboardRow} key={row}>
            {[...row].map((letter) => <button key={letter} disabled={keyboardDisabled} type="button" onClick={() => input(letter)} className={`${styles.key} ${keyboardColors[letter] ? styles[keyboardColors[letter]] : ''}`}>{letter}</button>)}
          </div>)}
          <div className={styles.keyboardRow}><button className={styles.wideKey} onClick={submit} disabled={keyboardDisabled}>ENTER</button><button className={styles.wideKey} onClick={erase} disabled={keyboardDisabled}>DELETE</button></div>
        </div>
        <div className={styles.actions}>
          {infinite && <button className={roundComplete ? styles.primaryButton : styles.textButton} onClick={nextInfinitePuzzle} disabled={revealing}><RotateCcw size={15} /> {roundComplete ? 'Next puzzle' : 'New puzzle'}</button>}
          {!infinite && !attempt && message && <button className={styles.textButton} onClick={() => { setMessage(''); setReload((previous) => previous + 1); }}><RotateCcw size={15} /> Reload puzzle</button>}
        </div>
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
    <PuzzleVictory puzzle={title} victory={summary} answer={revealedAnswer} onClose={() => { closeVictory(); setLossSummary(null); }}>
      {shareActions}
    </PuzzleVictory>
    {showAnalytics && <HeatwordAnalytics onClose={() => {
      analyticsTrigger.current?.focus({ preventScroll: true });
      setShowAnalytics(false);
    }} />}
  </section>;
}
