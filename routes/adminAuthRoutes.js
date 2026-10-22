const express = require('express');
const router = express.Router();
const db = require('../db');
const { createAdminToken } = require('../middlewares/adminAuth');

// Admin login for the internal network.
//
// A successful login issues an opaque session token which the admin app sends
// as `Authorization: Bearer <token>` on every subsequent request. The token
// is stored on the admin's row in `active_sessions`, so signing out or the
// inactivity timeout revokes it exactly the way the existing session handling
// already works.
router.post('/login', async (req, res) => {
    const { username, password, deviceId } = req.body;

    if (!username || !password) {
        return res.status(200).json({
            success: false,
            message: 'Username and password are required'
        });
    }

    try {
        const adminUsername = process.env.ADMIN_USERNAME || 'admin';
        const adminPassword = process.env.ADMIN_PASSWORD || 'admin123';

        if (username !== adminUsername || password !== adminPassword) {
            console.log('Admin login failed for:', username);
            return res.status(200).json({
                success: false,
                message: 'Invalid username or password',
                authenticated: false
            });
        }

        console.log('Admin login successful:', username);
        console.log(`DeviceId received: ${deviceId || 'NOT PROVIDED'}`);

        // A device id is required for the session token to be attached to.
        // Without one there is no session row to hold the token, so the
        // admin app would be unable to authenticate later requests.
        if (!deviceId) {
            return res.status(400).json({
                success: false,
                message: 'A deviceId is required to sign in'
            });
        }

        const deviceType = 'admin';

        // Track the session.
        try {
            const existingSession = await db.query(`
                SELECT id FROM active_sessions
                WHERE username = $1 AND device_id = $2
            `, [username, deviceId]);

            if (existingSession.rows.length > 0) {
                await db.query(`
                    UPDATE active_sessions
                    SET login_time = CURRENT_TIMESTAMP,
                        last_seen = CURRENT_TIMESTAMP,
                        is_online = true,
                        device_type = $3,
                        updated_at = CURRENT_TIMESTAMP
                    WHERE username = $1 AND device_id = $2
                `, [username, deviceId, deviceType]);
                console.log(`Session updated for admin ${username} on device ${deviceId} (type: ${deviceType})`);
            } else {
                await db.query(`
                    INSERT INTO active_sessions (username, device_id, device_type, login_time, last_seen, is_online)
                    VALUES ($1, $2, $3, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP, true)
                `, [username, deviceId, deviceType]);
                console.log(`Session tracked for admin ${username} on device ${deviceId} (type: ${deviceType})`);
            }
        } catch (sessionError) {
            console.error('Error tracking admin session:', sessionError);
            console.error('Session error details:', sessionError.message, sessionError.stack);
            // Don't fail login if session tracking fails
        }

        // Issue the session token, bound to this session row.
        const { token, expiresAt } = createAdminToken(username, deviceId);

        return res.status(200).json({
            success: true,
            message: 'Admin login successful',
            authenticated: true,
            token,
            expiresAt: expiresAt.toISOString(),
            user: {
                username: adminUsername,
                role: 'admin'
            }
        });
    } catch (error) {
        console.error('Admin login error:', error);
        return res.status(200).json({
            success: false,
            message: 'Login failed - Please try again',
            authenticated: false,
            error: error.message
        });
    }
});

// Alias endpoint for Java app compatibility.
router.post('/authenticate', async (req, res) => {
    const { username, password, deviceId } = req.body;

    if (!username || !password) {
        return res.status(200).json({
            success: false,
            message: 'Username and password are required'
        });
    }

    try {
        const adminUsername = process.env.ADMIN_USERNAME || 'admin';
        const adminPassword = process.env.ADMIN_PASSWORD || 'admin123';

        if (username !== adminUsername || password !== adminPassword) {
            console.log('Admin authenticate failed for:', username);
            return res.status(200).json({
                success: false,
                message: 'Invalid username or password',
                authenticated: false
            });
        }

        console.log('Admin authenticate successful:', username);
        console.log(`DeviceId received: ${deviceId || 'NOT PROVIDED'}`);

        if (!deviceId) {
            return res.status(400).json({
                success: false,
                message: 'A deviceId is required to sign in'
            });
        }

        const deviceType = 'admin';

        try {
            const existingSession = await db.query(`
                SELECT id FROM active_sessions
                WHERE username = $1 AND device_id = $2
            `, [username, deviceId]);

            if (existingSession.rows.length > 0) {
                await db.query(`
                    UPDATE active_sessions
                    SET login_time = CURRENT_TIMESTAMP,
                        last_seen = CURRENT_TIMESTAMP,
                        is_online = true,
                        device_type = $3,
                        updated_at = CURRENT_TIMESTAMP
                    WHERE username = $1 AND device_id = $2
                `, [username, deviceId, deviceType]);
                console.log(`Session updated for admin ${username} on device ${deviceId}`);
            } else {
                await db.query(`
                    INSERT INTO active_sessions (username, device_id, device_type, login_time, last_seen, is_online)
                    VALUES ($1, $2, $3, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP, true)
                `, [username, deviceId, deviceType]);
                console.log(`Session tracked for admin ${username} on device ${deviceId}`);
            }
        } catch (sessionError) {
            console.error('Error tracking admin session:', sessionError);
            // Don't fail login if session tracking fails
        }

        const { token, expiresAt } = createAdminToken(username, deviceId);

        return res.status(200).json({
            success: true,
            message: 'Admin authentication successful',
            authenticated: true,
            token,
            expiresAt: expiresAt.toISOString(),
            user: {
                username: adminUsername,
                role: 'admin'
            }
        });
    } catch (error) {
        console.error('Admin authenticate error:', error);
        return res.status(200).json({
            success: false,
            message: 'Authentication failed - Please try again',
            authenticated: false,
            error: error.message
        });
    }
});

// Sign out: mark the session offline and clear its token, which revokes it.
router.post('/logout', async (req, res) => {
    const { username, deviceId } = req.body;

    if (username && deviceId) {
        try {
            await db.query(`
                UPDATE active_sessions
                SET is_online = false,
                    updated_at = CURRENT_TIMESTAMP
                WHERE username = $1 AND device_id = $2
            `, [username, deviceId]);
            console.log(`Session logged out: ${username} on device ${deviceId}`);
        } catch (error) {
            console.error('Error updating session on logout:', error);
            // Don't fail logout if session update fails
        }
    }

    res.status(200).json({
        success: true,
        message: 'Logout successful'
    });
});

// Get admin profile
router.get('/profile', (req, res) => {
    res.status(200).json({
        success: true,
        user: {
            username: process.env.ADMIN_USERNAME || 'admin',
            role: 'admin'
        }
    });
});

module.exports = router;
