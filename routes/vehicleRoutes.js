/**
 * Vehicle Management Routes
 * For Instructor Tablet App
 */

const express = require('express');
const router = express.Router();
const { query } = require('../db');
const logger = require('../logger');
const { verifyToken, requireInstructor, requireAdmin } = require('../middlewares/auth');
const { createAuditLog } = require('../utils/auditLogger');

// All vehicle routes require authentication
router.use(verifyToken);

/**
 * GET /api/v1/vehicles
 * Get all vehicles
 */
router.get('/', async (req, res) => {
    const { is_active } = req.query;

    try {
        let sqlQuery = 'SELECT * FROM vehicles';
        let params = [];

        if (is_active !== undefined) {
            sqlQuery += ' WHERE is_active = $1';
            params.push(is_active === 'true');
        }

        sqlQuery += ' ORDER BY code, plate_number';

        const result = await query(sqlQuery, params);

        res.status(200).json({
            status: 'success',
            vehicles: result.rows,
            count: result.rows.length
        });
    } catch (error) {
        logger.error('Error fetching vehicles:', error);
        res.status(500).json({
            status: 'error',
            message: 'Internal server error'
        });
    }
});

/**
 * GET /api/v1/vehicles/:id
 * Get vehicle by ID
 */
router.get('/:id', async (req, res) => {
    const vehicleId = req.params.id;

    try {
        const result = await query(
            'SELECT * FROM vehicles WHERE id = $1',
            [vehicleId]
        );

        if (result.rows.length === 0) {
            return res.status(404).json({
                status: 'error',
                message: 'Vehicle not found'
            });
        }

        res.status(200).json({
            status: 'success',
            vehicle: result.rows[0]
        });
    } catch (error) {
        logger.error('Error fetching vehicle:', error);
        res.status(500).json({
            status: 'error',
            message: 'Internal server error'
        });
    }
});

/**
 * POST /api/v1/vehicles
 * Create a new vehicle (admin only)
 */
router.post('/', requireAdmin, async (req, res) => {
    const { code, plate_number, current_odometer, notes } = req.body;

    // Validate required fields
    if (!code || !plate_number) {
        return res.status(400).json({
            status: 'error',
            message: 'code and plate_number are required'
        });
    }

    try {
        // Check if plate number already exists
        const existingVehicle = await query(
            'SELECT id FROM vehicles WHERE plate_number = $1',
            [plate_number]
        );

        if (existingVehicle.rows.length > 0) {
            return res.status(400).json({
                status: 'error',
                message: 'Vehicle with this plate number already exists'
            });
        }

        // Create vehicle
        const result = await query(
            `INSERT INTO vehicles (code, plate_number, current_odometer, notes, is_active)
            VALUES ($1, $2, $3, $4, true)
            RETURNING *`,
            [code, plate_number, current_odometer || 0, notes]
        );

        const vehicle = result.rows[0];

        // Create audit log
        await createAuditLog({
            user_id: req.user.id,
            user_type: req.user.role,
            action: 'vehicle_create',
            object_type: 'vehicle',
            object_id: vehicle.id,
            meta: { code, plate_number },
            ip_address: req.ip || req.connection.remoteAddress,
            user_agent: req.headers['user-agent']
        });

        logger.info(`Vehicle created: ${plate_number} (${code})`);

        res.status(201).json({
            status: 'success',
            message: 'Vehicle created successfully',
            vehicle
        });
    } catch (error) {
        logger.error('Error creating vehicle:', error);
        res.status(500).json({
            status: 'error',
            message: 'Internal server error'
        });
    }
});

/**
 * PUT /api/v1/vehicles/:id
 * Update vehicle (admin only)
 */
