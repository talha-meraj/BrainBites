import express from 'express';
import { register, login, logout, getMe, updatePreferences } from '../controllers/authController.js';
import { requestPasswordReset, resetPassword } from '../controllers/passwordController.js';
import { authenticate, requireRole } from '../middleware/authMiddleware.js';

const router = express.Router();

router.use((req, res, next) => {
    res.set('Cache-Control', 'no-store');
    next();
});

// POST /api/auth/register
router.post('/register', register);

// POST /api/auth/login
router.post('/login', login);

// POST /api/auth/logout
router.post('/logout', logout);

// GET /api/auth/me
router.get('/me', authenticate, getMe);
router.post('/password-reset/request', requestPasswordReset);
router.post('/password-reset', resetPassword);
router.patch('/preferences', authenticate, requireRole('Player'), updatePreferences);

export default router;
