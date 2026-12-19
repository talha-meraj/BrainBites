import styles from './WorkspaceDemo.module.css';
import AdminUsers from './AdminUsers';
import { CreatorFeedback, PlayerTools, PuzzleEditor, PuzzlesPanel } from './WorkspacePanels';
import { dailyCrosswordSizes } from '../../data/crosswords';

const labels = {
    'creator-overview': ['CREATOR SPACE', 'Creator overview'],
    'creator-puzzles': ['CONTENT LIBRARY', 'My puzzles'],
    'creator-editor': ['PUZZLE STUDIO', 'Create puzzle'],
    'creator-feedback': ['PLAYER INSIGHTS', 'Feedback'],
    'admin-overview': ['ADMINISTRATION', 'Overview'],
    'admin-users': ['ACCOUNT MANAGEMENT', 'Users'],
    'admin-puzzles': ['CONTENT MODERATION', 'Puzzles'],
    'player-dashboard': ['PLAYER SPACE', 'My account']
};

const quickActions = {
    'creator-overview': [['My puzzles', 'creator-puzzles'], ['Create a puzzle', 'creator-editor'], ['Read feedback', 'creator-feedback']],
    'admin-overview': [['Manage users', 'admin-users'], ['Review puzzles', 'admin-puzzles']],
    'player-dashboard': [
        ['Play Daily Heatword', 'heatword'],
        ...Object.values(dailyCrosswordSizes).map(({ title, screen }) => [`Play Daily ${title}`, screen]),
        ['Play Infinite Heatword', 'heatword-infinite']
    ]
};

export default function WorkspaceDemo({ screen, setScreen, refreshSession, user, heatwordFinished }) {
    const [eyebrow, heading] = labels[screen];
    const actions = quickActions[screen]?.filter(([, target]) => target !== 'heatword-infinite' || heatwordFinished);
    return (
        <section className={styles.standardPage}>
            <header className={styles.sectionTitle}>
                <span className={styles.eyebrow}>{eyebrow}</span>
                <h1>{heading}</h1>
            </header>
            {actions && <div className={styles.panel}>
                <h2>Quick actions</h2>
                <div className={styles.actions}>{actions.map(([label, target]) => (
                    <button type="button" key={target} onClick={() => setScreen(target)}>{label}</button>
                ))}</div>
            </div>}
            {screen === 'creator-editor' && <PuzzleEditor />}
            {screen === 'creator-puzzles' && <PuzzlesPanel key="creator" openEditor={() => setScreen('creator-editor')} />}
            {screen === 'creator-feedback' && <CreatorFeedback />}
            {screen === 'admin-users' && <AdminUsers refreshSession={refreshSession} />}
            {screen === 'admin-puzzles' && <PuzzlesPanel key="administrator" administrator />}
            {screen === 'player-dashboard' && <PlayerTools key={user.id} user={user} refreshSession={refreshSession} />}
        </section>
    );
}