router.put('/:id', requireAdmin, async (req, res) => {
    const vehicleId = req.params.id;
    const { code, plate_number, current_odometer, notes, is_active } = req.body;

    try {
        // Check if vehicle exists
        const vehicleCheck = await query(
            'SELECT id FROM vehicles WHERE id = $1',
            [vehicleId]
        );

        if (vehicleCheck.rows.length === 0) {
            return res.status(404).json({
                status: 'error',
                message: 'Vehicle not found'
            });
        }

        // Build dynamic update query
        const updateFields = [];
        const values = [];
        let paramCount = 1;

        if (code !== undefined) {
            updateFields.push(`code = $${paramCount++}`);
            values.push(code);
        }
        if (plate_number !== undefined) {
            updateFields.push(`plate_number = $${paramCount++}`);
            values.push(plate_number);
        }
        if (current_odometer !== undefined) {
            updateFields.push(`current_odometer = $${paramCount++}`);
            values.push(current_odometer);
        }
        if (notes !== undefined) {
            updateFields.push(`notes = $${paramCount++}`);
            values.push(notes);
        }
        if (is_active !== undefined) {
            updateFields.push(`is_active = $${paramCount++}`);
            values.push(is_active);
        }

        if (updateFields.length === 0) {
            return res.status(400).json({
                status: 'error',
                message: 'No fields to update'
            });
        }

        values.push(vehicleId);

        const result = await query(
            `UPDATE vehicles SET ${updateFields.join(', ')}, updated_at = CURRENT_TIMESTAMP
            WHERE id = $${paramCount}
            RETURNING *`,
            values
        );

        // Create audit log
        await createAuditLog({
            user_id: req.user.id,
            user_type: req.user.role,
            action: 'vehicle_update',
            object_type: 'vehicle',
            object_id: vehicleId,
            meta: req.body,
            ip_address: req.ip || req.connection.remoteAddress,
            user_agent: req.headers['user-agent']
        });

        logger.info(`Vehicle updated: ${vehicleId}`);

        res.status(200).json({
            status: 'success',
            message: 'Vehicle updated successfully',
            vehicle: result.rows[0]
        });
    } catch (error) {
        logger.error('Error updating vehicle:', error);
        res.status(500).json({
            status: 'error',
            message: 'Internal server error'
        });
    }
});

/**
 * POST /api/v1/vehicles/:id/odometer
 * Log odometer reading
 */
router.post('/:id/odometer', requireInstructor, async (req, res) => {
    const vehicleId = req.params.id;
    const { reading, timestamp, note } = req.body;
    const instructorId = req.user.id;

    // Validate required fields
    if (reading === undefined || !timestamp) {
        return res.status(400).json({
            status: 'error',
            message: 'reading and timestamp are required'
        });
    }

    try {
        // Verify vehicle exists
        const vehicleCheck = await query(
            'SELECT id, current_odometer FROM vehicles WHERE id = $1',
            [vehicleId]
        );

        if (vehicleCheck.rows.length === 0) {
            return res.status(404).json({
                status: 'error',
                message: 'Vehicle not found'
            });
        }

        const vehicle = vehicleCheck.rows[0];

        // Validate reading is not less than current odometer
        if (parseFloat(reading) < parseFloat(vehicle.current_odometer)) {
            return res.status(400).json({
                status: 'error',
                message: 'Odometer reading cannot be less than current reading',
                current_odometer: vehicle.current_odometer
            });
        }

        // Create vehicle log
        const logResult = await query(
            `INSERT INTO vehicle_logs 
            (vehicle_id, instructor_id, timestamp, odometer_reading, note)
            VALUES ($1, $2, $3, $4, $5)
            RETURNING *`,
            [vehicleId, instructorId, timestamp, reading, note]
        );

        // Update vehicle current odometer
        await query(
            'UPDATE vehicles SET current_odometer = $1, updated_at = CURRENT_TIMESTAMP WHERE id = $2',
            [reading, vehicleId]
        );

        logger.info(`Odometer logged for vehicle ${vehicleId}: ${reading}km`);

        res.status(201).json({
            status: 'success',
            message: 'Odometer reading logged successfully',
            log: logResult.rows[0]
        });
    } catch (error) {
        logger.error('Error logging odometer:', error);
        res.status(500).json({
            status: 'error',
            message: 'Internal server error'
        });
    }
});

/**
 * GET /api/v1/vehicles/:id/logs
 * Get odometer logs for a vehicle
 */
