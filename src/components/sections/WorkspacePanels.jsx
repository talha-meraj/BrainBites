import { useEffect, useState } from 'react';
import { requestJson } from '../../api';
import styles from './WorkspaceDemo.module.css';

function WorkspaceList({ path, children }) {
    const [data, setData] = useState(null);
    const [error, setError] = useState('');
    const [revision, setRevision] = useState(0);

    useEffect(() => {
        const controller = new AbortController();
        requestJson(path, { signal: controller.signal })
            .then(payload => {
                if (controller.signal.aborted) return;
                setData(payload);
                setError('');
            })
            .catch(requestError => {
                if (!controller.signal.aborted) setError(requestError.message);
            });
        return () => controller.abort();
    }, [path, revision]);

    const reload = () => setRevision(value => value + 1);
    return <>
        {error && <p role="alert">{error} <button type="button" onClick={reload}>Retry</button></p>}
        {!data && !error && <p role="status">Loading…</p>}
        {data && children(data, reload)}
    </>;
}

function WorkspaceForm({ path, method = 'POST', toBody, onSaved, children, label }) {
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState('');

    const submit = async event => {
        event.preventDefault();
        setError('');
        setBusy(true);
        const form = event.currentTarget;
        try {
            const data = await requestJson(path, { method, body: toBody(new FormData(form)) });
            onSaved(data, form);
        } catch (requestError) {
            setError(requestError.message);
        } finally {
            setBusy(false);
        }
    };

    return (
        <form onSubmit={submit}>
            <fieldset disabled={busy} className={styles.workspaceFields}>
                {children}
                <div className={styles.actions}><button type="submit">{busy ? 'Saving…' : label}</button></div>
            </fieldset>
            {error && <p role="alert">{error}</p>}
        </form>
    );
}

export function PuzzleEditor({ puzzle, onSaved }) {
    const [saved, setSaved] = useState(false);
    return (
        <div className={styles.panel}>
            <h2>{puzzle ? `Edit ${puzzle.title}` : 'New puzzle draft'}</h2>
            <WorkspaceForm
                path={puzzle ? `/workspace/creator/puzzles/${puzzle._id}` : '/workspace/creator/puzzles'}
                method={puzzle ? 'PATCH' : 'POST'}
                label="Save draft"
                toBody={form => Object.fromEntries(form)}
                onSaved={(data, form) => {
                    setSaved(true);
                    if (!puzzle) form.reset();
                    onSaved?.(data);
                }}
            >
                <label>Title<input name="title" defaultValue={puzzle?.title} maxLength={120} required /></label>
                <label>Instructions<textarea name="instructions" defaultValue={puzzle?.instructions} maxLength={5000} rows={4} required /></label>
                <label>Answer<textarea name="answer" defaultValue={puzzle?.answer} maxLength={1000} rows={2} required /></label>
            </WorkspaceForm>
            {saved && <p role="status">Draft saved.</p>}
        </div>
    );
}

