export const heatwordMaxGuesses = 3;
export const alphabetDistance = (a, b) => Math.abs(a.charCodeAt(0) - b.charCodeAt(0));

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
