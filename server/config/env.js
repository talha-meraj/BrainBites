import jwt from 'jsonwebtoken';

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
    const mongoUri = env.MONGODB_URI?.trim();
    if (!mongoUri || !/^mongodb(?:\+srv)?:\/\/.+/.test(mongoUri)) {
        throw new Error('MONGODB_URI must be a MongoDB connection URI.');
    }
    return mongoUri;
}

export default function readConfig(env = process.env) {
    const mongoUri = readMongoUri(env);
    const jwtSecret = env.JWT_SECRET;
    if (!jwtSecret?.trim()) {
        throw new Error('JWT_SECRET is required.');
    }

    const port = Number(env.PORT ?? 5000);
    if (!Number.isInteger(port) || port < 1 || port > 65535) {
        throw new Error('PORT must be an integer from 1 to 65535.');
    }

    const production = env.NODE_ENV === 'production';
    const sameSite = env.SESSION_COOKIE_SAME_SITE?.trim().toLowerCase() ?? 'lax';
    if (!['lax', 'strict', 'none'].includes(sameSite) || (sameSite === 'none' && !production)) {
        throw new Error('SESSION_COOKIE_SAME_SITE must be lax, strict, or none. The none setting requires production HTTPS.');
    }

    const configuredOrigins = env.CORS_ORIGINS?.split(',').map((origin) => origin.trim()).filter(Boolean);
    const corsOrigins = (configuredOrigins ?? (production ? [] : localOrigins)).map(parseOrigin);

    return {
        port,
        mongoUri,
        jwtSecret,
        sessionLifetime: parseSessionLifetime(env.JWT_EXPIRES_IN?.trim() ?? '1d', jwtSecret),
        corsOrigins,
        sessionCookie: { httpOnly: true, sameSite, secure: production, path: '/' }
    };
}
