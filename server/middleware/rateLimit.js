export default function rateLimit(max, windowMs, identify = (req) => req.ip) {
    const attempts = new Map();
    let clearAfter = 0;
    return (req, res, next) => {
        const now = Date.now();
        if (now >= clearAfter) {
            for (const [key, bucket] of attempts) if (bucket.until <= now) attempts.delete(key);
            clearAfter = now + windowMs;
        }
        const key = identify(req);
        let bucket = attempts.get(key);
        if (!bucket || bucket.until <= now) {
            if (!bucket && attempts.size >= 10000) {
                return res.set('Retry-After', '60').status(429).json({ message: 'Too many requests. Try again shortly.' });
            }
            bucket = { count: 0, until: now + windowMs };
            attempts.set(key, bucket);
        }
        if (bucket.count >= max) {
            res.set('Retry-After', String(Math.ceil((bucket.until - now) / 1000)));
            return res.status(429).json({ message: 'Too many requests. Try again shortly.' });
        }
        bucket.count++;
        return next();
    };
}
