/**
 * Lesson Management Routes
 * For QR-driven lesson lifecycle management
 */

const express = require('express');
const router = express.Router();
const { query } = require('../db');
const logger = require('../logger');
const crypto = require('crypto');
const { verifyToken, requireInstructor } = require('../middlewares/auth');

// QR code secret for HMAC signing
const QR_SECRET = process.env.QR_SECRET || 'your-qr-secret-change-in-production';

/**
 * Generate QR code data with HMAC signature
 */
function generateQRData(scheduleId, learnerId, expiresAt) {
    const payload = {
        schedule_id: scheduleId,
        learner_id: learnerId,
        exp: expiresAt
    };

    const dataString = JSON.stringify(payload);
    const signature = crypto
        .createHmac('sha256', QR_SECRET)
        .update(dataString)
        .digest('hex');

    return {
        ...payload,
        sig: signature
    };
}

/**
 * Verify QR code signature
 */
function verifyQRData(qrData) {
    try {
        const { sig, ...payload } = qrData;
        const dataString = JSON.stringify(payload);
        const expectedSignature = crypto
            .createHmac('sha256', QR_SECRET)
            .update(dataString)
            .digest('hex');

        if (sig !== expectedSignature) {
            return { valid: false, error: 'Invalid signature' };
        }

        // Check expiration
        const expirationDate = new Date(payload.exp);
        const now = new Date();
        
        if (now > expirationDate) {
            return { valid: false, error: 'QR code expired' };
        }

        return { valid: true, payload };
    } catch (error) {
        return { valid: false, error: 'Invalid QR data format' };
    }
}

// All routes require authentication
router.use(verifyToken);

/**
 * POST /api/v1/lessons/scan
 * Scan QR code to validate and prepare lesson
 */
router.post('/scan', requireInstructor, async (req, res) => {
    const { qrData } = req.body;
    const instructorId = req.user.id;

    if (!qrData) {
        return res.status(400).json({
            status: 'error',
            message: 'QR data is required'
        });
    }

    try {
        // Verify QR code
        const verification = verifyQRData(qrData);
        
        if (!verification.valid) {
            return res.status(400).json({
                status: 'error',
                message: verification.error
            });
        }

        const { schedule_id, learner_id } = verification.payload;

        // Verify schedule exists and is assigned to this instructor
        const scheduleResult = await query(`
            SELECT 
                s.*,
                l.full_name as learner_name,
                i.instructor_name
            FROM schedules s
            JOIN learners l ON s.learner_id = l.learner_id
            LEFT JOIN instructors i ON s.instructor_id = i.instructor_id
            WHERE s.id = $1 AND s.learner_id = $2
        `, [schedule_id, learner_id]);

        if (scheduleResult.rows.length === 0) {
            return res.status(404).json({
                status: 'error',
                message: 'Schedule not found'
            });
        }

        const schedule = scheduleResult.rows[0];

        // Check if schedule is within valid time window (±1 hour flexibility)
        const now = new Date();
        const scheduleStart = new Date(schedule.start_datetime);
        const scheduleEnd = new Date(schedule.end_datetime);
        const oneHourBefore = new Date(scheduleStart.getTime() - 60 * 60 * 1000);
        const oneHourAfter = new Date(scheduleEnd.getTime() + 60 * 60 * 1000);

        if (now < oneHourBefore || now > oneHourAfter) {
            return res.status(400).json({
                status: 'error',
                message: 'Lesson time window not valid. Please scan during scheduled time.',
                schedule_start: schedule.start_datetime,
                schedule_end: schedule.end_datetime
            });
        }

        // Check if lesson already exists for this schedule
        const existingLesson = await query(
            'SELECT * FROM lessons WHERE schedule_id = $1',
            [schedule_id]
        );

        if (existingLesson.rows.length > 0) {
            return res.status(200).json({
                status: 'success',
                message: 'Lesson already exists for this schedule',
                lesson: existingLesson.rows[0],
                schedule
            });
        }

        // Return schedule details for instructor to start lesson
        res.status(200).json({
            status: 'success',
            message: 'QR code valid. Ready to start lesson.',
            schedule
        });

    } catch (error) {
        logger.error('Error scanning QR:', error);
        res.status(500).json({
            status: 'error',
            message: 'Internal server error'
        });
    }
});

/**
 * POST /api/v1/lessons/:id/start
 * Start a lesson
 */
router.post('/:id/start', requireInstructor, async (req, res) => {
    const { id } = req.params; // This is schedule_id
    const instructorId = req.user.id;

    try {
        // Get schedule details
        const scheduleResult = await query(
            `SELECT * FROM schedules WHERE id = $1`,
            [id]
        );

        if (scheduleResult.rows.length === 0) {
            return res.status(404).json({
                status: 'error',
                message: 'Schedule not found'
            });
        }

        const schedule = scheduleResult.rows[0];

        // Get current vehicle log for instructor
        const vehicleLogResult = await query(
            `SELECT * FROM vehicle_logs 
            WHERE instructor_id = $1 
            AND end_time IS NULL 
            ORDER BY start_time DESC 
            LIMIT 1`,
            [instructorId]
        );

        const vehicleLogId = vehicleLogResult.rows.length > 0 ? vehicleLogResult.rows[0].id : null;
        const odometerStart = vehicleLogResult.rows.length > 0 ? vehicleLogResult.rows[0].odometer_start : null;

        // Create lesson
        const result = await query(`
            INSERT INTO lessons (
                schedule_id, learner_id, instructor_id, vehicle_log_id,
                start_time, odometer_start, status
            )
            VALUES ($1, $2, $3, $4, CURRENT_TIMESTAMP, $5, 'in_progress')
            RETURNING *
        `, [id, schedule.learner_id, instructorId, vehicleLogId, odometerStart]);

        // Update schedule status
        await query(
            `UPDATE schedules SET status = 'in_progress' WHERE id = $1`,
            [id]
        );

        logger.info(`Lesson started: ${result.rows[0].id}`);

        res.status(201).json({
            status: 'success',
            message: 'Lesson started successfully',
            lesson: result.rows[0]
        });

    } catch (error) {
        logger.error('Error starting lesson:', error);
        res.status(500).json({
            status: 'error',
            message: 'Internal server error'
        });
    }
});

