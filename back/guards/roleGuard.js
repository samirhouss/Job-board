import User from '../models/User.js';

export const isAdmin = (req, res, next) => {
    if (req.user && req.user.role === 'ADMIN') {
        return next();
    }
    res.status(403).json({ error: 'Forbidden: Admins only' });
};

export const isRecruiter = (req, res, next) => {
    if (req.user && req.user.role === 'RECRUTEUR') {
        return next();
    }
    res.status(403).json({ error: 'Forbidden: Recruiter only' });
};

export const isCandidate = (req, res, next) => {
    if (req.user && req.user.role === 'CANDIDAT') {
        return next();
    }
    res.status(403).json({ error: 'Forbidden: Candidates only' });
};
