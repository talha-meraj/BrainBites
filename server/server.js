import dotenv from 'dotenv';
import app from './app.js';
import connectDB from './config/db.js';
import User from './models/User.js';

dotenv.config();

const PORT = process.env.PORT || 5000;

const startServer = async () => {
    await connectDB();
    await User.init();

    app.listen(PORT, () => {
        console.log(`BrainBites API running on port ${PORT}`);
    });
};

startServer().catch((error) => {
    console.error('BrainBites API startup failed:', error.message);
    process.exit(1);
});
