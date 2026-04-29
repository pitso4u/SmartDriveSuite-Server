/**
 * Sync Routes for Offline Support
 * For Instructor Tablet App
 */

const express = require('express');
const router = express.Router();
const { query } = require('../db');
const logger = require('../logger');
const { verifyToken, requireInstructor } = require('../middlewares/auth');

// All sync routes require authentication
router.use(verifyToken);
router.use(requireInstructor);

/**
 * POST /api/v1/sync/push
 * Push local changes from device to server
 * Handles sessions, vehicle logs, and other offline data
 */
router.post('/push', async (req, res) => {
    const { sessions = [], vehicleLogs = [], deviceId, deviceInfo } = req.body;
    const instructorId = req.user.id;

    const results = {
        sessions: { created: 0, updated: 0, failed: 0, errors: [] },
        vehicleLogs: { created: 0, failed: 0, errors: [] },
        mappings: [] // Client ID to Server ID mappings
    };

    try {
        // Process sessions
        for (const sessionData of sessions) {
            try {
                const {
                    clientId,
                    learnerId,
                    vehicleId,
                    startTime,
                    endTime,
                    startKm,
                    endKm,
                    totalKm,
                    totalTime,
                    status,
                    notes,
                    activityLog
                } = sessionData;

                // Check if session already exists (by client_id)
                const existingSession = await query(
                    'SELECT id FROM sessions WHERE client_id = $1 AND instructor_id = $2',
                    [clientId, instructorId]
                );

                let sessionId;

                if (existingSession.rows.length > 0) {
                    // Update existing session
                    const updateResult = await query(
                        `UPDATE sessions 
                        SET end_time = $1, end_km = $2, total_km = $3, total_time = $4,
                            status = $5, notes = $6, activity_log = $7, 
                            synced_at = CURRENT_TIMESTAMP, updated_at = CURRENT_TIMESTAMP
                        WHERE client_id = $8 AND instructor_id = $9
                        RETURNING id`,
                        [endTime, endKm, totalKm, totalTime, status, notes, 
                         JSON.stringify(activityLog || []), clientId, instructorId]
                    );
                    sessionId = updateResult.rows[0].id;
                    results.sessions.updated++;
                } else {
                    // Create new session
                    const insertResult = await query(
                        `INSERT INTO sessions 
                        (learner_id, instructor_id, vehicle_id, start_time, end_time, 
                         start_km, end_km, total_km, total_time, status, notes, 
                         activity_log, client_id, device_id, synced_at)
                        VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, CURRENT_TIMESTAMP)
                        RETURNING id`,
                        [learnerId, instructorId, vehicleId, startTime, endTime,
                         startKm, endKm, totalKm, totalTime, status, notes,
                         JSON.stringify(activityLog || []), clientId, deviceId]
                    );
                    sessionId = insertResult.rows[0].id;
                    results.sessions.created++;

                    // Update learner totals if session is completed
                    if (status === 'completed' && totalKm && totalTime) {
                        const hours = parseFloat(totalTime) || 0;
                        await query(
                            `UPDATE learners 
                            SET total_km = COALESCE(total_km, 0) + $1,
                                total_hours = COALESCE(total_hours, 0) + $2
                            WHERE learner_id = $3`,
                            [totalKm, hours, learnerId]
                        );
                    }

                    // Update vehicle odometer if session is completed
                    if (status === 'completed' && endKm) {
                        await query(
                            'UPDATE vehicles SET current_odometer = $1, updated_at = CURRENT_TIMESTAMP WHERE id = $2',
                            [endKm, vehicleId]
                        );
                    }
                }

                // Store client-to-server ID mapping
                results.mappings.push({
                    clientId,
                    serverId: sessionId,
                    type: 'session'
                });

            } catch (error) {
                logger.error('Error syncing session:', error);
                results.sessions.failed++;
                results.sessions.errors.push({
                    clientId: sessionData.clientId,
                    error: error.message
                });
            }
        }

        // Process vehicle logs
        for (const logData of vehicleLogs) {
            try {
                const { vehicleId, timestamp, odometerReading, note, sessionClientId } = logData;

                // Find session server ID if sessionClientId provided
                let sessionId = null;
                if (sessionClientId) {
                    const mapping = results.mappings.find(
                        m => m.clientId === sessionClientId && m.type === 'session'
                    );
                    sessionId = mapping ? mapping.serverId : null;
                }

                await query(
                    `INSERT INTO vehicle_logs 
                    (vehicle_id, instructor_id, session_id, timestamp, odometer_reading, note)
                    VALUES ($1, $2, $3, $4, $5, $6)`,
                    [vehicleId, instructorId, sessionId, timestamp, odometerReading, note]
                );

                results.vehicleLogs.created++;
            } catch (error) {
                logger.error('Error syncing vehicle log:', error);
                results.vehicleLogs.failed++;
                results.vehicleLogs.errors.push({
                    vehicleId: logData.vehicleId,
                    error: error.message
                });
            }
        }

        // Update device last active time
        if (deviceId && deviceInfo) {
            await query(
                `INSERT INTO devices 
                (user_id, user_type, device_token, device_type, device_name, app_version, os_version, last_active_at)
                VALUES ($1, 'instructor', $2, $3, $4, $5, $6, CURRENT_TIMESTAMP)
                ON CONFLICT (user_id, user_type, device_token) 
                DO UPDATE SET last_active_at = CURRENT_TIMESTAMP, 
                              app_version = EXCLUDED.app_version,
                              os_version = EXCLUDED.os_version,
                              is_active = true`,
                [instructorId, deviceId, deviceInfo.type, deviceInfo.name, 
                 deviceInfo.appVersion, deviceInfo.osVersion]
            );
        }

        logger.info(`Sync push completed for instructor ${instructorId}: ${results.sessions.created} sessions created, ${results.sessions.updated} updated`);

        res.status(200).json({
            status: 'success',
            message: 'Sync completed successfully',
            results,
            syncTimestamp: new Date().toISOString()
        });

    } catch (error) {
        logger.error('Error in sync push:', error);
        res.status(500).json({
            status: 'error',
            message: 'Sync failed',
            results
        });
    }
});

