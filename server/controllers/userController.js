import User from '../models/User.js';

export const getUsers = async (req, res) => {
    try {
        const { search = '', status = 'All' } = req.query;

        const filter = {};

        // Search by username or email
        if (search.trim()) {
            const searchPattern = new RegExp(search.trim(), 'i');

            filter.$or = [
                { username: searchPattern },
                { email: searchPattern }
            ];
        }

        // Filter by account status
        if (status === 'Active') {
            filter.active = true;
        } else if (status === 'Suspended') {
            filter.active = false;
        } else if (status !== 'All') {
            return res.status(400).json({
                success: false,
                message: 'Status must be All, Active, or Suspended.'
            });
        }

        const users = await User.find(filter)
            .select('-passwordHash')
            .sort({ createdAt: -1 });

        return res.status(200).json({
            success: true,
            count: users.length,
            users
        });
    } catch (error) {
        console.error('Get users error:', error);

        return res.status(500).json({
            success: false,
            message: 'Unable to retrieve users.'
        });
    }
};

export const updateUserStatus = async (req, res) => {
    try {
        const { id } = req.params;
        const { active } = req.body;

        if (typeof active !== 'boolean') {
            return res.status(400).json({
                success: false,
                message: 'Active status must be true or false.'
            });
        }

        const user = await User.findById(id);

        if (!user) {
            return res.status(404).json({
                success: false,
                message: 'User not found.'
            });
        }

        user.active = active;
        await user.save();

        return res.status(200).json({
            success: true,
            message: active
                ? 'User account restored successfully.'
                : 'User account suspended successfully.',
            user: {
                id: user._id,
                username: user.username,
                email: user.email,
                role: user.role,
                active: user.active
            }
        });
    } catch (error) {
        console.error('Update user status error:', error);

        return res.status(500).json({
            success: false,
            message: 'Unable to update user status.'
        });
    }
};

export const updateUserRole = async (req, res) => {
    try {
        const { id } = req.params;
        const { role } = req.body;

        const allowedRoles = [
            'Guest',
            'Player',
            'Creator',
            'Administrator'
        ];

        if (!allowedRoles.includes(role)) {
            return res.status(400).json({
                success: false,
                message: 'Invalid user role.'
            });
        }

        const user = await User.findById(id);

        if (!user) {
            return res.status(404).json({
                success: false,
                message: 'User not found.'
            });
        }

        user.role = role;
        await user.save();

        return res.status(200).json({
            success: true,
            message: 'User role updated successfully.',
            user: {
                id: user._id,
                username: user.username,
                email: user.email,
                role: user.role,
                active: user.active
            }
        });
    } catch (error) {
        console.error('Update user role error:', error);

        return res.status(500).json({
            success: false,
            message: 'Unable to update user role.'
        });
    }
};