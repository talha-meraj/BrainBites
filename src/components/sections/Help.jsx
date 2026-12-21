import { useEffect, useId, useRef } from 'react';
import { X } from 'lucide-react';
import Button from '../common/Button';
import styles from './Help.module.css';

export default function Help({ onClose, onRegister }) {
    const dialog = useRef(null);
    const titleId = useId();

    useEffect(() => {
        const node = dialog.current;
        node.showModal();
        return () => node.close();
    }, []);

    const close = () => {
        dialog.current.close();
        onClose();
    };

    return <dialog ref={dialog} className={styles.dialog} aria-labelledby={titleId}
        onCancel={(event) => { event.preventDefault(); close(); }}>
        <header className={styles.header}>
            <h2 id={titleId}>Help & puzzle rules</h2>
            <button type="button" aria-label="Close help" onClick={close}><X size={20} aria-hidden="true" /></button>
        </header>
        <div className={styles.body}>
            <details open>
                <summary>Daily Heatword</summary>
                <p>Guess the five-letter word before you run out of guesses. Green means the letter is in the right spot. Yellow means it belongs elsewhere in the word. Red means the target letter is one alphabet step away, and purple means it’s two to five away. A split tile gives both clues.</p>
                <p>A new word is available at local midnight. After finishing, you can share your result or start an Infinite round.</p>
            </details>
            <details>
                <summary>Daily Crosswords</summary>
                <p>Use the Across and Down clues to fill every open square. Letters where answers cross must satisfy both clues.</p>
                <p>Mini, Midi and Large crosswords have 5×5, 7×7 and 11×11 grids. Each size gets a new daily puzzle at local midnight.</p>
                <p>Our generated crosswords use vocabulary and definitions from WordNet and the Crossword Nexus Collaborative Word List. <a href="/crossword-data-licenses.txt" target="_blank" rel="noreferrer">Data credits and licenses</a>.</p>
            </details>
            <details>
                <summary>Saved results and analytics</summary>
                <p>Guests can reopen a Daily Heatword result in the same browser. A free account keeps your Daily results and Heatword analytics available when you sign in on another device.</p>
            </details>
            {onRegister && <Button variant="outline" onClick={() => { close(); onRegister(); }}>Create an account</Button>}
        </div>
    </dialog>;
}
