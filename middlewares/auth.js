/**
 * Authentication and Authorization Middleware
 * For Instructor Tablet App
 */

const jwt = require('jsonwebtoken');
const logger = require('../logger');

const JWT_SECRET = process.env.JWT_SECRET || 'your-secret-key-change-in-production';
const JWT_REFRESH_SECRET = process.env.JWT_REFRESH_SECRET || 'your-refresh-secret-key-change-in-production';

/**
 * Verify JWT token from request headers
 */
const verifyToken = (req, res, next) => {
    try {
        const authHeader = req.headers['authorization'];
        const token = authHeader && authHeader.split(' ')[1]; // Bearer TOKEN

        if (!token) {
            return res.status(401).json({
                status: 'error',
                message: 'Access token is required'
            });
        }

        jwt.verify(token, JWT_SECRET, (err, decoded) => {
            if (err) {
                logger.warn('Token verification failed:', err.message);
                return res.status(403).json({
                    status: 'error',
                    message: 'Invalid or expired token'
                });
            }

            req.user = decoded;
            next();
        });
    } catch (error) {
        logger.error('Error in token verification:', error);
        res.status(500).json({
            status: 'error',
            message: 'Internal server error'
        });
    }
};

/**
 * Check if user has required role
 */
const requireRole = (...allowedRoles) => {
    return (req, res, next) => {
        if (!req.user) {
            return res.status(401).json({
                status: 'error',
                message: 'Authentication required'
            });
        }

        const userRole = req.user.role;
        
        if (!allowedRoles.includes(userRole)) {
            logger.warn(`Access denied for user ${req.user.id} with role ${userRole}`);
            return res.status(403).json({
                status: 'error',
                message: 'You do not have permission to access this resource'
            });
        }

        next();
    };
};

/**
 * Check if user is an instructor
 */
const requireInstructor = requireRole('instructor', 'admin');

/**
 * Check if user is an admin
 */
const requireAdmin = requireRole('admin');

/**
 * Check if user is a learner
 */
const requireLearner = requireRole('learner');

/**
 * Generate access token
 */
const generateAccessToken = (payload) => {
    return jwt.sign(payload, JWT_SECRET, { expiresIn: '24h' });
};

/**
 * Generate refresh token
 */
const generateRefreshToken = (payload) => {
    return jwt.sign(payload, JWT_REFRESH_SECRET, { expiresIn: '7d' });
};

/**
 * Verify refresh token
 */
const verifyRefreshToken = (token) => {
    try {
        return jwt.verify(token, JWT_REFRESH_SECRET);
    } catch (error) {
        return null;
    }
};

/**
 * Optional authentication - doesn't fail if no token
 */
const optionalAuth = (req, res, next) => {
    try {
        const authHeader = req.headers['authorization'];
        const token = authHeader && authHeader.split(' ')[1];

        if (!token) {
            return next();
        }

        jwt.verify(token, JWT_SECRET, (err, decoded) => {
            if (!err) {
                req.user = decoded;
            }
            next();
        });
    } catch (error) {
        next();
    }
};

module.exports = {
    verifyToken,
    requireRole,
    requireInstructor,
    requireAdmin,
    requireLearner,
    generateAccessToken,
    generateRefreshToken,
    verifyRefreshToken,
    optionalAuth,
    JWT_SECRET,
    JWT_REFRESH_SECRET
};

