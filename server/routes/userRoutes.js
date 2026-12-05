import express from 'express';
import {
    getUsers,
    updateUserStatus,
    updateUserRole
} from '../controllers/userController.js';
import { authenticate, requireRole } from '../middleware/authMiddleware.js';

const router = express.Router();

// GET /api/users
// Administrator only
router.get(
    '/',
    authenticate,
    requireRole('Administrator'),
    getUsers
);

// PATCH /api/users/:id/status
// Administrator only
router.patch(
    '/:id/status',
    authenticate,
    requireRole('Administrator'),
    updateUserStatus
);

// PATCH /api/users/:id/role
// Administrator only
router.patch(
    '/:id/role',
    authenticate,
    requireRole('Administrator'),
    updateUserRole
);

export default router;