import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { readSessionToken, sessionCookieName } from '../auth/sessionToken.js';
import Session from '../models/Session.js';
import User from '../models/User.js';

const duplicateAccountMessage = 'Username or email is already registered.';
const dummyPasswordHash = bcrypt.hashSync('No account for this login', 12);

function sessionDetails(user, expiresAt) {
    return {
        user: {
            id: user._id,
            username: user.username,
            email: user.email,
            role: user.role,
            active: user.active,
            avatarInitial: user.avatarInitial,
            puzzleReminders: user.puzzleReminders === true
        },
        expiresAt
    };
}

export const register = async (req, res) => {
    try {
        const { username, email, password, puzzleReminders = false } = req.body ?? {};
        if (typeof puzzleReminders !== 'boolean') {
            return res.status(400).json({ success: false, message: 'Puzzle reminders must be true or false.' });
        }

        // Required fields
        if (![username, email, password].every((value) => typeof value === 'string' && value.length > 0)) {
            return res.status(400).json({
                success: false,
                message: 'Username, email, and password are required.'
            });
        }

        const cleanUsername = username.trim();
        const cleanEmail = email.trim().toLowerCase();

        // Username validation
        if (cleanUsername.length < 3 || cleanUsername.length > 80) {
            return res.status(400).json({
                success: false,
                message: 'Username must be between 3 and 80 characters.'
            });
        }

        // Email validation
        const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

        if (cleanEmail.length > 254 || !emailPattern.test(cleanEmail)) {
            return res.status(400).json({
                success: false,
                message: 'Enter a valid email address.'
            });
        }

        // Password validation
        if (password.length < 8 || bcrypt.truncates(password)) {
            return res.status(400).json({
                success: false,
                message: 'Use at least 8 characters and at most 72 bytes for your password.'
            });
        }

        // Check for an existing username or email
        const existingUser = await User.findOne({
            $or: [
                { username: cleanUsername },
                { email: cleanEmail }
            ]
        });

        if (existingUser) {
            return res.status(409).json({
                success: false,
                message: duplicateAccountMessage
            });
        }

        // Never store the raw password
        const passwordHash = await bcrypt.hash(password, 12);

        const user = await User.create({
            username: cleanUsername,
            email: cleanEmail,
            passwordHash,
            role: 'Player',
            active: true,
            puzzleReminders,
            avatarInitial: cleanUsername.charAt(0).toUpperCase()
        });

        return res.status(201).json({
            success: true,
            message: 'Account created successfully.',
            user: {
                id: user._id,
                username: user.username,
                email: user.email,
                role: user.role,
                active: user.active,
                avatarInitial: user.avatarInitial,
                createdAt: user.createdAt
            }
        });
    } catch (error) {
        // The unique indexes catch simultaneous registrations that both pass the lookup.
        if (error.code === 11000) {
            return res.status(409).json({
                success: false,
                message: duplicateAccountMessage
            });
        }

        console.error('Registration error:', error);

        return res.status(500).json({
            success: false,
            message: 'Unable to create account.'
        });
    }
};

export const login = async (req, res) => {
    try {
        const { usernameOrEmail, password, rememberMe = true } = req.body ?? {};
        if (typeof rememberMe !== 'boolean') {
            return res.status(400).json({ success: false, message: 'Remember me must be true or false.' });
        }

        if (
            typeof usernameOrEmail !== 'string' || !usernameOrEmail.trim() ||
            typeof password !== 'string' || !password
        ) {
            return res.status(400).json({
                success: false,
                message: 'Username/email and password are required.'
            });
        }

        const loginValue = usernameOrEmail.trim();

        const user = await User.findOne({
            $or: [
                { username: loginValue },
                { email: loginValue.toLowerCase() }
            ]
        }).select('+passwordHash +sessionVersion');

        const passwordMatches = await bcrypt.compare(password, user?.passwordHash ?? dummyPasswordHash);
        if (!user || !passwordMatches) {
            return res.status(401).json({
                success: false,
                message: 'Invalid username/email or password.'
            });
        }

        if (!user.active) {
            return res.status(403).json({
                success: false,
                message: 'This account is suspended.'
            });
        }

        const config = req.app.locals.config;
        const iat = Math.floor(Date.now() / 1000);
        const exp = iat + config.sessionLifetime;
        const expiresAt = new Date(exp * 1000);
        const session = new Session({
            userId: user._id,
            version: user.sessionVersion ?? 0,
            expiresAt
        });
        const token = jwt.sign({ userId: user.id, iat, exp }, config.jwtSecret, { jwtid: session.id });
        await session.save();

        res.cookie(sessionCookieName, token, rememberMe ? { ...config.sessionCookie, expires: expiresAt } : config.sessionCookie);

        return res.status(200).json({
            success: true,
            message: 'Login successful.',
            ...sessionDetails(user, expiresAt)
        });
    } catch (error) {
        console.error('Login error:', error);

        return res.status(500).json({
            success: false,
            message: 'Unable to log in.'
        });
    }
};

export const logout = async (req, res) => {
    const config = req.app.locals.config;
    try {
        const claims = readSessionToken(req.cookies[sessionCookieName], config.jwtSecret);
        if (claims) {
            await Session.deleteOne({ _id: claims.jti, userId: claims.userId });
        }
    } catch (error) {
        console.error('Logout error:', error);
        return res.status(503).json({
            success: false,
            message: 'Unable to log out. Please try again.'
        });
    }

    res.clearCookie(sessionCookieName, config.sessionCookie);
    return res.status(200).json({
        success: true,
        message: 'Logout successful.'
    });
};

export const getMe = (req, res) => {
    return res.status(200).json({
        success: true,
        ...sessionDetails(req.user, req.sessionExpiresAt)
    });
};

export async function updatePreferences(req, res) {
    const { puzzleReminders } = req.body ?? {};
    if (typeof puzzleReminders !== 'boolean') {
        return res.status(400).json({ success: false, message: 'Puzzle reminders must be true or false.' });
    }
    try {
        const result = await User.updateOne({ _id: req.user.id, active: true, role: 'Player' }, { $set: { puzzleReminders } });
        if (!result.matchedCount) return res.status(403).json({ success: false, message: 'A player account is required.' });
        return res.json({ success: true, puzzleReminders });
    } catch (error) {
        console.error('Reminder preference update failed:', error.message);
        return res.status(503).json({ success: false, message: 'Unable to save reminder preferences.' });
    }
}
