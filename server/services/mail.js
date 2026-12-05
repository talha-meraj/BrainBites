import nodemailer from 'nodemailer';
import User from '../models/User.js';

export function createMailer(config) {
    if (!config) return null;
    const transporter = nodemailer.createTransport(config.transport, { from: config.from });
    return {
        sendPasswordReset(to, token) {
            const link = new URL(config.appUrl);
            link.hash = new URLSearchParams({ reset: token }).toString();
            return transporter.sendMail({
                to,
                subject: 'Reset your BrainBites password',
                text: `Use this link to reset your password within 30 minutes:\n${link}\n\nYou can ignore this message if you did not request a reset.`
            });
        },
        sendReminder(to) {
            return transporter.sendMail({
                to,
                subject: 'Your BrainBites puzzle reminder',
                text: `Ready for a puzzle? Open BrainBites at ${config.appUrl}\n\nTo stop these emails, turn off reminders in My progress.`
            });
        }
    };
}

export function startReminders(mailer, hour) {
    let running = false;

    const sendDailyReminders = async () => {
        const now = new Date();
        if (running || now.getUTCHours() < hour) return;

        running = true;
        const day = now.toISOString().slice(0, 10);
        const eligible = {
            active: true,
            role: 'Player',
            puzzleReminders: true,
            $or: [{ lastReminderDay: { $exists: false } }, { lastReminderDay: { $lt: day } }]
        };
        try {
            for await (const player of User.find(eligible).select('email').lean()) {
                const claimed = await User.findOneAndUpdate(
                    { _id: player._id, ...eligible },
                    { $set: { lastReminderDay: day } }
                );
                if (!claimed) continue;
                try {
                    await mailer.sendReminder(claimed.email);
                } catch (error) {
                    console.error('Puzzle reminder delivery failed:', error.code ?? 'SMTP error');
                    await User.updateOne({ _id: player._id, lastReminderDay: day }, { $unset: { lastReminderDay: '' } });
                }
            }
        } catch (error) {
            console.error('Puzzle reminder run failed:', error.message);
        } finally {
            running = false;
        }
    };

    void sendDailyReminders();
    return setInterval(sendDailyReminders, 5 * 60_000).unref();
}
