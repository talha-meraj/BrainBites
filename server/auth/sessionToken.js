import jwt from 'jsonwebtoken';
import mongoose from 'mongoose';

export const sessionCookieName = 'token';

export function readSessionToken(token, secret) {
    if (!token) return null;

    try {
        const claims = jwt.verify(token, secret, { algorithms: ['HS256'] });
        if (
            mongoose.isObjectIdOrHexString(claims.jti) &&
            mongoose.isObjectIdOrHexString(claims.userId) &&
            Number.isSafeInteger(claims.exp)
        ) {
            return claims;
        }
    } catch (error) {
        if (!(error instanceof jwt.JsonWebTokenError)) throw error;
    }

    return null;
}
