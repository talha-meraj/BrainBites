import dotenv from 'dotenv';
import createApp from './app.js';
import connectDB from './config/db.js';
import readConfig from './config/env.js';
import Session from './models/Session.js';
import User from './models/User.js';

dotenv.config();

const startServer = async () => {
    const config = readConfig();
    await connectDB(config.mongoUri);
    await Promise.all([User.init(), Session.init()]);

    createApp(config).listen(config.port, () => {
        console.log(`BrainBites API running on port ${config.port}`);
    });
};

startServer().catch((error) => {
    console.error('BrainBites API startup failed:', error.message);
    process.exit(1);
});
