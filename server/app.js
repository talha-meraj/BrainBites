import express from 'express';
import cors from 'cors';

const app = express();

// Middleware
app.use(cors());
app.use(express.json());

// Simple health-check endpoint
app.get('/api/health', (req, res) => {
    res.status(200).json({
        success: true,
        message: 'BrainBites API is running'
    });
});

export default app;