const express = require('express');
const router = express.Router();
const db = require('../db');
const logger = require('../logger');

/**
 * Helper function to determine device type from deviceId
 * @param {string} deviceId - The device ID
 * @returns {string} 'admin' if deviceId contains 'admin', otherwise 'client'
 */
function getDeviceTypeFromId(deviceId) {
    if (!deviceId) return 'client';
    return deviceId.toLowerCase().includes('admin') ? 'admin' : 'client';
}

/**
 * GET /api/sessions/active
 * Returns list of all active sessions (both online and recently offline)
 * Used by admin app to display connected users and devices
 */
router.get('/active', async (req, res) => {
    try {
        const result = await db.query(`
            SELECT 
                username,
                device_id as "deviceId",
                device_type as "deviceType",
                login_time as "loginTime",
                last_seen as "lastSeen",
                is_online as "isOnline"
            FROM active_sessions
            ORDER BY is_online DESC, last_seen DESC
        `);

        const sessions = result.rows.map(row => {
            // Auto-correct device type based on deviceId if it's incorrect
            const correctDeviceType = getDeviceTypeFromId(row.deviceId);
            const deviceType = row.deviceType || correctDeviceType;
            
            // If device type is incorrect, fix it in the database (async, don't wait)
            if (deviceType !== correctDeviceType) {
                db.query(`
                    UPDATE active_sessions
                    SET device_type = $1, updated_at = CURRENT_TIMESTAMP
                    WHERE username = $2 AND device_id = $3
                `, [correctDeviceType, row.username, row.deviceId]).catch(err => {
                    logger.warn(`Failed to auto-correct device type for ${row.deviceId}:`, err);
                });
            }
            
            return {
                username: row.username,
                deviceId: row.deviceId,
                deviceType: correctDeviceType, // Always return the correct type
                loginTime: row.loginTime ? new Date(row.loginTime).toISOString() : null,
                lastSeen: row.lastSeen ? new Date(row.lastSeen).toISOString() : null,
                isOnline: row.isOnline
            };
        });

        res.status(200).json({
            success: true,
            data: sessions,
            count: sessions.length,
            onlineCount: sessions.filter(s => s.isOnline).length
        });
    } catch (error) {
        logger.error('Error fetching active sessions:', error);
        res.status(500).json({
            success: false,
            message: 'Error fetching active sessions',
            error: error.message
        });
    }
});

/**
 * POST /api/sessions/ping
 * Heartbeat endpoint for clients to update their last_seen timestamp
 * Body: { username: string, deviceId: string }
 */
router.post('/ping', async (req, res) => {
    const { username, deviceId } = req.body;

    if (!username || !deviceId) {
        return res.status(400).json({
            success: false,
            message: 'Username and deviceId are required'
        });
    }

    try {
        // Determine device type from deviceId
        const deviceType = getDeviceTypeFromId(deviceId);
        
        // Update last_seen, is_online, and device_type (in case it changed)
        const result = await db.query(`
            UPDATE active_sessions
            SET last_seen = CURRENT_TIMESTAMP,
                is_online = true,
                device_type = $3,
                updated_at = CURRENT_TIMESTAMP
            WHERE username = $1 AND device_id = $2
            RETURNING *
        `, [username, deviceId, deviceType]);

        if (result.rows.length === 0) {
            // Session doesn't exist, create a new one (shouldn't happen if login tracking works)
            logger.warn(`Ping received for non-existent session: ${username} on device ${deviceId}`);
            return res.status(200).json({
                success: true,
                message: 'Ping received but session not found',
                created: false
            });
        }

        res.status(200).json({
            success: true,
            message: 'Ping received',
            lastSeen: new Date(result.rows[0].last_seen).toISOString()
        });
    } catch (error) {
        logger.error('Error processing ping:', error);
        res.status(500).json({
            success: false,
            message: 'Error processing ping',
            error: error.message
        });
    }
});

/**
 * POST /api/sessions/logout
 * Mark a session as offline when user logs out
 * Body: { username: string, deviceId: string }
 */
router.post('/logout', async (req, res) => {
    const { username, deviceId } = req.body;

    if (!username || !deviceId) {
        return res.status(400).json({
            success: false,
            message: 'Username and deviceId are required'
        });
    }

    try {
        const result = await db.query(`
            UPDATE active_sessions
            SET is_online = false,
                updated_at = CURRENT_TIMESTAMP
            WHERE username = $1 AND device_id = $2
            RETURNING *
        `, [username, deviceId]);

        if (result.rows.length === 0) {
            return res.status(200).json({
                success: true,
                message: 'Session not found (may already be logged out)'
            });
        }

        logger.info(`Session logged out: ${username} on device ${deviceId}`);
        res.status(200).json({
            success: true,
            message: 'Logout successful'
        });
    } catch (error) {
        logger.error('Error processing logout:', error);
        res.status(500).json({
            success: false,
            message: 'Error processing logout',
            error: error.message
        });
    }
});

module.exports = router;