export function PuzzlesPanel({ administrator, openEditor }) {
    const [editing, setEditing] = useState(null);
    const [query, setQuery] = useState('');
    const [filter, setFilter] = useState('All');
    const path = `/workspace/${administrator ? 'admin' : 'creator'}/puzzles`;

    return <WorkspaceList path={path}>{({ puzzles }, reload) => {
        const visible = puzzles.filter(puzzle =>
            puzzle.title.toLowerCase().includes(query.trim().toLowerCase()) &&
            (filter === 'All' || puzzle.published === (filter === 'Published'))
        );
        return <>
            <div className={styles.panel}>
                <div className={styles.toolbar}>
                    <input aria-label="Search puzzles" placeholder="Search puzzles" value={query} onChange={event => setQuery(event.target.value)} />
                    <select aria-label="Filter publication status" value={filter} onChange={event => setFilter(event.target.value)}>
                        {['All', 'Published', 'Draft'].map(option => <option key={option}>{option}</option>)}
                    </select>
                    {!administrator && <button type="button" onClick={openEditor}>New puzzle</button>}
                </div>
                {!visible.length && <p>No puzzles match this view.</p>}
                {visible.map(puzzle => <article key={puzzle._id} className={styles.listRow}>
                    <div>
                        <h3>{puzzle.title}</h3>
                        <p>{puzzle.published ? 'Published' : 'Draft'}{puzzle.blocked ? ' · Moderation hold' : ''}</p>
                        {administrator && <p>By {puzzle.owner?.username || 'Unknown creator'}</p>}
                        <p>{puzzle.instructions}</p>
                        {puzzle.blocked && <p>Reason: {puzzle.moderationReason}</p>}
                    </div>
                    {administrator ? (
                        <WorkspaceForm path={`${path}/${puzzle._id}/moderation`} method="PATCH"
                            label={puzzle.blocked ? 'Clear hold' : 'Unpublish and block'}
                            toBody={form => ({ blocked: !puzzle.blocked, reason: form.get('reason') })}
                            onSaved={(data, form) => { form.reset(); reload(); }}>
                            {!puzzle.blocked && <label>Moderation reason<input name="reason" maxLength={1000} required /></label>}
                        </WorkspaceForm>
                    ) : <div>
                        {!puzzle.published && <button type="button" onClick={() => setEditing(puzzle._id)}>Edit draft</button>}
                        {(!puzzle.blocked || puzzle.published) && (
                            <WorkspaceForm path={`${path}/${puzzle._id}/publication`} method="PATCH"
                                label={puzzle.published ? 'Unpublish' : 'Publish'}
                                toBody={() => ({ published: !puzzle.published })}
                                onSaved={() => { setEditing(null); reload(); }} />
                        )}
                    </div>}
                </article>)}
            </div>
            {!administrator && puzzles.some(item => item._id === editing && !item.published) && (
                <PuzzleEditor key={editing} puzzle={puzzles.find(item => item._id === editing)} onSaved={reload} />
            )}
        </>;
    }}</WorkspaceList>;
}

export function CreatorFeedback() {
    const path = '/workspace/creator/feedback';
    return <WorkspaceList path={path}>{({ feedback }, reload) => <div className={styles.panel}>
        {!feedback.length && <p>No feedback has been submitted for your puzzles.</p>}
        {feedback.map(item => <article key={item._id} className={styles.listRow}>
            <div>
                <h3>{item.puzzle?.title || 'Puzzle'}</h3>
                <p>{item.author?.username || item.username || 'Player'}: {item.text}</p>
                {item.reviewed && <p>Review decision: {item.decision}</p>}
            </div>
            <WorkspaceForm path={`${path}/${item._id}`} method="PATCH" label={item.reviewed ? 'Reopen' : 'Mark reviewed'}
                toBody={form => ({ reviewed: !item.reviewed, decision: form.get('decision') })}
                onSaved={(data, form) => { form.reset(); reload(); }}>
                {!item.reviewed && <label>Review decision<textarea name="decision" maxLength={1000} required /></label>}
            </WorkspaceForm>
        </article>)}
    </div>}</WorkspaceList>;
}