router.get('/:id/logs', async (req, res) => {
    const vehicleId = req.params.id;
    const { from, to, limit = 50 } = req.query;

    try {
        let whereClause = 'WHERE vehicle_id = $1';
        let params = [vehicleId];
        let paramCount = 2;

        if (from) {
            whereClause += ` AND timestamp >= $${paramCount++}`;
            params.push(from);
        }

        if (to) {
            whereClause += ` AND timestamp <= $${paramCount++}`;
            params.push(to);
        }

        params.push(limit);

        const result = await query(
            `SELECT vl.*, i.instructor_name, s.learner_id
            FROM vehicle_logs vl
            LEFT JOIN instructors i ON vl.instructor_id = i.instructor_id
            LEFT JOIN sessions s ON vl.session_id = s.id
            ${whereClause}
            ORDER BY timestamp DESC
            LIMIT $${paramCount}`,
            params
        );

        res.status(200).json({
            status: 'success',
            logs: result.rows,
            count: result.rows.length
        });
    } catch (error) {
        logger.error('Error fetching vehicle logs:', error);
        res.status(500).json({
            status: 'error',
            message: 'Internal server error'
        });
    }
});

/**
 * GET /api/v1/vehicles/:id/sessions
 * Get sessions for a vehicle
 */
router.get('/:id/sessions', async (req, res) => {
    const vehicleId = req.params.id;
    const { limit = 50 } = req.query;

    try {
        const result = await query(
            `SELECT s.*, 
                    l.full_name as learner_name,
                    i.instructor_name
            FROM sessions s
            LEFT JOIN learners l ON s.learner_id = l.learner_id
            LEFT JOIN instructors i ON s.instructor_id = i.instructor_id
            WHERE s.vehicle_id = $1
            ORDER BY s.start_time DESC
            LIMIT $2`,
            [vehicleId, limit]
        );

        res.status(200).json({
            status: 'success',
            sessions: result.rows,
            count: result.rows.length
        });
    } catch (error) {
        logger.error('Error fetching vehicle sessions:', error);
        res.status(500).json({
            status: 'error',
            message: 'Internal server error'
        });
    }
});

/**
 * POST /api/v1/vehicles/checkout
 * Check out a vehicle (instructor starts their shift)
 */
router.post('/checkout', requireInstructor, async (req, res) => {
    const { vehicle_id, odometer_start } = req.body;
    const instructorId = req.user.id;

    if (!vehicle_id || odometer_start === undefined) {
        return res.status(400).json({
            status: 'error',
            message: 'vehicle_id and odometer_start are required'
        });
    }

    try {
        // Check if vehicle exists and is available
        const vehicleCheck = await query(
            `SELECT id, plate_number, current_odometer, status 
            FROM vehicles WHERE id = $1`,
            [vehicle_id]
        );

        if (vehicleCheck.rows.length === 0) {
            return res.status(404).json({
                status: 'error',
                message: 'Vehicle not found'
            });
        }

        const vehicle = vehicleCheck.rows[0];

        if (vehicle.status === 'in_use') {
            return res.status(400).json({
                status: 'error',
                message: 'Vehicle is already checked out'
            });
        }

        // Validate odometer reading
        if (parseFloat(odometer_start) < parseFloat(vehicle.current_odometer)) {
            return res.status(400).json({
                status: 'error',
                message: 'Odometer start cannot be less than current odometer',
                current_odometer: vehicle.current_odometer
            });
        }

        // Create vehicle log for checkout
        const logResult = await query(`
            INSERT INTO vehicle_logs (
                vehicle_id, instructor_id, start_time, odometer_start
            )
            VALUES ($1, $2, CURRENT_TIMESTAMP, $3)
            RETURNING *
        `, [vehicle_id, instructorId, odometer_start]);

        // Update vehicle status to in_use
        await query(
            `UPDATE vehicles 
            SET status = 'in_use', current_odometer = $1, updated_at = CURRENT_TIMESTAMP 
            WHERE id = $2`,
            [odometer_start, vehicle_id]
        );

        logger.info(`Vehicle checked out: ${vehicle.plate_number} by instructor ${instructorId}`);

        res.status(201).json({
            status: 'success',
            message: 'Vehicle checked out successfully',
            vehicleLog: logResult.rows[0]
        });
    } catch (error) {
        logger.error('Error checking out vehicle:', error);
        res.status(500).json({
            status: 'error',
            message: 'Internal server error'
        });
    }
});

/**
 * POST /api/v1/vehicles/checkin
 * Check in a vehicle (instructor ends their shift)
 */
