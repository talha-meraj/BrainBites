import express from 'express';
import cors from 'cors';
import authRoutes from './routes/authRoutes.js';
import userRoutes from './routes/userRoutes.js';
import cookieParser from 'cookie-parser';

const app = express();

// Middleware
app.use(cors({
    origin: 'http://localhost:5173',
    credentials: true
}));
app.use(express.json());
app.use((error, req, res, next) => {
    if (error.type === 'entity.parse.failed') {
        return res.status(400).json({
            success: false,
            message: 'Request body must be a valid JSON object or array.'
        });
    }

    return next(error);
});
app.use(cookieParser());

// Authentication routes
app.use('/api/auth', authRoutes);

// User management routes
app.use('/api/users', userRoutes);

// Simple health-check endpoint
app.get('/api/health', (req, res) => {
    res.status(200).json({
        success: true,
        message: 'BrainBites API is running'
    });
});


export default app;
