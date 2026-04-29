/**
 * Session Management Routes
 * For Instructor Tablet App - Lesson tracking
 */

const express = require('express');
const router = express.Router();
const { query } = require('../db');
const logger = require('../logger');
const { verifyToken, requireInstructor } = require('../middlewares/auth');
const { createAuditLog } = require('../utils/auditLogger');

// All session routes require authentication
router.use(verifyToken);
router.use(requireInstructor);

/**
 * POST /api/v1/sessions/start
 * Start a new lesson session
 */
router.post('/start', async (req, res) => {
    const {
        learnerId,
        vehicleId,
        startKm,
        startTime,
        clientId,
        deviceId
    } = req.body;

    const instructorId = req.user.id;

    // Validate required fields
    if (!learnerId || !vehicleId || startKm === undefined || !startTime) {
        return res.status(400).json({
            status: 'error',
            message: 'learnerId, vehicleId, startKm, and startTime are required'
        });
    }

    try {
        // Verify learner exists
        const learnerResult = await query(
            'SELECT learner_id, full_name FROM learners WHERE learner_id = $1',
            [learnerId]
        );

        if (learnerResult.rows.length === 0) {
            return res.status(404).json({
                status: 'error',
                message: 'Learner not found'
            });
        }

        // Verify vehicle exists
        const vehicleResult = await query(
            'SELECT id, code, plate_number FROM vehicles WHERE id = $1 AND is_active = true',
            [vehicleId]
        );

        if (vehicleResult.rows.length === 0) {
            return res.status(404).json({
                status: 'error',
                message: 'Vehicle not found or inactive'
            });
        }

        // Check if instructor has an active session
        const activeSessionCheck = await query(
            `SELECT id FROM sessions 
            WHERE instructor_id = $1 AND status IN ('started', 'paused')
            LIMIT 1`,
            [instructorId]
        );

        if (activeSessionCheck.rows.length > 0) {
            return res.status(400).json({
                status: 'error',
                message: 'You have an active session. Please end it before starting a new one.',
                activeSessionId: activeSessionCheck.rows[0].id
            });
        }

        // Create session
        const sessionResult = await query(
            `INSERT INTO sessions 
            (learner_id, instructor_id, vehicle_id, start_time, start_km, status, client_id, device_id, activity_log)
            VALUES ($1, $2, $3, $4, $5, 'started', $6, $7, '[]'::jsonb)
            RETURNING *`,
            [learnerId, instructorId, vehicleId, startTime, startKm, clientId, deviceId]
        );

        const session = sessionResult.rows[0];

        // Log vehicle odometer
        await query(
            `INSERT INTO vehicle_logs 
            (vehicle_id, instructor_id, session_id, timestamp, odometer_reading, note)
            VALUES ($1, $2, $3, $4, $5, 'Session started')`,
            [vehicleId, instructorId, session.id, startTime, startKm]
        );

        // Create audit log
        await createAuditLog({
            user_id: instructorId,
            user_type: 'instructor',
            action: 'session_start',
            object_type: 'session',
            object_id: session.id,
            meta: { learnerId, vehicleId, startKm },
            ip_address: req.ip || req.connection.remoteAddress,
            user_agent: req.headers['user-agent']
        });

        logger.info(`Session started: ${session.id} by instructor ${instructorId} for learner ${learnerId}`);

        res.status(201).json({
            status: 'success',
            message: 'Session started successfully',
            session: {
                id: session.id,
                learnerId: session.learner_id,
                instructorId: session.instructor_id,
                vehicleId: session.vehicle_id,
                startTime: session.start_time,
                startKm: session.start_km,
                status: session.status,
                clientId: session.client_id
            }
        });
    } catch (error) {
        logger.error('Error starting session:', error);
        res.status(500).json({
            status: 'error',
            message: 'Internal server error'
        });
    }
});

/**
 * POST /api/v1/sessions/end
 * End a lesson session
 */
