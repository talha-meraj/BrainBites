import bcrypt from 'bcryptjs';
import User from '../models/User.js';
import jwt from 'jsonwebtoken';

const duplicateAccountMessage = 'Username or email is already registered.';

export const register = async (req, res) => {
    try {
        const { username, email, password } = req.body ?? {};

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
        if (cleanUsername.length < 3) {
            return res.status(400).json({
                success: false,
                message: 'Username must be at least 3 characters.'
            });
        }

        // Email validation
        const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

        if (!emailPattern.test(cleanEmail)) {
            return res.status(400).json({
                success: false,
                message: 'Enter a valid email address.'
            });
        }

        // Password validation
        if (password.length < 8) {
            return res.status(400).json({
                success: false,
                message: 'Password must be at least 8 characters.'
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
        const { usernameOrEmail, password } = req.body ?? {};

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
        });

        if (!user) {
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

        const passwordMatches = await bcrypt.compare(
            password,
            user.passwordHash
        );

        if (!passwordMatches) {
            return res.status(401).json({
                success: false,
                message: 'Invalid username/email or password.'
            });
        }

        const token = jwt.sign(
            { userId: user._id },
            process.env.JWT_SECRET,
            { expiresIn: process.env.JWT_EXPIRES_IN || '1d' }
        );

        res.cookie('token', token, {
            httpOnly: true,
            sameSite: 'lax',
            secure: process.env.NODE_ENV === 'production',
            maxAge: 24 * 60 * 60 * 1000
        });

        return res.status(200).json({
            success: true,
            message: 'Login successful.',
            user: {
                id: user._id,
                username: user.username,
                email: user.email,
                role: user.role,
                active: user.active,
                avatarInitial: user.avatarInitial
            }
        });
    } catch (error) {
        console.error('Login error:', error);

        return res.status(500).json({
            success: false,
            message: 'Unable to log in.'
        });
    }
};

export const logout = (req, res) => {
    res.clearCookie('token', {
        httpOnly: true,
        sameSite: 'lax',
        secure: process.env.NODE_ENV === 'production'
    });

    return res.status(200).json({
        success: true,
        message: 'Logout successful.'
    });
};

export const getMe = (req, res) => {
    return res.status(200).json({
        success: true,
        user: {
            id: req.user._id,
            username: req.user.username,
            email: req.user.email,
            role: req.user.role,
            active: req.user.active,
            avatarInitial: req.user.avatarInitial
        }
    });
};
