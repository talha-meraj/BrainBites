import express from 'express';
import mongoose from 'mongoose';
import cors from 'cors';
import dotenv from 'dotenv';
import scoresRouter from './routes/scores.js';
import leaderboardRouter from './routes/leaderboard.js';
import dashboardRouter from './routes/dashboard.js';
import auditRouter from './routes/audit.js';
import puzzlesRouter from './routes/puzzles.js';
import heatwordRouter from './routes/heatword.js';
import feedbackRouter from './routes/feedback.js';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 5000;

app.use(cors());
app.use(express.json());
app.use('/api/scores', scoresRouter);
app.use('/api/leaderboard', leaderboardRouter);
app.use('/api/dashboard', dashboardRouter);
app.use('/api/admin/audit', auditRouter);
app.use('/api/puzzles', puzzlesRouter);
app.use('/api/heatword', heatwordRouter);
app.use('/api/feedback', feedbackRouter);

app.get('/api/health', (req, res) => {
    res.json({
        ok: true,
        dbState: mongoose.connection.readyState === 1 ? 'connected' : 'disconnected',
    });
});

mongoose
    .connect(process.env.MONGO_URI)
    .then(() => {
        console.log('Connected to MongoDB Atlas');
        app.listen(PORT, () => console.log(`Server running on http://localhost:${PORT}`));
    })
    .catch((err) => {
        console.error('MongoDB connection error:', err.message);
        process.exit(1);
    });