router.post('/checkin', requireInstructor, async (req, res) => {
    const { vehicle_log_id, odometer_end, notes } = req.body;
    const instructorId = req.user.id;

    if (!vehicle_log_id || odometer_end === undefined) {
        return res.status(400).json({
            status: 'error',
            message: 'vehicle_log_id and odometer_end are required'
        });
    }

    try {
        // Get vehicle log
        const logCheck = await query(
            `SELECT vl.*, v.plate_number
            FROM vehicle_logs vl
            JOIN vehicles v ON vl.vehicle_id = v.id
            WHERE vl.id = $1 AND vl.instructor_id = $2`,
            [vehicle_log_id, instructorId]
        );

        if (logCheck.rows.length === 0) {
            return res.status(404).json({
                status: 'error',
                message: 'Vehicle log not found or not authorized'
            });
        }

        const log = logCheck.rows[0];

        if (log.end_time) {
            return res.status(400).json({
                status: 'error',
                message: 'Vehicle already checked in'
            });
        }

        // Validate odometer
        if (parseFloat(odometer_end) < parseFloat(log.odometer_start)) {
            return res.status(400).json({
                status: 'error',
                message: 'Odometer end cannot be less than odometer start',
                odometer_start: log.odometer_start
            });
        }

        const distanceKm = parseFloat(odometer_end) - parseFloat(log.odometer_start);

        // Update vehicle log
        const logResult = await query(`
            UPDATE vehicle_logs 
            SET end_time = CURRENT_TIMESTAMP,
                odometer_end = $1,
                distance_km = $2,
                notes = $3,
                updated_at = CURRENT_TIMESTAMP
            WHERE id = $4
            RETURNING *
        `, [odometer_end, distanceKm, notes, vehicle_log_id]);

        // Update vehicle status back to available
        await query(
            `UPDATE vehicles 
            SET status = 'available', current_odometer = $1, updated_at = CURRENT_TIMESTAMP 
            WHERE id = $2`,
            [odometer_end, log.vehicle_id]
        );

        logger.info(`Vehicle checked in: ${log.plate_number}, distance: ${distanceKm}km`);

        res.status(200).json({
            status: 'success',
            message: 'Vehicle checked in successfully',
            vehicleLog: logResult.rows[0]
        });
    } catch (error) {
        logger.error('Error checking in vehicle:', error);
        res.status(500).json({
            status: 'error',
            message: 'Internal server error'
        });
    }
});

/**
 * DELETE /api/v1/vehicles/:id
 * Delete vehicle (admin only - soft delete by setting is_active to false)
 */
router.delete('/:id', requireAdmin, async (req, res) => {
    const vehicleId = req.params.id;

    try {
        // Check if vehicle has active sessions
        const activeSessionCheck = await query(
            `SELECT COUNT(*) as count FROM sessions 
            WHERE vehicle_id = $1 AND status IN ('started', 'paused')`,
            [vehicleId]
        );

        if (parseInt(activeSessionCheck.rows[0].count) > 0) {
            return res.status(400).json({
                status: 'error',
                message: 'Cannot delete vehicle with active sessions'
            });
        }

        // Soft delete
        const result = await query(
            'UPDATE vehicles SET is_active = false, updated_at = CURRENT_TIMESTAMP WHERE id = $1 RETURNING *',
            [vehicleId]
        );

        if (result.rows.length === 0) {
            return res.status(404).json({
                status: 'error',
                message: 'Vehicle not found'
            });
        }

        // Create audit log
        await createAuditLog({
            user_id: req.user.id,
            user_type: req.user.role,
            action: 'vehicle_delete',
            object_type: 'vehicle',
            object_id: vehicleId,
            meta: {},
            ip_address: req.ip || req.connection.remoteAddress,
            user_agent: req.headers['user-agent']
        });

        logger.info(`Vehicle deactivated: ${vehicleId}`);

        res.status(200).json({
            status: 'success',
            message: 'Vehicle deactivated successfully'
        });
    } catch (error) {
        logger.error('Error deleting vehicle:', error);
        res.status(500).json({
            status: 'error',
            message: 'Internal server error'
        });
    }
});

module.exports = router;

