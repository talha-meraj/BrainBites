import { useCallback, useEffect, useMemo, useState } from 'react';
import { requestJson } from './api';
import { getDailyCrosswordId } from './data/crosswords';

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
    const crosswordId = dailyCrossword?.date === date ? dailyCrossword.puzzleId : null;
    const crosswordLoadError = dailyCrossword?.date === date ? dailyCrossword.error : null;
    const crosswordKey = crosswordId ? `${prefix}${date}:crossword:${crosswordId}` : null;
    const heatwordKey = `${prefix}${date}`;
    const storedCrossword = useMemo(() => crosswordKey ? readResults(crosswordKey) : {}, [crosswordKey]);
    const storedHeatword = useMemo(() => readResults(heatwordKey), [heatwordKey]);
    const crossword = results[crosswordKey] ?? storedCrossword;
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
            for (const key of new Set([crosswordKey, heatwordKey])) {
                if (key && results[key]) localStorage.setItem(key, JSON.stringify(results[key]));
            }
        } catch {
            // Keep today's results in memory when browser storage is unavailable.
        }
    }, [crosswordKey, heatwordKey, results]);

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
        if (crosswordId) return;
        const controller = new AbortController();

        async function loadCrossword() {
            let puzzleId;
            if (globalThis.crypto?.subtle) {
                puzzleId = await getDailyCrosswordId(date);
            } else {
                const puzzle = await requestJson(`/daily-completions/crossword?timeZone=${encodeURIComponent(timeZone)}`, {
                    signal: controller.signal
                });
                if (puzzle.date !== date) throw new Error('The crossword date has changed.');
                puzzleId = puzzle.puzzleId;
            }
            if (!controller.signal.aborted) setDailyCrossword({ date, puzzleId });
        }

        loadCrossword().catch(() => {
            if (!controller.signal.aborted) setDailyCrossword({ date, error: 'Unable to load today’s crossword. Try refreshing the page.' });
        });
        return () => controller.abort();
    }, [date, timeZone, sync, crosswordId]);

    useEffect(() => {
        if (!playerId) return;
        const controller = new AbortController();
        requestJson(`/daily-completions?timeZone=${encodeURIComponent(timeZone)}`, { signal: controller.signal })
            .then((completion) => {
                if (controller.signal.aborted) return;
                if (completion.heatword && completion.heatwordDate === date) {
                    update(heatwordKey, storedHeatword, previous => ({ ...previous, heatword: completion.heatword }));
                }
                if (crosswordKey && completion.crossword && completion.date === date) {
                    update(crosswordKey, storedCrossword, previous => ({
                        ...previous, crossword: completion.crossword, pendingCrossword: undefined
                    }));
                }
            })
            .catch(() => { /* Use the browser's copy until account sync is available. */ });
        return () => controller.abort();
    }, [playerId, date, timeZone, sync, crosswordKey, heatwordKey, storedCrossword, storedHeatword, update]);

    const pendingCrossword = crossword.pendingCrossword;
    useEffect(() => {
        if (!playerId || !crosswordKey || !pendingCrossword) return;
        const controller = new AbortController();
        requestJson('/daily-completions/crossword', {
            method: 'PUT', body: { date, timeZone, ...pendingCrossword }, signal: controller.signal
        }).then(({ crossword }) => {
            if (!controller.signal.aborted) {
                update(crosswordKey, storedCrossword, previous => ({ ...previous, crossword, pendingCrossword: undefined }));
            }
        }).catch(() => { /* A later visit or reconnection can retry the saved result. */ });
        return () => controller.abort();
    }, [playerId, date, timeZone, sync, pendingCrossword, crosswordKey, storedCrossword, update]);

    const recordHeatword = useCallback((attempt) => {
        if (attempt.date !== date || Boolean(playerId) !== attempt.ranked) return;
        update(heatwordKey, storedHeatword, previous => {
            const attemptId = playerId ? undefined : attempt.id;
            const result = attempt.finished && !previous.heatword?.guessColors ? {
                timeSeconds: attempt.timeSeconds,
                guessesUsed: attempt.guesses.length,
                won: attempt.won,
                guessColors: attempt.guesses.map(({ colors }) => colors)
            } : previous.heatword;
            if (previous.heatwordAttemptId === attemptId && previous.heatword === result) return previous;
            return { ...previous, heatword: result, heatwordAttemptId: attemptId };
        });
    }, [playerId, date, heatwordKey, storedHeatword, update]);

    const recordCrossword = (timeSeconds, grid) => {
        if (!crosswordKey || dailyClock().date !== date) return;
        update(crosswordKey, storedCrossword, previous => previous.crossword ? previous : {
            ...previous, crossword: { timeSeconds }, pendingCrossword: playerId ? { timeSeconds, grid } : undefined
        });
    };

    return {
        date, heatwordDate: date, timeZone, crosswordId, crosswordLoadError, guestAttemptId: heatword.heatwordAttemptId,
        heatword: heatword.heatword, crossword: crossword.crossword, recordHeatword, recordCrossword
    };
}
