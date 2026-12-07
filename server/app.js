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
import dailyCompletions from './routes/dailyCompletions.js';
import feedbackRoutes from './routes/feedback.js';
import { createMailer } from './services/mail.js';
import cookieParser from 'cookie-parser';
import mongoose from 'mongoose';

export default function createApp(config) {
    const app = express();
    app.disable('x-powered-by');
    if (config.hostedOnVercel) app.set('trust proxy', 1);
    else if (config.behindProxy) app.set('trust proxy', 'loopback');
    app.locals.config = config;
    app.locals.mailer = createMailer(config.mail);

    app.use((req, res, next) => {
        res.set({
            'X-Content-Type-Options': 'nosniff',
            'X-Frame-Options': 'DENY',
            'Referrer-Policy': 'no-referrer',
            'Permissions-Policy': 'camera=(), microphone=(), geolocation=()'
        });
        if (config.production) {
            if (!req.secure) return res.status(400).json({ error: 'HTTPS is required.' });
            res.set('Strict-Transport-Security', 'max-age=31536000');
            res.set('Content-Security-Policy', "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src 'self' https://fonts.gstatic.com; img-src 'self' data:; base-uri 'none'; object-src 'none'; frame-ancestors 'none'; form-action 'self'");
        }
        return next();
    });
    app.use(cors({ origin: config.corsOrigins, credentials: true }));
    app.use('/api', (req, res, next) => {
        const origin = req.get('Origin');
        const requestOrigin = `${req.protocol}://${req.get('Host')}`;
        const sameOrigin = config.publicOrigin ?? requestOrigin;
        // Browsers send Origin on writes. Same-origin proxies may preserve the public Host.
        if (
            origin && !['GET', 'HEAD', 'OPTIONS'].includes(req.method) &&
            !config.corsOrigins.includes(origin) && origin !== sameOrigin &&
            !(config.hostedOnVercel && origin === requestOrigin)
        ) {
            return res.status(403).json({ success: false, message: 'Origin is not allowed.' });
        }
        return next();
    });
    app.use(express.json({ limit: '100kb' }));
    app.use((error, req, res, next) => {
        if (error.type === 'entity.parse.failed') {
            return res.status(400).json({
                success: false,
                message: 'Request body must be a valid JSON object or array.'
            });
        }
        if (error.type === 'entity.too.large') return res.status(413).json({ error: 'Request body is too large.' });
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
    app.use('/api/daily-completions', dailyCompletions);
    app.use('/api/feedback', feedbackRoutes);

    app.get('/api/health', (req, res) => {
        const ready = mongoose.connection.readyState === 1;
        res.status(ready ? 200 : 503).json({
            success: ready,
            message: ready ? 'BrainBites API is running' : 'Database is unavailable.'
        });
    });

    app.use('/api', (req, res) => res.status(404).json({ error: 'API endpoint not found.' }));
    app.use((error, req, res, next) => {
        if (res.headersSent) return next(error);
        console.error('API request failed:', error.name);
        return res.status(500).json({ error: 'Unable to complete the request.' });
    });

    return app;
}