router.post('/end', async (req, res) => {
    const {
        sessionId,
        endKm,
        endTime,
        notes,
        activityLog
    } = req.body;

    const instructorId = req.user.id;

    // Validate required fields
    if (!sessionId || endKm === undefined || !endTime) {
        return res.status(400).json({
            status: 'error',
            message: 'sessionId, endKm, and endTime are required'
        });
    }

    try {
        // Get session
        const sessionResult = await query(
            'SELECT * FROM sessions WHERE id = $1 AND instructor_id = $2',
            [sessionId, instructorId]
        );

        if (sessionResult.rows.length === 0) {
            return res.status(404).json({
                status: 'error',
                message: 'Session not found or you do not have permission to end it'
            });
        }

        const session = sessionResult.rows[0];

        if (session.status === 'completed' || session.status === 'cancelled') {
            return res.status(400).json({
                status: 'error',
                message: 'Session is already ended'
            });
        }

        // Calculate totals
        const totalKm = parseFloat(endKm) - parseFloat(session.start_km);
        
        if (totalKm < 0) {
            return res.status(400).json({
                status: 'error',
                message: 'End odometer cannot be less than start odometer'
            });
        }

        // Calculate time difference
        const startDate = new Date(session.start_time);
        const endDate = new Date(endTime);
        const timeDiffMs = endDate - startDate;
        const totalHours = timeDiffMs / (1000 * 60 * 60);

        // Update session
        const updateResult = await query(
            `UPDATE sessions 
            SET end_time = $1, end_km = $2, total_km = $3, total_time = $4, 
                notes = $5, activity_log = $6, status = 'completed', updated_at = CURRENT_TIMESTAMP
            WHERE id = $7
            RETURNING *`,
            [endTime, endKm, totalKm, `${totalHours} hours`, notes, JSON.stringify(activityLog || []), sessionId]
        );

        const updatedSession = updateResult.rows[0];

        // Log vehicle odometer
        await query(
            `INSERT INTO vehicle_logs 
            (vehicle_id, instructor_id, session_id, timestamp, odometer_reading, note)
            VALUES ($1, $2, $3, $4, $5, 'Session ended')`,
            [session.vehicle_id, instructorId, sessionId, endTime, endKm]
        );

        // Update vehicle current odometer
        await query(
            'UPDATE vehicles SET current_odometer = $1, updated_at = CURRENT_TIMESTAMP WHERE id = $2',
            [endKm, session.vehicle_id]
        );

        // Update learner totals
        await query(
            `UPDATE learners 
            SET total_km = COALESCE(total_km, 0) + $1, 
                total_hours = COALESCE(total_hours, 0) + $2
            WHERE learner_id = $3`,
            [totalKm, totalHours, session.learner_id]
        );

        // Create audit log
        await createAuditLog({
            user_id: instructorId,
            user_type: 'instructor',
            action: 'session_end',
            object_type: 'session',
            object_id: sessionId,
            meta: { endKm, totalKm, totalHours },
            ip_address: req.ip || req.connection.remoteAddress,
            user_agent: req.headers['user-agent']
        });

        logger.info(`Session ended: ${sessionId} - Total: ${totalKm}km, ${totalHours}hrs`);

        res.status(200).json({
            status: 'success',
            message: 'Session ended successfully',
            session: {
                id: updatedSession.id,
                learnerId: updatedSession.learner_id,
                instructorId: updatedSession.instructor_id,
                vehicleId: updatedSession.vehicle_id,
                startTime: updatedSession.start_time,
                endTime: updatedSession.end_time,
                startKm: updatedSession.start_km,
                endKm: updatedSession.end_km,
                totalKm: updatedSession.total_km,
                totalTime: updatedSession.total_time,
                status: updatedSession.status,
                notes: updatedSession.notes
            }
        });
    } catch (error) {
        logger.error('Error ending session:', error);
        res.status(500).json({
            status: 'error',
            message: 'Internal server error'
        });
    }
});

/**
 * POST /api/v1/sessions/pause
 * Pause a session
 */
router.post('/pause', async (req, res) => {
    const { sessionId, pauseTime } = req.body;
    const instructorId = req.user.id;

    if (!sessionId || !pauseTime) {
        return res.status(400).json({
            status: 'error',
            message: 'sessionId and pauseTime are required'
        });
    }

    try {
        // Get session
        const sessionResult = await query(
            'SELECT * FROM sessions WHERE id = $1 AND instructor_id = $2',
            [sessionId, instructorId]
        );

        if (sessionResult.rows.length === 0) {
            return res.status(404).json({
                status: 'error',
                message: 'Session not found'
            });
        }

        const session = sessionResult.rows[0];

        if (session.status !== 'started') {
            return res.status(400).json({
                status: 'error',
                message: 'Only active sessions can be paused'
            });
        }

        // Update session status and activity log
        const activityLog = session.activity_log || [];
        activityLog.push({
            type: 'pause',
            timestamp: pauseTime
        });

        await query(
            `UPDATE sessions 
            SET status = 'paused', activity_log = $1, updated_at = CURRENT_TIMESTAMP 
            WHERE id = $2`,
            [JSON.stringify(activityLog), sessionId]
        );

        logger.info(`Session paused: ${sessionId}`);

        res.status(200).json({
            status: 'success',
            message: 'Session paused successfully',
            sessionId
        });
    } catch (error) {
        logger.error('Error pausing session:', error);
        res.status(500).json({
            status: 'error',
            message: 'Internal server error'
        });
    }
});

