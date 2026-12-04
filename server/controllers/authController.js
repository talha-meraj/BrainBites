import bcrypt from 'bcryptjs';
import User from '../models/User.js';

export const register = async (req, res) => {
    try {
        const { username, email, password } = req.body;

        // Required fields
        if (!username || !email || !password) {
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
                message: 'Username or email is already registered.'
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
        console.error('Registration error:', error);

        return res.status(500).json({
            success: false,
            message: 'Unable to create account.'
        });
    }
};