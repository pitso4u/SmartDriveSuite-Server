const express = require('express');
const router = express.Router();
const db = require('../db');
const logger = require('../logger');

// Get all notifications
router.get('/', async (req, res) => {
  try {
    const result = await db.query(`
      SELECT n.*, l.full_name as learner_name, l.contact_number, l.email
      FROM notifications n
      LEFT JOIN learners l ON n.learner_id = l.learner_id
      ORDER BY n.notification_id DESC
    `);
    res.json({
      success: true,
      data: result.rows
    });
  } catch (error) {
    logger.error('Error fetching notifications:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch notifications',
      error: error.message
    });
  }
});

// Get notification by ID
router.get('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const result = await db.query(`
      SELECT n.*, l.full_name as learner_name, l.contact_number, l.email
      FROM notifications n
      LEFT JOIN learners l ON n.learner_id = l.learner_id
      WHERE n.notification_id = $1
    `, [id]);
    
    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Notification not found'
      });
    }
    
    res.json({
      success: true,
      data: result.rows[0]
    });
  } catch (error) {
    logger.error('Error fetching notification:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch notification',
      error: error.message
    });
  }
});

// Get notifications by learner
router.get('/learner/:learnerId', async (req, res) => {
  try {
    const { learnerId } = req.params;
    const result = await db.query(`
      SELECT n.*, l.full_name as learner_name, l.contact_number, l.email
      FROM notifications n
      LEFT JOIN learners l ON n.learner_id = l.learner_id
      WHERE n.learner_id = $1
      ORDER BY n.notification_id DESC
    `, [learnerId]);
    
    res.json({
      success: true,
      data: result.rows
    });
  } catch (error) {
    logger.error('Error fetching notifications by learner:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch notifications by learner',
      error: error.message
    });
  }
});

// Get notifications by type
router.get('/type/:type', async (req, res) => {
  try {
    const { type } = req.params;
    const result = await db.query(`
      SELECT n.*, l.full_name as learner_name, l.contact_number, l.email
      FROM notifications n
      LEFT JOIN learners l ON n.learner_id = l.learner_id
      WHERE n.notification_type = $1
      ORDER BY n.notification_id DESC
    `, [type]);
    
    res.json({
      success: true,
      data: result.rows
    });
  } catch (error) {
    logger.error('Error fetching notifications by type:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch notifications by type',
      error: error.message
    });
  }
});

// Get failed notifications
router.get('/failed', async (req, res) => {
  try {
    const result = await db.query(`
      SELECT n.*, l.full_name as learner_name, l.contact_number, l.email
      FROM notifications n
      LEFT JOIN learners l ON n.learner_id = l.learner_id
      WHERE n.status = 'Failed'
      ORDER BY n.notification_id DESC
    `);
    
    res.json({
      success: true,
      data: result.rows
    });
  } catch (error) {
    logger.error('Error fetching failed notifications:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch failed notifications',
      error: error.message
    });
  }
});

// Create new notification
router.post('/', async (req, res) => {
  try {
    const {
      learner_id,
      notification_type,
      method,
      subject,
      message,
      sent_date,
      status,
      sent_by
    } = req.body;

    const result = await db.query(
      `INSERT INTO notifications (learner_id, notification_type, method, subject, message, sent_date, status, sent_by)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
       RETURNING *`,
      [learner_id, notification_type, method, subject, message, sent_date, status, sent_by]
    );

    res.status(201).json({
      success: true,
      data: result.rows[0],
      message: 'Notification created successfully'
    });
  } catch (error) {
    logger.error('Error creating notification:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to create notification',
      error: error.message
    });
  }
});

// Update notification
router.put('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const {
      learner_id,
      notification_type,
      method,
      subject,
      message,
      sent_date,
      status,
      error_message,
      sent_by
    } = req.body;

    const result = await db.query(
      `UPDATE notifications 
       SET learner_id = $1, notification_type = $2, method = $3, subject = $4,
           message = $5, sent_date = $6, status = $7, error_message = $8, sent_by = $9
       WHERE notification_id = $10
       RETURNING *`,
      [learner_id, notification_type, method, subject, message, sent_date, status, error_message, sent_by, id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Notification not found'
      });
    }

    res.json({
      success: true,
      data: result.rows[0],
      message: 'Notification updated successfully'
    });
  } catch (error) {
    logger.error('Error updating notification:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to update notification',
      error: error.message
    });
  }
});

// Delete notification
router.delete('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const result = await db.query('DELETE FROM notifications WHERE notification_id = $1 RETURNING *', [id]);

    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Notification not found'
      });
    }

    res.json({
      success: true,
      message: 'Notification deleted successfully'
    });
  } catch (error) {
    logger.error('Error deleting notification:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to delete notification',
      error: error.message
    });
  }
});

// Send notification (placeholder - would integrate with actual email/SMS services)
router.post('/send', async (req, res) => {
  try {
    const { notification_id } = req.body;
    
    // This is a placeholder - in a real implementation, you would:
    // 1. Get the notification details
    // 2. Send via email/SMS/WhatsApp based on method
    // 3. Update status based on success/failure
    
    const result = await db.query(
      `UPDATE notifications 
       SET status = 'Sent', sent_date = CURRENT_TIMESTAMP
       WHERE notification_id = $1
       RETURNING *`,
      [notification_id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Notification not found'
      });
    }

    res.json({
      success: true,
      data: result.rows[0],
      message: 'Notification sent successfully'
    });
  } catch (error) {
    logger.error('Error sending notification:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to send notification',
      error: error.message
    });
  }
});

// Retry failed notification
router.post('/:id/retry', async (req, res) => {
  try {
    const { id } = req.params;
    
    // Reset status to Pending for retry
    const result = await db.query(
      `UPDATE notifications 
       SET status = 'Pending', error_message = NULL
       WHERE notification_id = $1
       RETURNING *`,
      [id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Notification not found'
      });
    }

    res.json({
      success: true,
      data: result.rows[0],
      message: 'Notification retry initiated'
    });
  } catch (error) {
    logger.error('Error retrying notification:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to retry notification',
      error: error.message
    });
  }
});

module.exports = router;
