export const heatwordMaxGuesses = 3;
export const alphabetDistance = (a, b) => Math.abs(a.charCodeAt(0) - b.charCodeAt(0));
export const heatwordRevealDurationMs = 1000;
export const heatwordRevealStepMs = 750;
export const heatwordRevealSettleMs = 80;

export function scheduleHeatwordReveal(letterCount, onReveal, onComplete) {
    let revealed = 0;
    let timer;

    function revealNext() {
        revealed += 1;
        onReveal(revealed);
        if (revealed === letterCount) onComplete();
        else timer = setTimeout(revealNext, heatwordRevealStepMs);
    }

    // The letters start on a stagger, but the first result waits for a full flip.
    timer = setTimeout(revealNext, heatwordRevealDurationMs + heatwordRevealSettleMs);
    return () => clearTimeout(timer);
}

// Apply duplicate-letter accounting before adding the alphabetical heat hints.
export function gradeGuess(guess, answer) {
    const result = Array(5).fill(null);
    const remaining = {};

    for (let i = 0; i < 5; i++) {
        if (guess[i] === answer[i]) result[i] = 'exact';
        else remaining[answer[i]] = (remaining[answer[i]] || 0) + 1;
    }

    for (let i = 0; i < 5; i++) {
        if (result[i]) continue;
        const distance = alphabetDistance(guess[i], answer[i]);
        const temperature = distance === 1 ? 'hot' : distance <= 5 ? 'warm' : 'cold';

        if (remaining[guess[i]] > 0) {
            result[i] = temperature === 'cold' ? 'present' : `present-${temperature}`;
            remaining[guess[i]]--;
        } else {
            result[i] = temperature;
        }
    }

    return result;
}
