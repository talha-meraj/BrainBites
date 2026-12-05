import { useState } from 'react';
import Field from '../common/Field';
import Button from '../common/Button';
import styles from './Register.module.css';

/**
 * BrainBites Player Registration View
 * --------------------------------------------
 * Player registration view connected to the BrainBites backend.
 *
 * @param {Function} setScreen - Router dispatcher to navigate to other views
 * @param {Function} setRole - Role dispatcher to update current user role
 */
export default function Register({ setScreen, setRole }) {
    // Input field state
    const [errors, setErrors] = useState(false);
    const [username, setUsername] = useState('');
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [confirmPassword, setConfirmPassword] = useState('');
    const [serverError, setServerError] = useState('');

    // Registration submission handler
    const handleSubmit = async (e) => {
        e.preventDefault();

        setErrors(false);
        setServerError('');

        // Frontend validation
        if (
            username.trim().length < 3 ||
            !email.trim() ||
            password.length < 8 ||
            password !== confirmPassword
        ) {
            setErrors(true);
            return;
        }

        try {
            const response = await fetch(
                'http://localhost:5000/api/auth/register',
                {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json'
                    },
                    credentials: 'include',
                    body: JSON.stringify({
                        username: username.trim(),
                        email: email.trim(),
                        password
                    })
                }
            );

            const data = await response.json();

            if (!response.ok) {
                setServerError(data.message || 'Registration failed.');
                return;
            }

            // Registration creates a Player account.
            // The user signs in afterward to create an authenticated session.
            setRole('Guest');
            setScreen('login');
        } catch (error) {
            console.error('Registration error:', error);
            setServerError('Unable to connect to the server.');
        }
    };

    return (
        <div className={styles.centerPage}>
            {/* Centered Registration Card Container */}
            <form className={styles.registerCard} onSubmit={handleSubmit}>
                <span className={styles.eyebrow}>
                    CREATE YOUR PLAYER PROFILE
                </span>

                <h1>Join BrainBites</h1>

                {/* Tab Switcher: Sign in vs Register */}
                <div className={styles.authTabs}>
                    <button
                        type="button"
                        onClick={() => setScreen('login')}
                    >
                        Sign in
                    </button>

                    <button
                        type="button"
                        className={styles.activeTab}
                        aria-current="page"
                    >
                        Register
                    </button>
                </div>

                <p className={styles.formHint}>
                    Save progress, build a streak, and climb the leaderboard.
                </p>

                {/* Frontend Validation Alert */}
                {errors && (
                    <div className={styles.alertError}>
                        <b>Please review your information.</b>
                        <span>
                            Fix the fields below before registering.
                        </span>
                    </div>
                )}

                {/* Backend/API Error Alert */}
                {serverError && (
                    <div className={styles.alertError}>
                        <b>Registration failed.</b>
                        <span>{serverError}</span>
                    </div>
                )}

                {/* Username & Email */}
                <div className={styles.twoCol}>
                    <Field
                        label="Username"
                        placeholder="Choose a public username"
                        value={username}
                        onChange={(e) => {
                            setUsername(e.target.value);
                            setErrors(false);
                            setServerError('');
                        }}
                        error={
                            errors && username.trim().length < 3
                                ? 'Username must be at least 3 characters.'
                                : undefined
                        }
                    />

                    <Field
                        label="Email address"
                        type="email"
                        placeholder="you@university.edu"
                        value={email}
                        onChange={(e) => {
                            setEmail(e.target.value);
                            setErrors(false);
                            setServerError('');
                        }}
                        error={
                            errors && !email.trim()
                                ? 'Enter a valid email address.'
                                : undefined
                        }
                    />
                </div>

                {/* Password & Confirm Password */}
                <div className={styles.twoCol}>
                    <Field
                        label="Password"
                        type="password"
                        placeholder="At least 8 characters"
                        value={password}
                        onChange={(e) => {
                            setPassword(e.target.value);
                            setErrors(false);
                            setServerError('');
                        }}
                        error={
                            errors && password.length < 8
                                ? 'Password must be at least 8 characters.'
                                : undefined
                        }
                    />

                    <Field
                        label="Confirm password"
                        type="password"
                        placeholder="Repeat your password"
                        value={confirmPassword}
                        onChange={(e) => {
                            setConfirmPassword(e.target.value);
                            setErrors(false);
                            setServerError('');
                        }}
                        error={
                            errors && password !== confirmPassword
                                ? 'Passwords do not match.'
                                : undefined
                        }
                    />
                </div>

                {/* Puzzle Reminder Checkbox */}
                <div className={styles.checkRow}>
                    <label className={styles.checkboxLabel}>
                        <input type="checkbox" defaultChecked />
                        {' '}Send me daily puzzle reminders
                    </label>
                </div>

                {/* Action Buttons */}
                <div className={styles.buttonRow}>
                    <Button type="submit">
                        Complete registration
                    </Button>

                    <Button
                        variant="secondary"
                        onClick={() => setScreen('login')}
                    >
                        Already have an account
                    </Button>
                </div>
            </form>
        </div>
    );
}