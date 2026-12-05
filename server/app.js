import express from 'express';
import cors from 'cors';
import authRoutes from './routes/authRoutes.js';
import userRoutes from './routes/userRoutes.js';
import workspaceRoutes from './routes/workspaceRoutes.js';
import scoresRoutes from './routes/scores.js';
import leaderboardRoutes from './routes/leaderboard.js';
import dashboardRoutes from './routes/dashboard.js';
import auditRoutes from './routes/audit.js';
import puzzlesRoutes from './routes/puzzles.js';
import heatwordRoutes from './routes/heatword.js';
import feedbackRoutes from './routes/feedback.js';
import { createMailer } from './services/mail.js';
import cookieParser from 'cookie-parser';
import mongoose from 'mongoose';

export default function createApp(config) {
    const app = express();
    app.locals.config = config;
    app.locals.mailer = createMailer(config.mail);

    app.use(cors({ origin: config.corsOrigins, credentials: true }));
    app.use('/api', (req, res, next) => {
        const origin = req.get('Origin');
        const host = req.get('Host');
        // Browsers send Origin on writes. Same-origin proxies may preserve the public Host.
        if (
            origin && !['GET', 'HEAD', 'OPTIONS'].includes(req.method) &&
            !config.corsOrigins.includes(origin) && origin !== `http://${host}` && origin !== `https://${host}`
        ) {
            return res.status(403).json({ success: false, message: 'Origin is not allowed.' });
        }
        return next();
    });
    app.use(express.json());
    app.use((error, req, res, next) => {
        if (error.type === 'entity.parse.failed') {
            return res.status(400).json({
                success: false,
                message: 'Request body must be a valid JSON object or array.'
            });
        }
        return next(error);
    });
    app.use(cookieParser());

    app.use('/api/auth', authRoutes);
    app.use('/api/users', userRoutes);
    app.use('/api/workspace', workspaceRoutes);
    app.use('/api/scores', scoresRoutes);
    app.use('/api/leaderboard', leaderboardRoutes);
    app.use('/api/dashboard', dashboardRoutes);
    app.use('/api/admin/audit', auditRoutes);
    app.use('/api/puzzles', puzzlesRoutes);
    app.use('/api/heatword', heatwordRoutes);
    app.use('/api/feedback', feedbackRoutes);

    app.get('/api/health', (req, res) => {
        const ready = mongoose.connection.readyState === 1;
        res.status(ready ? 200 : 503).json({
            success: ready,
            message: ready ? 'BrainBites API is running' : 'Database is unavailable.'
        });
    });

    return app;
}
