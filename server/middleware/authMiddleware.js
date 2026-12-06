import { readSessionToken, sessionCookieName } from '../auth/sessionToken.js';
import Session from '../models/Session.js';
import User from '../models/User.js';

const verifySession = async (req, res, next, optional = false) => {
    res.set('Cache-Control', 'no-store');
    try {
        const token = req.cookies[sessionCookieName];

        if (!token) {
            if (optional) return next();
            return res.status(401).json({
                success: false,
                message: 'Authentication required.'
            });
        }

        const claims = readSessionToken(token, req.app.locals.config.jwtSecret);
        const session = claims && await Session.findOne({
            _id: claims.jti,
            userId: claims.userId,
            expiresAt: { $gt: new Date() }
        }).select('version expiresAt');

        if (!session) {
            if (optional) return next();
            return res.status(401).json({
                success: false,
                message: 'Invalid or expired authentication.'
            });
        }

        const user = await User.findById(claims.userId).select('-passwordHash +sessionVersion');

        if (!user) {
            if (optional) return next();
            return res.status(401).json({
                success: false,
                message: 'User account not found.'
            });
        }

        if (!user.active) {
            if (optional) return next();
            return res.status(403).json({
                success: false,
                message: 'This account is suspended.'
            });
        }

        if (session.version !== (user.sessionVersion ?? 0)) {
            if (optional) return next();
            return res.status(401).json({
                success: false,
                message: 'Invalid or expired authentication.'
            });
        }

        req.user = user;
        req.sessionExpiresAt = session.expiresAt;
        next();
    } catch (error) {
        console.error('Authentication lookup error:', error);
        return res.status(503).json({
            success: false,
            message: 'Unable to verify the session. Please try again.'
        });
    }
};

export const authenticate = (req, res, next) => verifySession(req, res, next);
export const authenticateOptional = (req, res, next) => verifySession(req, res, next, true);

export const requireRole = (...allowedRoles) => {
    return (req, res, next) => {
        if (!req.user) {
            return res.status(401).json({
                success: false,
                message: 'Authentication required.'
            });
        }

        if (!allowedRoles.includes(req.user.role)) {
            return res.status(403).json({
                success: false,
                message: 'You do not have permission to perform this action.'
            });
        }

        next();
    };
};
