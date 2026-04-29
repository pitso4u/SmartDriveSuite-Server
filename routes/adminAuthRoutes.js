const express = require('express');
const router = express.Router();
const db = require('../db');

// Simplified admin login for internal private network use
router.post('/login', async (req, res) => {
    const { username, password, deviceId } = req.body;

    if (!username || !password) {
        return res.status(200).json({ 
            success: false,
            message: 'Username and password are required' 
        });
    }

    try {
        // Simple hardcoded admin credentials for internal use
        const adminUsername = process.env.ADMIN_USERNAME || 'admin';
        const adminPassword = process.env.ADMIN_PASSWORD || 'admin123';

        if (username === adminUsername && password === adminPassword) {
            console.log('Admin login successful:', username);
            console.log(`DeviceId received: ${deviceId || 'NOT PROVIDED'}`);
            
            // Track session if deviceId is provided
            if (deviceId) {
                try {
                    // For admin login route, always use 'admin' type
                    // Also check deviceId pattern as a safety measure
                    const deviceType = deviceId.toLowerCase().includes('admin') ? 'admin' : 'admin';
                    
                    // Check if session already exists
                    const existingSession = await db.query(`
                        SELECT id FROM active_sessions 
                        WHERE username = $1 AND device_id = $2
                    `, [username, deviceId]);
                    
                    if (existingSession.rows.length > 0) {
                        // Update existing session (including device_type to ensure it's correct)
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
                        // Insert new session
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
            } else {
                console.log(`No deviceId provided for admin ${username} - session not tracked`);
            }
            
            res.status(200).json({
                success: true,
                message: 'Admin login successful',
                authenticated: true,
                user: {
                    username: adminUsername,
                    role: 'admin'
                }
            });
        } else {
            console.log('Admin login failed for:', username);
            res.status(200).json({ 
                success: false,
                message: 'Invalid username or password',
                authenticated: false
            });
        }
    } catch (error) {
        console.error('Admin login error:', error);
        res.status(200).json({ 
            success: false,
            message: 'Login failed - Please try again',
            authenticated: false,
            error: error.message
        });
    }
});

// Alias endpoint for Java app compatibility
router.post('/authenticate', async (req, res) => {
    const { username, password, deviceId } = req.body;

    if (!username || !password) {
        return res.status(200).json({ 
            success: false,
            message: 'Username and password are required' 
        });
    }

    try {
        // Simple hardcoded admin credentials for internal use
        const adminUsername = process.env.ADMIN_USERNAME || 'admin';
        const adminPassword = process.env.ADMIN_PASSWORD || 'admin123';

        if (username === adminUsername && password === adminPassword) {
            console.log('Admin authenticate successful:', username);
            console.log(`DeviceId received: ${deviceId || 'NOT PROVIDED'}`);
            
            // Track session if deviceId is provided
            if (deviceId) {
                try {
                    // For admin login route, always use 'admin' type
                    const deviceType = deviceId.toLowerCase().includes('admin') ? 'admin' : 'admin';
                    
                    // Check if session already exists
                    const existingSession = await db.query(`
                        SELECT id FROM active_sessions 
                        WHERE username = $1 AND device_id = $2
                    `, [username, deviceId]);
                    
                    if (existingSession.rows.length > 0) {
                        // Update existing session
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
                        // Insert new session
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
            }
            
            res.status(200).json({
                success: true,
                message: 'Admin authentication successful',
                authenticated: true,
                user: {
                    username: adminUsername,
                    role: 'admin'
                }
            });
        } else {
            console.log('Admin authenticate failed for:', username);
            res.status(200).json({ 
                success: false,
                message: 'Invalid username or password',
                authenticated: false
            });
        }
    } catch (error) {
        console.error('Admin authenticate error:', error);
        res.status(200).json({ 
            success: false,
            message: 'Authentication failed - Please try again',
            authenticated: false,
            error: error.message
        });
    }
});

// Simplified logout endpoint
router.post('/logout', async (req, res) => {
    const { username, deviceId } = req.body;
    
    // Mark session as offline if deviceId is provided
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


