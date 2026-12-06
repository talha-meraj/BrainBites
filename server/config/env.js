import jwt from 'jsonwebtoken';
import { isIP } from 'node:net';

const localOrigins = [
    'http://localhost:5173',
    'http://localhost:4173',
    'http://127.0.0.1:5173',
    'http://127.0.0.1:4173'
];

function parseOrigin(value) {
    const invalidOrigin = 'CORS_ORIGINS must contain comma-separated HTTP(S) origins without paths.';
    let url;
    try {
        url = new URL(value);
    } catch {
        throw new Error(invalidOrigin);
    }
    if (
        !['http:', 'https:'].includes(url.protocol) ||
        url.pathname !== '/' || url.search || url.hash || url.username || url.password
    ) {
        throw new Error(invalidOrigin);
    }
    return url.origin;
}

function parseSessionLifetime(value, secret) {
    const expiresIn = /^\d+$/.test(value) ? Number(value) : value;
    try {
        const token = jwt.sign({ iat: 1 }, secret, { expiresIn });
        const seconds = jwt.decode(token).exp - 1;
        if (Number.isSafeInteger(seconds) && seconds > 0 && Number.isFinite(new Date(Date.now() + seconds * 1000).getTime())) {
            return seconds;
        }
    } catch {
        // Report invalid duration settings without exposing the signing configuration.
    }
    throw new Error('JWT_EXPIRES_IN must be a positive duration, such as 30m, 1d, or 3600 seconds.');
}

export function readMongoUri(env = process.env) {
    const mongoUri = env.MONGODB_URI?.trim() || env.MONGO_URI?.trim();
    if (!mongoUri || !/^mongodb(?:\+srv)?:\/\/.+/.test(mongoUri)) {
        throw new Error('MONGODB_URI must be a MongoDB connection URI.');
    }
    return mongoUri;
}

function readMailConfig(env, production) {
    const smtp = env.SMTP_URL?.trim();
    if (!smtp) return null;

    let smtpUrl, appUrl;
    try {
        smtpUrl = new URL(smtp);
        appUrl = new URL(env.APP_PUBLIC_URL);
    } catch {
        throw new Error('SMTP_URL and APP_PUBLIC_URL must be valid URLs when email is enabled.');
    }
    const from = env.SMTP_FROM?.trim();
    if (
        !['smtp:', 'smtps:'].includes(smtpUrl.protocol) || !smtpUrl.hostname ||
        !['http:', 'https:'].includes(appUrl.protocol) || (production && appUrl.protocol !== 'https:') ||
        appUrl.username || appUrl.password || appUrl.hash || appUrl.search ||
        !from || !/^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$/.test(from)
    ) {
        throw new Error('Email requires an SMTP URL, a public app URL (HTTPS in production), and a sender email address.');
    }
    const reminderHour = Number(env.REMINDER_HOUR_UTC ?? 9);
    if (!Number.isInteger(reminderHour) || reminderHour < 0 || reminderHour > 23) {
        throw new Error('REMINDER_HOUR_UTC must be an integer from 0 to 23.');
    }
    const secure = smtpUrl.protocol === 'smtps:';
    return {
        appUrl: appUrl.href,
        from,
        reminderHour,
        transport: {
            host: smtpUrl.hostname,
            port: Number(smtpUrl.port || (secure ? 465 : 587)),
            secure,
            requireTLS: production && !secure,
            auth: smtpUrl.username ? { user: decodeURIComponent(smtpUrl.username), pass: decodeURIComponent(smtpUrl.password) } : undefined,
            connectionTimeout: 10_000,
            socketTimeout: 30_000
        }
    };
}

export default function readConfig(env = process.env, { vercel = false } = {}) {
    const mongoUri = readMongoUri(env);
    const jwtSecret = env.JWT_SECRET;
    if (!jwtSecret?.trim()) {
        throw new Error('JWT_SECRET is required.');
    }

    const port = Number(env.PORT ?? 5000);
    if (!Number.isInteger(port) || port < 1 || port > 65535) {
        throw new Error('PORT must be an integer from 1 to 65535.');
    }

    const hostedOnVercel = vercel && env.VERCEL_ENV !== 'development';
    const production = hostedOnVercel || (!vercel && env.NODE_ENV === 'production');
    const host = env.HOST?.trim() || '127.0.0.1';
    if (!isIP(host) && host !== 'localhost') throw new Error('HOST must be an IP address or localhost.');
    const certFile = env.TLS_CERT_FILE?.trim();
    const keyFile = env.TLS_KEY_FILE?.trim();
    const behindProxy = env.HTTPS_BEHIND_PROXY === 'true';
    if (Boolean(certFile) !== Boolean(keyFile) || (certFile && behindProxy)) {
        throw new Error('Supply both TLS certificate and key files, or use HTTPS_BEHIND_PROXY=true.');
    }
    if (behindProxy && !['127.0.0.1', '::1', 'localhost'].includes(host)) {
        throw new Error('HTTPS_BEHIND_PROXY requires a loopback HOST.');
    }
    if (production && !hostedOnVercel && !certFile && !behindProxy) throw new Error('Production requires HTTPS.');
    if (production && Buffer.byteLength(jwtSecret.trim()) < 32) throw new Error('Production JWT_SECRET requires at least 32 bytes.');
    const vercelDomain = env.VERCEL_ENV === 'preview' ? env.VERCEL_URL : env.VERCEL_PROJECT_PRODUCTION_URL || env.VERCEL_URL;
    const publicUrl = env.APP_PUBLIC_URL?.trim() || (hostedOnVercel && vercelDomain ? `https://${vercelDomain}` : undefined);
    const publicOrigin = publicUrl ? new URL(publicUrl).origin : undefined;
    if (production && (!publicOrigin || !publicOrigin.startsWith('https://'))) {
        throw new Error('Set APP_PUBLIC_URL to the HTTPS URL of this deployment.');
    }
    const sameSite = env.SESSION_COOKIE_SAME_SITE?.trim().toLowerCase() ?? 'lax';
    const secure = Boolean(hostedOnVercel || certFile || behindProxy);
    if (!['lax', 'strict', 'none'].includes(sameSite) || (sameSite === 'none' && !secure)) {
        throw new Error('SESSION_COOKIE_SAME_SITE must be lax, strict, or none. The none setting requires production HTTPS.');
    }

    const configuredOrigins = env.CORS_ORIGINS?.split(',').map((origin) => origin.trim()).filter(Boolean);
    const corsOrigins = (configuredOrigins ?? (production ? [] : localOrigins)).map(parseOrigin);

    return {
        port,
        host,
        production,
        publicOrigin,
        behindProxy,
        hostedOnVercel,
        tls: certFile ? { certFile, keyFile } : null,
        mongoUri,
        jwtSecret,
        sessionLifetime: parseSessionLifetime(env.JWT_EXPIRES_IN?.trim() ?? '1d', jwtSecret),
        corsOrigins,
        mail: readMailConfig({ ...env, APP_PUBLIC_URL: publicUrl }, production),
        sessionCookie: { httpOnly: true, sameSite, secure, path: '/' }
    };
}
