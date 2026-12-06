import mongoose from 'mongoose';

const userSchema = new mongoose.Schema(
    {
        username: {
            type: String,
            required: true,
            unique: true,
            trim: true,
            minlength: 3
        },

        email: {
            type: String,
            required: true,
            unique: true,
            trim: true,
            lowercase: true
        },

        passwordHash: {
            type: String,
            required: true,
            select: false
        },

        role: {
            type: String,
            enum: ['Guest', 'Player', 'Creator', 'Administrator'],
            default: 'Player'
        },

        bootstrapAdministrator: {
            type: Boolean,
            select: false
        },

        active: {
            type: Boolean,
            default: true
        },

        sessionVersion: {
            type: Number,
            default: 0,
            select: false
        },

        puzzleReminders: { type: Boolean, default: false },
        lastReminderDay: { type: String, select: false },
        passwordResetHash: { type: String, index: { sparse: true }, select: false },
        passwordResetExpiresAt: { type: Date, select: false },
        passwordResetRequestedAt: { type: Date, select: false },

        avatarInitial: {
            type: String,
            default: ''
        }
    },
    {
        timestamps: true
    }
);

// Only one account can be promoted through the bootstrap command.
userSchema.index(
    { bootstrapAdministrator: 1 },
    { unique: true, partialFilterExpression: { bootstrapAdministrator: true } }
);

const User = mongoose.model('User', userSchema);

export default User;
