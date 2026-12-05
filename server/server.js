import dotenv from 'dotenv';
import createApp from './app.js';
import connectDB from './config/db.js';
import readConfig from './config/env.js';
import Session from './models/Session.js';
import User from './models/User.js';
import { Feedback } from './models/Feedback.js';
import { Puzzle } from './models/Puzzle.js';
import Score from './models/Score.js';
import migrateWorkspaceRecords from './config/workspaceMigration.js';
import { startReminders } from './services/mail.js';

dotenv.config();

const startServer = async () => {
    const config = readConfig();
    await connectDB(config.mongoUri);
    await Promise.all([User.init(), Session.init(), Puzzle.init(), Feedback.init(), Score.init()]);
    await migrateWorkspaceRecords();

    const app = createApp(config);
    app.listen(config.port, () => {
        console.log(`BrainBites API running on port ${config.port}`);
        if (app.locals.mailer) startReminders(app.locals.mailer, config.mail.reminderHour);
    });
};

startServer().catch((error) => {
    console.error('BrainBites API startup failed:', error.message);
    process.exit(1);
});
