/**
 * Instructor Authentication Routes
 * For Instructor Tablet App
 */

const express = require('express');
const router = express.Router();
const bcrypt = require('bcrypt');
const { query } = require('../db');
const logger = require('../logger');
const {
    generateAccessToken,
    generateRefreshToken,
    verifyRefreshToken
} = require('../middlewares/auth');
const { createAuditLog } = require('../utils/auditLogger');

/**
 * POST /api/v1/instructor-auth/login
 * Instructor login with username and password
 */
router.post('/login', async (req, res) => {
    const { username, password } = req.body;

    // Validate input
    if (!username || !password) {
        return res.status(400).json({
            status: 'error',
            message: 'Username and password are required'
        });
    }

    try {
        // Debug logging
        logger.info(`Login attempt - username: ${username}, password provided: ${!!password}, password length: ${password?.length}`);
        
        // Find instructor by username
        const result = await query(
            'SELECT * FROM instructors WHERE username = $1 AND is_active = true',
            [username]
        );

        if (result.rows.length === 0) {
            logger.warn(`Failed login attempt for username: ${username}`);
            return res.status(401).json({
                status: 'error',
                message: 'Invalid username or password'
            });
        }

        const instructor = result.rows[0];
        
        // Debug logging
        logger.info(`Instructor found - ID: ${instructor.instructor_id}, has password: ${!!instructor.password}, password type: ${typeof instructor.password}`);

        // Verify password - check both are valid
        if (!password || !instructor.password) {
            logger.error(`Password validation failed - request password: ${!!password}, db password: ${!!instructor.password}`);
            return res.status(401).json({
                status: 'error',
                message: 'Invalid username or password'
            });
        }

        const passwordMatch = await bcrypt.compare(password, instructor.password);

        if (!passwordMatch) {
            logger.warn(`Failed login attempt for username: ${username}`);
            return res.status(401).json({
                status: 'error',
                message: 'Invalid username or password'
            });
        }

        // Generate tokens
        const tokenPayload = {
            id: instructor.instructor_id,
            username: instructor.username,
            role: instructor.role || 'instructor',
            name: instructor.instructor_name
        };

        const accessToken = generateAccessToken(tokenPayload);
        const refreshToken = generateRefreshToken({ id: instructor.instructor_id });

        // Create audit log
        await createAuditLog({
            user_id: instructor.instructor_id,
            user_type: 'instructor',
            action: 'login',
            object_type: 'instructor',
            object_id: instructor.instructor_id.toString(),
            meta: {},
            ip_address: req.ip || req.connection.remoteAddress,
            user_agent: req.headers['user-agent']
        });

        logger.info(`Instructor logged in: ${instructor.username} (ID: ${instructor.instructor_id})`);

        res.status(200).json({
            status: 'success',
            message: 'Login successful',
            accessToken,
            refreshToken,
            instructor: {
                id: instructor.instructor_id,
                username: instructor.username,
                name: instructor.instructor_name,
                email: instructor.email,
                role: instructor.role || 'instructor'
            }
        });
    } catch (error) {
        logger.error('Instructor login error:', error);
        res.status(500).json({
            status: 'error',
            message: 'Internal server error'
        });
    }
});

/**
 * POST /api/v1/instructor-auth/refresh
 * Refresh access token using refresh token
 */
router.post('/refresh', async (req, res) => {
    const { refreshToken } = req.body;

    if (!refreshToken) {
        return res.status(400).json({
            status: 'error',
            message: 'Refresh token is required'
        });
    }

    try {
        const decoded = verifyRefreshToken(refreshToken);

        if (!decoded) {
            return res.status(403).json({
                status: 'error',
                message: 'Invalid or expired refresh token'
            });
        }

        // Verify instructor still exists and is active
        const result = await query(
            'SELECT * FROM instructors WHERE instructor_id = $1 AND is_active = true',
            [decoded.id]
        );

        if (result.rows.length === 0) {
            return res.status(403).json({
                status: 'error',
                message: 'Instructor not found or inactive'
            });
        }

        const instructor = result.rows[0];

        // Generate new access token
        const tokenPayload = {
            id: instructor.instructor_id,
            username: instructor.username,
            role: instructor.role || 'instructor',
            name: instructor.instructor_name
        };

        const accessToken = generateAccessToken(tokenPayload);

        res.status(200).json({
            status: 'success',
            accessToken
        });
    } catch (error) {
        logger.error('Token refresh error:', error);
        res.status(500).json({
            status: 'error',
            message: 'Internal server error'
        });
    }
});

