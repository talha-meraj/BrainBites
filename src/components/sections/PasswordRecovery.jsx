import { useState } from 'react';
import { requestJson } from '../../api';
import Field from '../common/Field';
import Button from '../common/Button';
import styles from './Login.module.css';

export default function PasswordRecovery({ token, onReset, onBack }) {
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [confirm, setConfirm] = useState('');
    const [status, setStatus] = useState('');
    const [error, setError] = useState('');
    const [busy, setBusy] = useState(false);

    const submit = async (event) => {
        event.preventDefault();
        setError('');
        setStatus('');
        if (token && (password.length < 8 || password !== confirm)) {
            setError('Enter at least 8 characters and confirm the same password.');
            return;
        }
        setBusy(true);
        try {
            const response = await requestJson(token ? '/auth/password-reset' : '/auth/password-reset/request', {
                method: 'POST',
                body: token ? { token, password } : { email }
            });
            if (token) onReset(response.message);
            else setStatus(response.message);
        } catch (requestError) {
            setError(requestError.message);
        } finally {
            setBusy(false);
        }
    };

    return (
        <div className={styles.authLayout}>
            <form className={styles.authCard} onSubmit={submit}>
                <h1>{token ? 'Choose a new password' : 'Reset your password'}</h1>
                {token ? <>
                    <Field label="New password" type="password" value={password} onChange={(event) => setPassword(event.target.value)} />
                    <Field label="Confirm new password" type="password" value={confirm} onChange={(event) => setConfirm(event.target.value)} />
                </> : <Field label="Email address" type="email" value={email} onChange={(event) => setEmail(event.target.value)} />}
                {error && <p role="alert">{error}</p>}
                {status && <p role="status">{status}</p>}
                <Button type="submit" disabled={busy}>{token ? 'Update password' : 'Send reset link'}</Button>
                <Button variant="secondary" onClick={onBack}>Back to sign in</Button>
            </form>
        </div>
    );
}
