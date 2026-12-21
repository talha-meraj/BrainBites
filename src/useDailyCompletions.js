import { useCallback, useEffect, useMemo, useState } from 'react';
import { requestJson } from './api';
import { dailyCrosswordSizes, getDailyCrosswordIds } from './data/crosswords';

function heatwordResult(attempt) {
    return {
        timeSeconds: attempt.timeSeconds,
        guessesUsed: attempt.guesses.length,
        won: attempt.won,
        guessColors: attempt.guesses.map(({ colors }) => colors)
    };
}

function dailyClock(now = new Date()) {
    const month = String(now.getMonth() + 1).padStart(2, '0');
    const day = String(now.getDate()).padStart(2, '0');
    return {
        date: `${now.getFullYear()}-${month}-${day}`,
        timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC'
    };
}

function readResults(key) {
    try {
        return JSON.parse(localStorage.getItem(key)) ?? {};
    } catch {
        return {};
    }
}

export default function useDailyCompletions(playerId) {
    const [{ date, timeZone }, setClock] = useState(dailyClock);
    const [sync, setSync] = useState(0);
    const [results, setResults] = useState({});
    const [dailyCrossword, setDailyCrossword] = useState(null);
    const prefix = `brainbites:daily:v1:${playerId ? `player:${playerId}` : 'guest'}:`;
    const crosswordIds = dailyCrossword?.date === date ? dailyCrossword.puzzleIds ?? null : null;
    const crosswordLoadError = dailyCrossword?.date === date ? dailyCrossword.error : null;
    const crosswordKeys = useMemo(() => Object.fromEntries(Object.keys(dailyCrosswordSizes).map(size => [
        size, crosswordIds?.[size] ? `${prefix}${date}:crossword:${crosswordIds[size]}` : null
    ])), [crosswordIds, prefix, date]);
    const heatwordKey = `${prefix}${date}`;
    const storedCrosswords = useMemo(() => Object.fromEntries(Object.entries(crosswordKeys).map(([size, key]) => [
        size, key ? readResults(key) : {}
    ])), [crosswordKeys]);
    const storedHeatword = useMemo(() => readResults(heatwordKey), [heatwordKey]);
    const crosswordResults = Object.fromEntries(Object.entries(crosswordKeys).map(([size, key]) => [
        size, results[key] ?? storedCrosswords[size]
    ]));
    const heatword = results[heatwordKey] ?? storedHeatword;

    const update = useCallback((key, stored, updateResults) => {
        setResults(previous => {
            const existing = previous[key] ?? stored;
            const next = updateResults(existing);
            return next === existing ? previous : { ...previous, [key]: next };
        });
    }, []);

    useEffect(() => {
        try {
            for (const key of [...Object.values(crosswordKeys), heatwordKey]) {
                if (key && results[key]) localStorage.setItem(key, JSON.stringify(results[key]));
            }
        } catch {
            // Keep today's results in memory when browser storage is unavailable.
        }
    }, [crosswordKeys, heatwordKey, results]);

    useEffect(() => {
        const checkClock = () => {
            const next = dailyClock();
            setClock(previous => previous.date === next.date && previous.timeZone === next.timeZone ? previous : next);
        };
        const refresh = () => {
            checkClock();
            setSync(previous => previous + 1);
        };
        const now = new Date();
        const localMidnight = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1).getTime();
        const timer = window.setTimeout(checkClock, Math.max(0, localMidnight - now.getTime()));
        const clockCheck = window.setInterval(checkClock, 30_000);
        window.addEventListener('focus', refresh);
        window.addEventListener('online', refresh);
        document.addEventListener('visibilitychange', checkClock);
        return () => {
            window.clearTimeout(timer);
            window.clearInterval(clockCheck);
            window.removeEventListener('focus', refresh);
            window.removeEventListener('online', refresh);
            document.removeEventListener('visibilitychange', checkClock);
        };
    }, [date, timeZone, sync]);

    useEffect(() => {
        if (crosswordIds) return;
        const controller = new AbortController();

        async function loadCrossword() {
            let puzzleIds;
            if (globalThis.crypto?.subtle) {
                puzzleIds = await getDailyCrosswordIds(date);
            } else {
                const puzzle = await requestJson(`/daily-completions/crossword?size=all&timeZone=${encodeURIComponent(timeZone)}`, {
                    signal: controller.signal
                });
                if (puzzle.date !== date) throw new Error('The crossword date has changed.');
                puzzleIds = puzzle.puzzleIds;
            }
            if (!controller.signal.aborted) setDailyCrossword({ date, puzzleIds });
        }

        loadCrossword().catch(() => {
            if (!controller.signal.aborted) setDailyCrossword({ date, error: 'Unable to load today’s crossword. Try refreshing the page.' });
        });
        return () => controller.abort();
    }, [date, timeZone, sync, crosswordIds]);

    useEffect(() => {
        if (!playerId) return;
        const controller = new AbortController();
        requestJson(`/daily-completions?timeZone=${encodeURIComponent(timeZone)}`, { signal: controller.signal })
            .then((completion) => {
                if (controller.signal.aborted) return;
                if (completion.heatword && completion.heatwordDate === date) {
                    update(heatwordKey, storedHeatword, previous => ({
                        ...previous, heatword: completion.heatword,
                        heatwordAttempt: previous.heatwordAttempt?.finished ? previous.heatwordAttempt : undefined
                    }));
                }
                if (completion.date === date) {
                    for (const [size, result] of Object.entries(completion.crosswords ?? { mini: completion.crossword })) {
                        if (crosswordKeys[size] && result) {
                            update(crosswordKeys[size], storedCrosswords[size], previous => ({
                                ...previous, crossword: result, pendingCrossword: undefined
                            }));
                        }
                    }
                }
            })
            .catch(() => { /* Use the browser's copy until account sync is available. */ });
        return () => controller.abort();
    }, [playerId, date, timeZone, sync, crosswordKeys, heatwordKey, storedCrosswords, storedHeatword, update]);

    const { mini: { pendingCrossword: pendingMini }, midi: { pendingCrossword: pendingMidi },
        large: { pendingCrossword: pendingLarge } } = crosswordResults;
    useEffect(() => {
        if (!playerId) return;
        const pending = Object.entries({ mini: pendingMini, midi: pendingMidi, large: pendingLarge })
            .filter(([size, submission]) => crosswordKeys[size] && submission);
        if (!pending.length) return;
        const controller = new AbortController();
        Promise.allSettled(pending.map(async ([size, submission]) => {
            const { crossword } = await requestJson('/daily-completions/crossword', {
                method: 'PUT', body: { date, timeZone, size, ...submission }, signal: controller.signal
            });
            return { size, crossword };
        })).then(settled => {
            if (controller.signal.aborted) return;
            for (const result of settled) {
                if (result.status === 'fulfilled') {
                    const { size, crossword } = result.value;
                    update(crosswordKeys[size], storedCrosswords[size], previous => ({
                        ...previous, crossword, pendingCrossword: undefined
                    }));
                }
            }
            // Unsuccessful submissions remain saved for a later visit or reconnection.
        });
        return () => controller.abort();
    }, [playerId, date, timeZone, sync, pendingMini, pendingMidi, pendingLarge, crosswordKeys, storedCrosswords, update]);

    const recordHeatword = useCallback((attempt, submit = false) => {
        if (attempt.date !== date || Boolean(playerId) !== attempt.ranked) return;
        update(heatwordKey, storedHeatword, previous => ({
            ...previous,
            heatwordAttemptId: playerId ? undefined : attempt.id,
            heatwordAttempt: attempt,
            heatword: attempt.finished ? heatwordResult(attempt) : previous.heatword,
            pendingHeatword: submit && attempt.finished ? attempt : undefined
        }));
    }, [playerId, date, heatwordKey, storedHeatword, update]);

    const { pendingHeatword } = heatword;
    useEffect(() => {
        if (!pendingHeatword) return;
        const controller = new AbortController();
        requestJson('/heatword/complete', {
            method: 'PUT', signal: controller.signal,
            body: {
                attemptId: pendingHeatword.id,
                guesses: pendingHeatword.guesses.map(({ word }) => word),
                timeSeconds: pendingHeatword.timeSeconds,
                timeZone
            }
        }).then(attempt => {
            if (!controller.signal.aborted) recordHeatword(attempt);
        }).catch(() => { /* Keep the completed round for the next visit or reconnection. */ });
        return () => controller.abort();
    }, [pendingHeatword, timeZone, sync, recordHeatword]);

    const recordCrossword = (size, timeSeconds, grid) => {
        const key = crosswordKeys[size];
        if (!key || dailyClock().date !== date) return;
        update(key, storedCrosswords[size], previous => previous.crossword ? previous : {
            ...previous, crossword: { timeSeconds }, pendingCrossword: playerId ? { timeSeconds, grid } : undefined
        });
    };

    return {
        date, heatwordDate: date, timeZone, crosswordIds, crosswordLoadError, guestAttemptId: heatword.heatwordAttemptId,
        heatword: heatword.heatword,
        heatwordAttempt: heatword.heatwordAttempt,
        heatwordPending: Boolean(pendingHeatword),
        crosswords: Object.fromEntries(Object.entries(crosswordResults).map(([size, result]) => [size, result.crossword])),
        recordHeatword, recordCrossword
    };
}
