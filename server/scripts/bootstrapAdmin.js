import dotenv from 'dotenv';
import mongoose from 'mongoose';
import connectDB from '../config/db.js';
import { readMongoUri } from '../config/env.js';
import User from '../models/User.js';

dotenv.config({ quiet: true });

const provisionedMessage = 'An administrator already exists or bootstrap has already run.';
const provisionedFilter = {
    $or: [{ role: 'Administrator' }, { bootstrapAdministrator: true }]
};

async function bootstrapAdministrator() {
    const [emailArgument, ...otherArguments] = process.argv.slice(2);
    const email = emailArgument?.trim().toLowerCase();
    if (!email || otherArguments.length) {
        throw new Error('Usage: npm run admin:bootstrap -- <registered-email>');
    }

    await connectDB(readMongoUri());
    await User.init();

    if (await User.exists(provisionedFilter)) {
        console.log(provisionedMessage);
        return;
    }

    const account = await User.findOneAndUpdate(
        {
            email,
            role: { $ne: 'Administrator' },
            $or: [{ active: true }, { active: { $exists: false } }]
        },
        { $set: { role: 'Administrator', bootstrapAdministrator: true } },
        { returnDocument: 'after', projection: { _id: 1 } }
    );

    if (account) {
        console.log('First administrator provisioned.');
    } else if (await User.exists(provisionedFilter)) {
        console.log(provisionedMessage);
    } else {
        throw new Error('Register an active account with that email before running bootstrap.');
    }
}

try {
    await bootstrapAdministrator();
} catch (error) {
    if (error.code === 11000 && error.keyPattern?.bootstrapAdministrator === 1) {
        console.log(provisionedMessage);
    } else {
        console.error('Administrator bootstrap failed:', error.message);
        process.exitCode = 1;
    }
} finally {
    await mongoose.disconnect();
}
