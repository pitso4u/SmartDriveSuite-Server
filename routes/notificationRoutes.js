/**
 * Notification Routes
 * For Instructor Tablet App - Push notifications and device management
 */

const express = require('express');
const router = express.Router();
const { query } = require('../db');
const logger = require('../logger');
const { verifyToken, requireAdmin } = require('../middlewares/auth');

// All notification routes require authentication
router.use(verifyToken);

/**
 * POST /api/v1/notifications/devices/register
 * Register device for push notifications
 */
router.post('/devices/register', async (req, res) => {
    const {
        deviceToken,
        deviceType,
        deviceName,
        appVersion,
        osVersion
    } = req.body;

    const userId = req.user.id;
    const userType = req.user.role;

    // Validate required fields
    if (!deviceToken) {
        return res.status(400).json({
            status: 'error',
            message: 'deviceToken is required'
        });
    }

    try {
        // Upsert device registration
        const result = await query(
            `INSERT INTO devices 
            (user_id, user_type, device_token, device_type, device_name, app_version, os_version, is_active, last_active_at)
            VALUES ($1, $2, $3, $4, $5, $6, $7, true, CURRENT_TIMESTAMP)
            ON CONFLICT (user_id, user_type, device_token) 
            DO UPDATE SET 
                device_type = EXCLUDED.device_type,
                device_name = EXCLUDED.device_name,
                app_version = EXCLUDED.app_version,
                os_version = EXCLUDED.os_version,
                is_active = true,
                last_active_at = CURRENT_TIMESTAMP,
                updated_at = CURRENT_TIMESTAMP
            RETURNING *`,
            [userId, userType, deviceToken, deviceType, deviceName, appVersion, osVersion]
        );

        logger.info(`Device registered for ${userType} ${userId}: ${deviceName}`);

        res.status(200).json({
            status: 'success',
            message: 'Device registered successfully',
            device: result.rows[0]
        });

    } catch (error) {
        logger.error('Error registering device:', error);
        res.status(500).json({
            status: 'error',
            message: 'Failed to register device'
        });
    }
});

/**
 * POST /api/v1/notifications/devices/unregister
 * Unregister device (deactivate)
 */
router.post('/devices/unregister', async (req, res) => {
    const { deviceToken } = req.body;
    const userId = req.user.id;
    const userType = req.user.role;

    if (!deviceToken) {
        return res.status(400).json({
            status: 'error',
            message: 'deviceToken is required'
        });
    }

    try {
        const result = await query(
            `UPDATE devices 
            SET is_active = false, updated_at = CURRENT_TIMESTAMP 
            WHERE user_id = $1 AND user_type = $2 AND device_token = $3
            RETURNING *`,
            [userId, userType, deviceToken]
        );

        if (result.rows.length === 0) {
            return res.status(404).json({
                status: 'error',
                message: 'Device not found'
            });
        }

        logger.info(`Device unregistered for ${userType} ${userId}`);

        res.status(200).json({
            status: 'success',
            message: 'Device unregistered successfully'
        });

    } catch (error) {
        logger.error('Error unregistering device:', error);
        res.status(500).json({
            status: 'error',
            message: 'Failed to unregister device'
        });
    }
});

/**
 * GET /api/v1/notifications
 * Get notifications for current user
 */
router.get('/', async (req, res) => {
    const { status, limit = 50, offset = 0 } = req.query;
    const userId = req.user.id;
    const userType = req.user.role;

    try {
        let whereClause = 'WHERE recipient_id = $1 AND recipient_type = $2';
        let params = [userId, userType];
        let paramCount = 3;

        if (status) {
            whereClause += ` AND status = $${paramCount++}`;
            params.push(status);
        }

        params.push(limit, offset);

        const result = await query(
            `SELECT * FROM notifications 
            ${whereClause}
            ORDER BY created_at DESC
            LIMIT $${paramCount++} OFFSET $${paramCount++}`,
            params
        );

        res.status(200).json({
            status: 'success',
            notifications: result.rows,
            count: result.rows.length
        });

    } catch (error) {
        logger.error('Error fetching notifications:', error);
        res.status(500).json({
            status: 'error',
            message: 'Failed to fetch notifications'
        });
    }
});

/**
 * PUT /api/v1/notifications/:id/read
 * Mark notification as read
 */
