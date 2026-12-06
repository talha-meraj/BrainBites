import express from 'express';
import { register, login, logout, getMe, updatePreferences } from '../controllers/authController.js';
import { requestPasswordReset, resetPassword } from '../controllers/passwordController.js';
import { authenticate, requireRole } from '../middleware/authMiddleware.js';
import rateLimit from '../middleware/rateLimit.js';

const router = express.Router();
const tenMinutes = 10 * 60_000;
const loginAccountLimit = rateLimit(10, tenMinutes, (req) => {
    const login = req.body?.usernameOrEmail;
    return `${req.ip}\n${typeof login === 'string' ? login.slice(0, 254).trim().toLowerCase() : ''}`;
});

router.use((req, res, next) => {
    res.set('Cache-Control', 'no-store');
    next();
});

// POST /api/auth/register
router.post('/register', rateLimit(10, tenMinutes), register);

// POST /api/auth/login
router.post('/login', rateLimit(40, tenMinutes), loginAccountLimit, login);

// POST /api/auth/logout
router.post('/logout', logout);

// GET /api/auth/me
router.get('/me', authenticate, getMe);
router.post('/password-reset/request', rateLimit(10, tenMinutes), requestPasswordReset);
router.post('/password-reset', rateLimit(15, tenMinutes), resetPassword);
router.patch('/preferences', authenticate, requireRole('Player'), updatePreferences);

export default router;
