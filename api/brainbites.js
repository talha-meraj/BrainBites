import { waitUntil } from '@vercel/functions';
import createApp from '../server/app.js';
import connectDB from '../server/config/db.js';
import readConfig from '../server/config/env.js';

let appPromise;

async function initialize() {
    const config = readConfig(process.env, { vercel: true });
    await connectDB(config.mongoUri, { maxPoolSize: 10, serverSelectionTimeoutMS: 5000 });
    const app = createApp(config);
    app.locals.defer = waitUntil;
    return app;
}

export default async function handler(req, res) {
    // Vercel can deliver the rewritten handler URL or the original API URL.
    const url = new URL(req.url, 'http://localhost');
    const route = url.searchParams.get('__brainbitesRoute');
    url.searchParams.delete('__brainbitesRoute');
    if (url.pathname === '/api/brainbites' && route) {
        url.pathname = `/api/${route.split('/').map(encodeURIComponent).join('/')}`;
    }
    req.url = `${url.pathname}${url.search}`;

    let app;
    try {
        appPromise ??= initialize().catch((error) => {
            appPromise = undefined;
            throw error;
        });
        app = await appPromise;
    } catch (error) {
        console.error('BrainBites API initialization failed:', error.name);
        res.statusCode = 503;
        res.setHeader('Content-Type', 'application/json; charset=utf-8');
        res.setHeader('Cache-Control', 'no-store');
        res.end(JSON.stringify({ error: 'The API is temporarily unavailable.' }));
        return;
    }
    app(req, res);
}