/**
 * POST /api/v1/lessons/:id/end
 * End a lesson
 */
router.post('/:id/end', requireInstructor, async (req, res) => {
    const { id } = req.params;
    const { odometer_end, notes } = req.body;
    const instructorId = req.user.id;

    try {
        // Get lesson
        const lessonResult = await query(
            `SELECT * FROM lessons WHERE id = $1 AND instructor_id = $2`,
            [id, instructorId]
        );

        if (lessonResult.rows.length === 0) {
            return res.status(404).json({
                status: 'error',
                message: 'Lesson not found or not authorized'
            });
        }

        const lesson = lessonResult.rows[0];

        if (lesson.status === 'completed') {
            return res.status(400).json({
                status: 'error',
                message: 'Lesson already completed'
            });
        }

        // Calculate duration
        const startTime = new Date(lesson.start_time);
        const endTime = new Date();
        const durationMinutes = Math.floor((endTime - startTime) / 60000);

        // Calculate distance if odometer provided
        let distanceKm = null;
        if (odometer_end && lesson.odometer_start) {
            distanceKm = parseFloat(odometer_end) - parseFloat(lesson.odometer_start);
        }

        // Update lesson
        const result = await query(`
            UPDATE lessons 
            SET end_time = CURRENT_TIMESTAMP,
                duration_minutes = $1,
                odometer_end = $2,
                distance_km = $3,
                notes = $4,
                status = 'completed',
                synced = false
            WHERE id = $5
            RETURNING *
        `, [durationMinutes, odometer_end, distanceKm, notes, id]);

        // Update schedule status
        await query(
            `UPDATE schedules SET status = 'completed' WHERE id = $1`,
            [lesson.schedule_id]
        );

        logger.info(`Lesson completed: ${id}, duration: ${durationMinutes} min, distance: ${distanceKm}km`);

        res.status(200).json({
            status: 'success',
            message: 'Lesson completed successfully',
            lesson: result.rows[0]
        });

    } catch (error) {
        logger.error('Error ending lesson:', error);
        res.status(500).json({
            status: 'error',
            message: 'Internal server error'
        });
    }
});

/**
 * GET /api/v1/lessons
 * Get all lessons
 */
router.get('/', async (req, res) => {
    const { instructor_id, learner_id, status, limit = 50 } = req.query;

    try {
        let whereClause = 'WHERE 1=1';
        let params = [];
        let paramCount = 1;

        if (instructor_id) {
            whereClause += ` AND l.instructor_id = $${paramCount++}`;
            params.push(instructor_id);
        }

        if (learner_id) {
            whereClause += ` AND l.learner_id = $${paramCount++}`;
            params.push(learner_id);
        }

        if (status) {
            whereClause += ` AND l.status = $${paramCount++}`;
            params.push(status);
        }

        params.push(limit);

        const result = await query(`
            SELECT 
                l.*,
                s.start_datetime as scheduled_start,
                s.end_datetime as scheduled_end,
                lr.full_name as learner_name,
                i.instructor_name,
                vl.odometer_start as vehicle_odometer_start
            FROM lessons l
            JOIN schedules s ON l.schedule_id = s.id
            JOIN learners lr ON l.learner_id = lr.learner_id
            LEFT JOIN instructors i ON l.instructor_id = i.instructor_id
            LEFT JOIN vehicle_logs vl ON l.vehicle_log_id = vl.id
            ${whereClause}
            ORDER BY l.created_at DESC
            LIMIT $${paramCount}
        `, params);

        res.json({
            status: 'success',
            data: result.rows
        });

    } catch (error) {
        logger.error('Error fetching lessons:', error);
        res.status(500).json({
            status: 'error',
            message: 'Internal server error'
        });
    }
});

/**
 * GET /api/v1/lessons/instructor/:instructorId
 * Get lessons for a specific instructor
 */
router.get('/instructor/:instructorId', async (req, res) => {
    const { instructorId } = req.params;

    try {
        const result = await query(`
            SELECT 
                l.*,
                s.start_datetime,
                s.end_datetime,
                lr.full_name as learner_name
            FROM lessons l
            JOIN schedules s ON l.schedule_id = s.id
            JOIN learners lr ON l.learner_id = lr.learner_id
            WHERE l.instructor_id = $1
            ORDER BY l.start_time DESC
            LIMIT 100
        `, [instructorId]);

        res.json({
            status: 'success',
            data: result.rows
        });

    } catch (error) {
        logger.error('Error fetching instructor lessons:', error);
        res.status(500).json({
            status: 'error',
            message: 'Internal server error'
        });
    }
});

// Export helper functions for use in other routes
module.exports = router;
module.exports.generateQRData = generateQRData;
module.exports.verifyQRData = verifyQRData;