/**
 * GET /api/v1/sync/pull
 * Pull changes from server since last sync
 */
router.get('/pull', async (req, res) => {
    const { since } = req.query;
    const instructorId = req.user.id;

    try {
        const sinceDate = since ? new Date(since) : new Date(Date.now() - 30 * 24 * 60 * 60 * 1000); // Default: last 30 days

        // Fetch updated sessions
        const sessionsResult = await query(
            `SELECT s.*, 
                    l.full_name as learner_name, l.qr_code as learner_qr,
                    v.code as vehicle_code, v.plate_number as vehicle_plate
            FROM sessions s
            LEFT JOIN learners l ON s.learner_id = l.learner_id
            LEFT JOIN vehicles v ON s.vehicle_id = v.id
            WHERE s.instructor_id = $1 
            AND (s.updated_at > $2 OR s.created_at > $2)
            ORDER BY s.updated_at DESC
            LIMIT 500`,
            [instructorId, sinceDate]
        );

        // Fetch active learners with QR codes
        const learnersResult = await query(
            `SELECT learner_id, full_name, email, contact_number, qr_code, 
                    total_hours, total_km, package_type, status
            FROM learners
            WHERE status = 'Active' OR (updated_at > $1 OR created_at > $1)
            ORDER BY full_name`,
            [sinceDate]
        );

        // Fetch active vehicles
        const vehiclesResult = await query(
            `SELECT * FROM vehicles
            WHERE is_active = true OR (updated_at > $1 OR created_at > $1)
            ORDER BY code, plate_number`,
            [sinceDate]
        );

        // Fetch notifications for instructor
        const notificationsResult = await query(
            `SELECT * FROM notifications
            WHERE recipient_type = 'instructor' 
            AND recipient_id = $1
            AND created_at > $2
            AND status != 'read'
            ORDER BY created_at DESC
            LIMIT 50`,
            [instructorId, sinceDate]
        );

        logger.info(`Sync pull completed for instructor ${instructorId}: ${sessionsResult.rows.length} sessions, ${learnersResult.rows.length} learners`);

        res.status(200).json({
            status: 'success',
            data: {
                sessions: sessionsResult.rows,
                learners: learnersResult.rows,
                vehicles: vehiclesResult.rows,
                notifications: notificationsResult.rows
            },
            syncTimestamp: new Date().toISOString(),
            since: sinceDate.toISOString()
        });

    } catch (error) {
        logger.error('Error in sync pull:', error);
        res.status(500).json({
            status: 'error',
            message: 'Sync pull failed'
        });
    }
});

/**
 * GET /api/v1/sync/status
 * Get sync status and statistics
 */
router.get('/status', async (req, res) => {
    const instructorId = req.user.id;

    try {
        // Get unsynced sessions count (sessions created on server but not yet acknowledged by client)
        const unsyncedSessions = await query(
            `SELECT COUNT(*) as count FROM sessions 
            WHERE instructor_id = $1 AND synced_at IS NULL`,
            [instructorId]
        );

        // Get active session
        const activeSession = await query(
            `SELECT s.id, s.learner_id, s.vehicle_id, s.start_time, s.status,
                    l.full_name as learner_name,
                    v.code as vehicle_code, v.plate_number as vehicle_plate
            FROM sessions s
            LEFT JOIN learners l ON s.learner_id = l.learner_id
            LEFT JOIN vehicles v ON s.vehicle_id = v.id
            WHERE s.instructor_id = $1 AND s.status IN ('started', 'paused')
            LIMIT 1`,
            [instructorId]
        );

        // Get recent sync info from device
        const lastSync = await query(
            `SELECT last_active_at, device_name, app_version 
            FROM devices 
            WHERE user_id = $1 AND user_type = 'instructor' AND is_active = true
            ORDER BY last_active_at DESC
            LIMIT 1`,
            [instructorId]
        );

        res.status(200).json({
            status: 'success',
            syncStatus: {
                unsyncedCount: parseInt(unsyncedSessions.rows[0].count),
                activeSession: activeSession.rows.length > 0 ? activeSession.rows[0] : null,
                lastSync: lastSync.rows.length > 0 ? lastSync.rows[0].last_active_at : null,
                deviceInfo: lastSync.rows.length > 0 ? {
                    name: lastSync.rows[0].device_name,
                    appVersion: lastSync.rows[0].app_version
                } : null
            }
        });

    } catch (error) {
        logger.error('Error fetching sync status:', error);
        res.status(500).json({
            status: 'error',
            message: 'Failed to fetch sync status'
        });
    }
});

module.exports = router;

