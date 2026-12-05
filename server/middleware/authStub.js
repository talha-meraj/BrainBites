export function requireAuth(req, res, next) {
    // Temporary stub until Part 1's JWT/session middleware is merged.
    // Override in Postman/Thunder Client with headers: x-demo-user, x-demo-role
    req.user = {
        id: req.header('x-demo-user-id') || 'demo-player-1',
        username: req.header('x-demo-user') || 'player_puzzler',
        role: req.header('x-demo-role') || 'Player',
    };
    next();
}

export function requireRole(...allowedRoles) {
    return (req, res, next) => {
        if (!req.user || !allowedRoles.includes(req.user.role)) {
            return res.status(403).json({ error: 'Forbidden: insufficient permissions' });
        }
        next();
    };
}