/**
 * POST /api/v1/sessions/resume
 * Resume a paused session
 */
router.post('/resume', async (req, res) => {
    const { sessionId, resumeTime } = req.body;
    const instructorId = req.user.id;

    if (!sessionId || !resumeTime) {
        return res.status(400).json({
            status: 'error',
            message: 'sessionId and resumeTime are required'
        });
    }

    try {
        const sessionResult = await query(
            'SELECT * FROM sessions WHERE id = $1 AND instructor_id = $2',
            [sessionId, instructorId]
        );

        if (sessionResult.rows.length === 0) {
            return res.status(404).json({
                status: 'error',
                message: 'Session not found'
            });
        }

        const session = sessionResult.rows[0];

        if (session.status !== 'paused') {
            return res.status(400).json({
                status: 'error',
                message: 'Only paused sessions can be resumed'
            });
        }

        // Update session status and activity log
        const activityLog = session.activity_log || [];
        activityLog.push({
            type: 'resume',
            timestamp: resumeTime
        });

        await query(
            `UPDATE sessions 
            SET status = 'started', activity_log = $1, updated_at = CURRENT_TIMESTAMP 
            WHERE id = $2`,
            [JSON.stringify(activityLog), sessionId]
        );

        logger.info(`Session resumed: ${sessionId}`);

        res.status(200).json({
            status: 'success',
            message: 'Session resumed successfully',
            sessionId
        });
    } catch (error) {
        logger.error('Error resuming session:', error);
        res.status(500).json({
            status: 'error',
            message: 'Internal server error'
        });
    }
});

/**
 * GET /api/v1/sessions/:id
 * Get session details
 */
router.get('/:id', async (req, res) => {
    const sessionId = req.params.id;
    const instructorId = req.user.id;

    try {
        const result = await query(
            `SELECT s.*, 
                    l.full_name as learner_name, l.email as learner_email,
                    v.code as vehicle_code, v.plate_number as vehicle_plate,
                    i.instructor_name
            FROM sessions s
            LEFT JOIN learners l ON s.learner_id = l.learner_id
            LEFT JOIN vehicles v ON s.vehicle_id = v.id
            LEFT JOIN instructors i ON s.instructor_id = i.instructor_id
            WHERE s.id = $1 AND (s.instructor_id = $2 OR $3 = 'admin')`,
            [sessionId, instructorId, req.user.role]
        );

        if (result.rows.length === 0) {
            return res.status(404).json({
                status: 'error',
                message: 'Session not found'
            });
        }

        res.status(200).json({
            status: 'success',
            session: result.rows[0]
        });
    } catch (error) {
        logger.error('Error fetching session:', error);
        res.status(500).json({
            status: 'error',
            message: 'Internal server error'
        });
    }
});

/**
 * GET /api/v1/sessions/instructor/:instructorId
 * Get sessions for an instructor
 */
router.get('/instructor/:instructorId', async (req, res) => {
    const instructorId = req.params.instructorId;
    const { from, to, status } = req.query;

    // Instructors can only view their own sessions unless admin
    if (req.user.role !== 'admin' && req.user.id !== parseInt(instructorId)) {
        return res.status(403).json({
            status: 'error',
            message: 'You do not have permission to view these sessions'
        });
    }

    try {
        let whereClause = 'WHERE s.instructor_id = $1';
        let params = [instructorId];
        let paramCount = 2;

        if (from) {
            whereClause += ` AND s.start_time >= $${paramCount++}`;
            params.push(from);
        }

        if (to) {
            whereClause += ` AND s.start_time <= $${paramCount++}`;
            params.push(to);
        }

        if (status) {
            whereClause += ` AND s.status = $${paramCount++}`;
            params.push(status);
        }

        const result = await query(
            `SELECT s.*, 
                    l.full_name as learner_name,
                    v.code as vehicle_code, v.plate_number as vehicle_plate
            FROM sessions s
            LEFT JOIN learners l ON s.learner_id = l.learner_id
            LEFT JOIN vehicles v ON s.vehicle_id = v.id
            ${whereClause}
            ORDER BY s.start_time DESC
            LIMIT 100`,
            params
        );

        res.status(200).json({
            status: 'success',
            sessions: result.rows,
            count: result.rows.length
        });
    } catch (error) {
        logger.error('Error fetching instructor sessions:', error);
        res.status(500).json({
            status: 'error',
            message: 'Internal server error'
        });
    }
});

module.exports = router;