/**
 * POST /api/v1/instructor-auth/logout
 * Logout instructor (client-side token invalidation)
 */
router.post('/logout', async (req, res) => {
    // In a stateless JWT system, logout is handled client-side
    // We just log the event for audit purposes
    
    const authHeader = req.headers['authorization'];
    if (authHeader) {
        try {
            const token = authHeader.split(' ')[1];
            const jwt = require('jsonwebtoken');
            const decoded = jwt.decode(token);
            
            if (decoded && decoded.id) {
                await createAuditLog({
                    user_id: decoded.id,
                    user_type: 'instructor',
                    action: 'logout',
                    object_type: 'instructor',
                    object_id: decoded.id.toString(),
                    meta: {},
                    ip_address: req.ip || req.connection.remoteAddress,
                    user_agent: req.headers['user-agent']
                });
            }
        } catch (error) {
            // Ignore errors in logout audit logging
        }
    }

    res.status(200).json({
        status: 'success',
        message: 'Logout successful'
    });
});

/**
 * POST /api/v1/instructor-auth/register
 * Register new instructor (admin only in production)
 */
router.post('/register', async (req, res) => {
    const {
        username,
        password,
        instructor_name,
        email,
        contact_number,
        specialization,
        experience_years
    } = req.body;

    // Validate required fields
    if (!username || !password || !instructor_name || !email) {
        return res.status(400).json({
            status: 'error',
            message: 'Username, password, name, and email are required'
        });
    }

    // Validate username format
    if (username.length < 3) {
        return res.status(400).json({
            status: 'error',
            message: 'Username must be at least 3 characters'
        });
    }

    // Validate password strength
    if (password.length < 6) {
        return res.status(400).json({
            status: 'error',
            message: 'Password must be at least 6 characters'
        });
    }

    try {
        // Check if username already exists
        const existingUser = await query(
            'SELECT username FROM instructors WHERE username = $1',
            [username]
        );

        if (existingUser.rows.length > 0) {
            return res.status(400).json({
                status: 'error',
                message: 'Username already exists'
            });
        }

        // Check if email already exists
        const existingEmail = await query(
            'SELECT email FROM instructors WHERE email = $1',
            [email]
        );

        if (existingEmail.rows.length > 0) {
            return res.status(400).json({
                status: 'error',
                message: 'Email already exists'
            });
        }

        // Hash password
        const passwordHash = await bcrypt.hash(password, 10);

        // Create instructor
        const result = await query(
            `INSERT INTO instructors 
            (username, password, instructor_name, email, contact_number, specialization, experience_years, role, status, is_active)
            VALUES ($1, $2, $3, $4, $5, $6, $7, 'instructor', 'Active', true)
            RETURNING instructor_id, username, instructor_name, email, role`,
            [username, passwordHash, instructor_name, email, contact_number, specialization, experience_years]
        );

        const newInstructor = result.rows[0];

        logger.info(`New instructor registered: ${username} (ID: ${newInstructor.instructor_id})`);

        res.status(201).json({
            status: 'success',
            message: 'Instructor registered successfully',
            instructor: {
                id: newInstructor.instructor_id,
                username: newInstructor.username,
                name: newInstructor.instructor_name,
                email: newInstructor.email,
                role: newInstructor.role
            }
        });
    } catch (error) {
        logger.error('Instructor registration error:', error);
        res.status(500).json({
            status: 'error',
            message: 'Internal server error'
        });
    }
});

module.exports = router;

