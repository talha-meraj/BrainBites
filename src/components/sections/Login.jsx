import { useState } from 'react';
import Tag from '../common/Tag';
import Field from '../common/Field';
import Button from '../common/Button';
import styles from './Login.module.css';

/**
 * BrainBites Login View
 * --------------------------------------------
 * Login view connected to the BrainBites authentication API.
 *
 * @param {Function} setScreen - Router dispatcher to switch screens
 * @param {Function} setRole - Updates the authenticated user's role
 */
export default function Login({ setScreen, setRole }) {
    const [username, setUsername] = useState('');
    const [password, setPassword] = useState('');
    const [error, setError] = useState('');
    const [loading, setLoading] = useState(false);

    // Real backend login
    const handleSubmit = async (e) => {
        e.preventDefault();

        setError('');

        if (!username.trim() || !password) {
            setError('Enter your username or email and password.');
            return;
        }

        try {
            setLoading(true);

            const response = await fetch(
                'http://localhost:5000/api/auth/login',
                {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json'
                    },
                    credentials: 'include',
                    body: JSON.stringify({
                        usernameOrEmail: username.trim(),
                        password
                    })
                }
            );

            const data = await response.json();

            if (!response.ok) {
                setError(data.message || 'Unable to sign in.');
                return;
            }

            const userRole = data.user.role;

            setRole(userRole);

            // Send each authenticated role to its correct workspace.
            if (userRole === 'Administrator') {
                setScreen('admin-overview');
            } else if (userRole === 'Creator') {
                setScreen('creator-overview');
            } else {
                setScreen('player-dashboard');
            }
        } catch (error) {
            console.error('Login error:', error);
            setError('Unable to connect to the server.');
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className={styles.authLayout}>
            {/* Left Column: Editorial Branding Aside */}
            <div className={styles.authAside}>
                <Tag tone="accent">WELCOME BACK</Tag>

                <h1 className={styles.asideTitle}>
                    Your next puzzle is waiting.
                </h1>

                <p className={styles.asideDesc}>
                    Sign in to continue saved puzzles, protect your streak,
                    and see how you rank.
                </p>

                <div className={styles.asideSketch}>
                    BRAIN<br />BITES
                    <span>+ + +</span>
                </div>
            </div>

            {/* Right Column: Authentication Form Card */}
            <form className={styles.authCard} onSubmit={handleSubmit}>
                <span className={styles.eyebrow}>PLAYER LOGIN</span>

                <h2>Sign in to BrainBites</h2>

                {/* Sign In / Register Tabs */}
                <div className={styles.authTabs}>
                    <button
                        type="button"
                        className={styles.activeTab}
                        aria-current="page"
                    >
                        Sign in
                    </button>

                    <button
                        type="button"
                        onClick={() => setScreen('register')}
                    >
                        Register
                    </button>
                </div>

                <p className={styles.formHint}>
                    Enter your BrainBites username or email and password.
                </p>

                {/* Login Error */}
                {error && (
                    <div className={styles.alertError}>
                        <b>We couldn't sign you in.</b>
                        <span>{error}</span>
                    </div>
                )}

                {/* Username or Email */}
                <Field
                    label="Username or email"
                    placeholder="e.g. alex.p"
                    value={username}
                    onChange={(e) => {
                        setUsername(e.target.value);
                        setError('');
                    }}
                />

                {/* Password */}
                <Field
                    label="Password"
                    type="password"
                    placeholder="Enter your password"
                    value={password}
                    onChange={(e) => {
                        setPassword(e.target.value);
                        setError('');
                    }}
                />

                {/* Form Utilities */}
                <div className={styles.formBetween}>
                    <label className={styles.rememberMe}>
                        <input type="checkbox" defaultChecked /> Remember me
                    </label>

                    <button
                        type="button"
                        className={styles.textLink}
                    >
                        Forgot password?
                    </button>
                </div>

                {/* Login Button */}
                <Button type="submit" disabled={loading}>
                    {loading ? 'Signing in...' : 'Log in'}
                </Button>

                {/* Link to Registration */}
                <p className={styles.authSwitch}>
                    New here?{' '}
                    <button
                        type="button"
                        onClick={() => setScreen('register')}
                    >
                        Create an account →
                    </button>
                </p>
            </form>
        </div>
    );
}