import dotenv from 'dotenv';
import express from 'express';
import { readFileSync, existsSync } from 'node:fs';
import { createServer } from 'node:https';
import { fileURLToPath } from 'node:url';
import createApp from './app.js';
import connectDB from './config/db.js';
import readConfig from './config/env.js';
import migrateWorkspaceRecords from './config/workspaceMigration.js';
import { startReminders } from './services/mail.js';
import { screenPaths } from '../src/navigation.js';

dotenv.config();

const startServer = async () => {
    const config = readConfig();
    const dist = fileURLToPath(new URL('../dist/', import.meta.url));
    if (config.production && !existsSync(new URL('../dist/index.html', import.meta.url))) {
        throw new Error('Build the frontend with npm run build before starting in production.');
    }
    const tls = config.tls && {
        cert: readFileSync(config.tls.certFile),
        key: readFileSync(config.tls.keyFile),
        minVersion: 'TLSv1.2'
    };
    await connectDB(config.mongoUri);
    await migrateWorkspaceRecords();

    const app = createApp(config);
    if (config.production) {
        app.use('/assets', express.static(`${dist}assets`, { immutable: true, maxAge: '1y', index: false }));
        app.use(express.static(dist, { index: 'index.html' }));
        app.get([...Object.values(screenPaths), '/archive/:puzzleId'], (_req, res) => res.sendFile(`${dist}index.html`));
    }
    const server = tls ? createServer(tls, app) : app;
    const listener = server.listen(config.port, config.host);
    listener.on('error', (error) => {
        console.error('BrainBites could not start listening:', error.code ?? error.name);
        process.exit(1);
    });
    listener.on('listening', () => {
        console.log(`BrainBites listening on ${config.host}:${config.port} (${tls ? 'HTTPS' : 'HTTP'})`);
        if (app.locals.mailer) startReminders(app.locals.mailer, config.mail.reminderHour);
    });
};

startServer().catch((error) => {
    console.error('BrainBites API startup failed:', error.message);
    process.exit(1);
});