router.put('/:id/read', async (req, res) => {
    const notificationId = req.params.id;
    const userId = req.user.id;
    const userType = req.user.role;

    try {
        const result = await query(
            `UPDATE notifications 
            SET status = 'read', read_at = CURRENT_TIMESTAMP 
            WHERE id = $1 AND recipient_id = $2 AND recipient_type = $3
            RETURNING *`,
            [notificationId, userId, userType]
        );

        if (result.rows.length === 0) {
            return res.status(404).json({
                status: 'error',
                message: 'Notification not found'
            });
        }

        res.status(200).json({
            status: 'success',
            message: 'Notification marked as read',
            notification: result.rows[0]
        });

    } catch (error) {
        logger.error('Error marking notification as read:', error);
        res.status(500).json({
            status: 'error',
            message: 'Failed to update notification'
        });
    }
});

/**
 * POST /api/v1/notifications/schedule
 * Schedule a notification (admin only)
 */
router.post('/schedule', requireAdmin, async (req, res) => {
    const {
        recipientType,
        recipientId,
        type,
        title,
        message,
        payload = {},
        scheduledAt
    } = req.body;

    // Validate required fields
    if (!recipientType || !recipientId || !type || !title || !message) {
        return res.status(400).json({
            status: 'error',
            message: 'recipientType, recipientId, type, title, and message are required'
        });
    }

    try {
        const result = await query(
            `INSERT INTO notifications 
            (recipient_type, recipient_id, type, title, message, payload, scheduled_at, status)
            VALUES ($1, $2, $3, $4, $5, $6, $7, 'pending')
            RETURNING *`,
            [recipientType, recipientId, type, title, message, JSON.stringify(payload), scheduledAt || new Date()]
        );

        logger.info(`Notification scheduled for ${recipientType} ${recipientId}: ${title}`);

        // In a production system, you would enqueue this for actual push notification sending
        // For now, we just mark it as sent immediately if no scheduledAt is specified
        if (!scheduledAt) {
            await query(
                `UPDATE notifications 
                SET status = 'sent', sent_at = CURRENT_TIMESTAMP 
                WHERE id = $1`,
                [result.rows[0].id]
            );
        }

        res.status(201).json({
            status: 'success',
            message: 'Notification scheduled successfully',
            notification: result.rows[0]
        });

    } catch (error) {
        logger.error('Error scheduling notification:', error);
        res.status(500).json({
            status: 'error',
            message: 'Failed to schedule notification'
        });
    }
});

/**
 * POST /api/v1/notifications/send-bulk
 * Send bulk notifications (admin only)
 */
router.post('/send-bulk', requireAdmin, async (req, res) => {
    const {
        recipientType,
        recipientIds,
        type,
        title,
        message,
        payload = {}
    } = req.body;

    // Validate required fields
    if (!recipientType || !recipientIds || !Array.isArray(recipientIds) || !type || !title || !message) {
        return res.status(400).json({
            status: 'error',
            message: 'recipientType, recipientIds (array), type, title, and message are required'
        });
    }

    try {
        const notifications = [];

        for (const recipientId of recipientIds) {
            const result = await query(
                `INSERT INTO notifications 
                (recipient_type, recipient_id, type, title, message, payload, status, sent_at)
                VALUES ($1, $2, $3, $4, $5, $6, 'sent', CURRENT_TIMESTAMP)
                RETURNING *`,
                [recipientType, recipientId, type, title, message, JSON.stringify(payload)]
            );
            notifications.push(result.rows[0]);
        }

        logger.info(`Bulk notifications sent to ${recipientIds.length} ${recipientType}s`);

        res.status(201).json({
            status: 'success',
            message: `${notifications.length} notifications sent successfully`,
            count: notifications.length
        });

    } catch (error) {
        logger.error('Error sending bulk notifications:', error);
        res.status(500).json({
            status: 'error',
            message: 'Failed to send bulk notifications'
        });
    }
});

/**
 * GET /api/v1/notifications/unread-count
 * Get count of unread notifications
 */
router.get('/unread-count', async (req, res) => {
    const userId = req.user.id;
    const userType = req.user.role;

    try {
        const result = await query(
            `SELECT COUNT(*) as count FROM notifications 
            WHERE recipient_id = $1 AND recipient_type = $2 AND status != 'read'`,
            [userId, userType]
        );

        res.status(200).json({
            status: 'success',
            unreadCount: parseInt(result.rows[0].count)
        });

    } catch (error) {
        logger.error('Error fetching unread count:', error);
        res.status(500).json({
            status: 'error',
            message: 'Failed to fetch unread count'
        });
    }
});

module.exports = router;

