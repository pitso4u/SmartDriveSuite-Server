const express = require('express');
const router = express.Router();
const db = require('../db');
const logger = require('../logger');

// Get all daily vehicle logs
router.get('/', async (req, res) => {
  try {
    const result = await db.query(`
      SELECT dvl.*, v.registration_number, v.vehicle_code
      FROM daily_vehicle_logs dvl
      LEFT JOIN vehicles v ON dvl.vehicle_id = v.vehicle_id
      ORDER BY dvl.log_id DESC
    `);
    res.json({
      success: true,
      data: result.rows
    });
  } catch (error) {
    logger.error('Error fetching daily vehicle logs:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch daily vehicle logs',
      error: error.message
    });
  }
});

// Get daily vehicle log by ID
router.get('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const result = await db.query(`
      SELECT dvl.*, v.registration_number, v.vehicle_code
      FROM daily_vehicle_logs dvl
      LEFT JOIN vehicles v ON dvl.vehicle_id = v.vehicle_id
      WHERE dvl.log_id = $1
    `, [id]);
    
    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Daily vehicle log not found'
      });
    }
    
    res.json({
      success: true,
      data: result.rows[0]
    });
  } catch (error) {
    logger.error('Error fetching daily vehicle log:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch daily vehicle log',
      error: error.message
    });
  }
});

// Get daily vehicle logs by date
router.get('/date/:date', async (req, res) => {
  try {
    const { date } = req.params;
    const result = await db.query(`
      SELECT dvl.*, v.registration_number, v.vehicle_code
      FROM daily_vehicle_logs dvl
      LEFT JOIN vehicles v ON dvl.vehicle_id = v.vehicle_id
      WHERE dvl.log_date = $1
      ORDER BY dvl.log_id DESC
    `, [date]);
    
    res.json({
      success: true,
      data: result.rows
    });
  } catch (error) {
    logger.error('Error fetching daily vehicle logs by date:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch daily vehicle logs by date',
      error: error.message
    });
  }
});

// Get daily vehicle logs by vehicle
router.get('/vehicle/:vehicleId', async (req, res) => {
  try {
    const { vehicleId } = req.params;
    const result = await db.query(`
      SELECT dvl.*, v.registration_number, v.vehicle_code
      FROM daily_vehicle_logs dvl
      LEFT JOIN vehicles v ON dvl.vehicle_id = v.vehicle_id
      WHERE dvl.vehicle_id = $1
      ORDER BY dvl.log_date DESC
    `, [vehicleId]);
    
    res.json({
      success: true,
      data: result.rows
    });
  } catch (error) {
    logger.error('Error fetching daily vehicle logs by vehicle:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch daily vehicle logs by vehicle',
      error: error.message
    });
  }
});

// Create new daily vehicle log
router.post('/', async (req, res) => {
  try {
    const {
      vehicle_id,
      log_date,
      opening_km,
      recorded_by,
      notes
    } = req.body;

    const result = await db.query(
      `INSERT INTO daily_vehicle_logs (vehicle_id, log_date, opening_km, recorded_by, notes)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING *`,
      [vehicle_id, log_date, opening_km, recorded_by, notes]
    );

    res.status(201).json({
      success: true,
      data: result.rows[0],
      message: 'Daily vehicle log created successfully'
    });
  } catch (error) {
    logger.error('Error creating daily vehicle log:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to create daily vehicle log',
      error: error.message
    });
  }
});

// Update daily vehicle log
router.put('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const {
      vehicle_id,
      log_date,
      opening_km,
      closing_km,
      recorded_by,
      notes,
      status
    } = req.body;

    const result = await db.query(
      `UPDATE daily_vehicle_logs 
       SET vehicle_id = $1, log_date = $2, opening_km = $3, closing_km = $4,
           recorded_by = $5, notes = $6, status = $7, closed_at = CASE WHEN $7 = 'Closed' THEN CURRENT_TIMESTAMP ELSE closed_at END
       WHERE log_id = $8
       RETURNING *`,
      [vehicle_id, log_date, opening_km, closing_km, recorded_by, notes, status, id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Daily vehicle log not found'
      });
    }

    res.json({
      success: true,
      data: result.rows[0],
      message: 'Daily vehicle log updated successfully'
    });
  } catch (error) {
    logger.error('Error updating daily vehicle log:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to update daily vehicle log',
      error: error.message
    });
  }
});

// Delete daily vehicle log
router.delete('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const result = await db.query('DELETE FROM daily_vehicle_logs WHERE log_id = $1 RETURNING *', [id]);

    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Daily vehicle log not found'
      });
    }

    res.json({
      success: true,
      message: 'Daily vehicle log deleted successfully'
    });
  } catch (error) {
    logger.error('Error deleting daily vehicle log:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to delete daily vehicle log',
      error: error.message
    });
  }
});

// Close daily vehicle log
router.patch('/:id/close', async (req, res) => {
  try {
    const { id } = req.params;
    const { closing_km, notes } = req.body;

    const result = await db.query(
      `UPDATE daily_vehicle_logs 
       SET closing_km = $1, notes = $2, status = 'Closed', closed_at = CURRENT_TIMESTAMP
       WHERE log_id = $3
       RETURNING *`,
      [closing_km, notes, id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Daily vehicle log not found'
      });
    }

    res.json({
      success: true,
      data: result.rows[0],
      message: 'Daily vehicle log closed successfully'
    });
  } catch (error) {
    logger.error('Error closing daily vehicle log:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to close daily vehicle log',
      error: error.message
    });
  }
});

module.exports = router;
