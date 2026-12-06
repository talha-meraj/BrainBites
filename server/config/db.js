import mongoose from 'mongoose';
import Session from '../models/Session.js';
import User from '../models/User.js';
import { Feedback } from '../models/Feedback.js';
import { Puzzle } from '../models/Puzzle.js';
import Score from '../models/Score.js';
import HeatwordAttempt from '../models/HeatwordAttempt.js';
import { DailyChallenge } from '../models/DailyChallenge.js';

const connectDB = async (uri, options) => {
    await mongoose.connect(uri, options);
    await Promise.all([User, Session, Puzzle, Feedback, Score, HeatwordAttempt, DailyChallenge].map((model) => model.init()));
    console.log('MongoDB connected successfully');
};

export default connectDB;
