import express from 'express';
import cors from 'cors';
import authRoutes from './routes/authRoutes.js';
import cookieParser from 'cookie-parser';

const app = express();

// Middleware
app.use(cors());
app.use(express.json());
app.use(cookieParser());

// Authentication routes
app.use('/api/auth', authRoutes);

// Simple health-check endpoint
app.get('/api/health', (req, res) => {
    res.status(200).json({
        success: true,
        message: 'BrainBites API is running'
    });
});

export default app;