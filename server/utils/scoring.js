export function calculatePoints({ category, guessesUsed = 0, timeSeconds = 0, completed = true }) {
    if (!completed) return 0;

    if (category === 'heatword') {
        const guessPenalty = Math.max(0, guessesUsed - 1) * 150;
        const base = Math.max(400, 1000 - guessPenalty);
        const speedBonus = Math.max(0, 120 - Math.floor(timeSeconds / 2));
        return base + speedBonus;
    }

    // 'word' or 'crossword'
    const speedBonus = Math.max(0, 150 - Math.floor(timeSeconds / 3));
    return 700 + speedBonus;
}

export function getTodayUTC() {
    return new Date().toISOString().slice(0, 10); // 'YYYY-MM-DD'
}

export function getYesterdayUTC() {
    const d = new Date();
    d.setUTCDate(d.getUTCDate() - 1);
    return d.toISOString().slice(0, 10);
}

export function computeNextStreak(lastPlayedDate, currentStreak, longestStreak) {
    const today = getTodayUTC();
    const yesterday = getYesterdayUTC();

    let nextStreak = 1;
    if (lastPlayedDate === today) {
        nextStreak = Math.max(1, currentStreak);
    } else if (lastPlayedDate === yesterday) {
        nextStreak = currentStreak + 1;
    }

    return {
        currentStreak: nextStreak,
        longestStreak: Math.max(longestStreak, nextStreak),
        lastPlayedDate: today,
    };
}