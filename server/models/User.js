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
            required: true
        },

        role: {
            type: String,
            enum: ['Guest', 'Player', 'Creator', 'Administrator'],
            default: 'Player'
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

        avatarInitial: {
            type: String,
            default: ''
        }
    },
    {
        timestamps: true
    }
);

const User = mongoose.model('User', userSchema);

export default User;
