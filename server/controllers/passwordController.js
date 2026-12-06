import { createHash, randomBytes } from 'node:crypto';
import bcrypt from 'bcryptjs';
import User from '../models/User.js';

const hashToken = token => createHash('sha256').update(token).digest('hex');
const resetMessage = 'If an active account uses that address, a reset link will be emailed.';
const invalidLink = 'This reset link is invalid or has expired.';

export async function requestPasswordReset(req, res) {
    const { email } = req.body ?? {};
    if (typeof email !== 'string' || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim()) || email.length > 254) {
        return res.status(400).json({ success: false, message: 'Enter a valid email address.' });
    }
    const mailer = req.app.locals.mailer;
    if (!mailer) {
        return res.status(503).json({ success: false, message: 'Password reset email is unavailable.' });
    }

    try {
        const token = randomBytes(32).toString('hex');
        const hash = hashToken(token);
        const now = new Date();
        const user = await User.findOneAndUpdate(
            {
                email: email.trim().toLowerCase(),
                active: true,
                $or: [
                    { passwordResetRequestedAt: { $exists: false } },
                    { passwordResetRequestedAt: { $lte: new Date(now.getTime() - 60_000) } }
                ]
            },
            { $set: { passwordResetHash: hash, passwordResetExpiresAt: new Date(now.getTime() + 30 * 60_000), passwordResetRequestedAt: now } }
        ).select('email');

        if (user) {
            const delivery = mailer.sendPasswordReset(user.email, token).catch(error => {
                console.error('Password reset delivery failed:', error.code ?? 'SMTP error');
            });
            req.app.locals.defer?.(delivery);
        }
        return res.status(202).json({ success: true, message: resetMessage });
    } catch (error) {
        console.error('Password reset request failed:', error.message);
        return res.status(503).json({ success: false, message: 'Unable to request a password reset.' });
    }
}

export async function resetPassword(req, res) {
    const { token, password } = req.body ?? {};
    if (typeof token !== 'string' || !/^[a-f0-9]{64}$/.test(token)) {
        return res.status(400).json({ success: false, message: invalidLink });
    }
    if (typeof password !== 'string' || password.length < 8 || bcrypt.truncates(password)) {
        return res.status(400).json({ success: false, message: 'Use at least 8 characters and at most 72 bytes for your password.' });
    }

    try {
        const filter = { passwordResetHash: hashToken(token), active: true };
        if (await User.exists({ ...filter, passwordResetExpiresAt: { $gt: new Date() } })) {
            const passwordHash = await bcrypt.hash(password, 12);
            const result = await User.updateOne(
                { ...filter, passwordResetExpiresAt: { $gt: new Date() } },
                {
                    $set: { passwordHash },
                    $inc: { sessionVersion: 1 },
                    $unset: { passwordResetHash: '', passwordResetExpiresAt: '', passwordResetRequestedAt: '' }
                }
            );
            if (result.modifiedCount === 1) return res.json({ success: true, message: 'Password updated. Sign in with your new password.' });
        }
        return res.status(400).json({ success: false, message: invalidLink });
    } catch (error) {
        console.error('Password reset failed:', error.message);
        return res.status(503).json({ success: false, message: 'Unable to reset the password.' });
    }
}