export function ScoreAudit() {
    const path = '/workspace/admin/scores';
    return <WorkspaceList path={path}>{({ scores }, reload) => <div className={styles.panel}>
        <h2>Recorded scores</h2>
        <WorkspaceList path="/workspace/admin/puzzles">{({ puzzles }) => (
            <WorkspaceForm path={path} label="Record score"
                toBody={form => ({ ...Object.fromEntries(form), points: Number(form.get('points')) })}
                onSaved={(data, form) => { form.reset(); reload(); }}>
                <label>Record reference<input name="reference" maxLength={120} required /></label>
                <label>Player username<input name="username" maxLength={256} required /></label>
                <label>Puzzle<select name="puzzleId" defaultValue="" required>
                    <option value="" disabled>Choose a puzzle</option>
                    {puzzles.map(puzzle => <option key={puzzle._id} value={puzzle._id}>{puzzle.title}</option>)}
                </select></label>
                <label>Points<input name="points" type="number" min="0" step="1" required /></label>
            </WorkspaceForm>
        )}</WorkspaceList>
        {!scores.length && <p>No recorded scores.</p>}
        {scores.map(score => <article key={score._id} className={styles.listRow}>
            <div>
                <h3>{score.player?.username || score.username || 'Player'} · {score.points} points</h3>
                <p>{score.puzzle?.title || score.puzzleId}{score.reference ? ` · ${score.reference}` : ''}</p>
                {score.flagged && <p>Flagged: {score.flagReason}</p>}
            </div>
            <WorkspaceForm path={`${path}/${score._id}/flag`} method="PATCH" label={score.flagged ? 'Clear flag' : 'Flag score'}
                toBody={form => ({ flagged: !score.flagged, reason: form.get('reason') })}
                onSaved={(data, form) => { form.reset(); reload(); }}>
                {!score.flagged && <label>Flag reason<input name="reason" maxLength={1000} required /></label>}
            </WorkspaceForm>
        </article>)}
    </div>}</WorkspaceList>;
}

export function PlayerTools({ user, timeZone, refreshSession }) {
    const [preferenceNotice, setPreferenceNotice] = useState('');
    const [feedbackNotice, setFeedbackNotice] = useState('');
    const path = '/workspace/feedback-puzzles';
    return <>
        <WorkspaceList path={`/dashboard/stats?timeZone=${encodeURIComponent(timeZone || 'UTC')}`}>{({ playerStats, recentScores }) => <div className={styles.panel}>
            <h2>Progress</h2>
            <p>{playerStats.completedCount} completed · {playerStats.currentStreak} day streak · {playerStats.scores.overall} points</p>
            {!!recentScores.length && <>
                <h3>Recent scores</h3>
                {recentScores.map(score => <p key={score._id}>{score.puzzleId} · {score.points} points{score.flagged ? ' · Flagged' : ''}</p>)}
            </>}
        </div>}</WorkspaceList>
        <div className={styles.panel}>
            <h2>Email preferences</h2>
            <WorkspaceForm path="/auth/preferences" method="PATCH" label="Save email preferences"
                toBody={form => ({ puzzleReminders: form.has('puzzleReminders') })}
                onSaved={() => { setPreferenceNotice('Email preferences saved.'); refreshSession(); }}>
                <label><input name="puzzleReminders" type="checkbox" defaultChecked={user.puzzleReminders} /> Daily puzzle reminders</label>
            </WorkspaceForm>
            {preferenceNotice && <p role="status">{preferenceNotice}</p>}
        </div>
        <div className={styles.panel}>
            <h2>Send puzzle feedback</h2>
            <WorkspaceList path={path}>{({ puzzles }) => puzzles.length ? (
                <PlayerFeedbackForm puzzles={puzzles} onSaved={setFeedbackNotice} />
            ) : <p>No published creator puzzles are available for feedback.</p>}</WorkspaceList>
            {feedbackNotice && <p role="status">{feedbackNotice}</p>}
        </div>
    </>;
}

function PlayerFeedbackForm({ puzzles, onSaved }) {
    const [selected, setSelected] = useState('');
    const puzzle = puzzles.find(item => item._id === selected);
    return <>
        <label>Choose a published puzzle<select value={selected} onChange={event => setSelected(event.target.value)}>
            <option value="">Select a puzzle</option>
            {puzzles.map(item => <option key={item._id} value={item._id}>{item.title}</option>)}
        </select></label>
        {puzzle && <>
            <p>{puzzle.instructions}</p>
            <WorkspaceForm key={puzzle._id} path={`/workspace/feedback-puzzles/${puzzle._id}/feedback`} label="Send feedback"
                toBody={form => ({ text: form.get('text') })}
                onSaved={(data, form) => { form.reset(); onSaved(data.message); }}>
                <label>Feedback<textarea name="text" maxLength={2000} required /></label>
            </WorkspaceForm>
        </>}
    </>;
}
