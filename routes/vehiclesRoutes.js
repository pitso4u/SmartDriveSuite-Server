const express = require('express');
const router = express.Router();
const db = require('../db');
const logger = require('../logger');
const { requireAdmin } = require('../middlewares/adminAuth');

// Vehicle records and the odometer/service endpoints are admin-only.
router.use(requireAdmin);

// Get all vehicles
router.get('/', async (req, res) => {
  try {
    const result = await db.query('SELECT * FROM vehicles ORDER BY vehicle_id DESC');
    res.json({
      success: true,
      data: result.rows
    });
  } catch (error) {
    logger.error('Error fetching vehicles:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch vehicles',
      error: error.message
    });
  }
});

// Get vehicle by ID
router.get('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const result = await db.query('SELECT * FROM vehicles WHERE vehicle_id = $1', [id]);
    
    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Vehicle not found'
      });
    }
    
    res.json({
      success: true,
      data: result.rows[0]
    });
  } catch (error) {
    logger.error('Error fetching vehicle:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch vehicle',
      error: error.message
    });
  }
});

// Get active vehicles
router.get('/active', async (req, res) => {
  try {
    const result = await db.query('SELECT * FROM vehicles WHERE status = $1 ORDER BY vehicle_id DESC', ['Active']);
    res.json({
      success: true,
      data: result.rows
    });
  } catch (error) {
    logger.error('Error fetching active vehicles:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch active vehicles',
      error: error.message
    });
  }
});

// Create new vehicle
router.post('/', async (req, res) => {
  try {
    const {
      registration_number,
      vehicle_code,
      make,
      model,
      year,
      current_km,
      service_interval_km,
      status
    } = req.body;

    const result = await db.query(
      `INSERT INTO vehicles (registration_number, vehicle_code, make, model, year, current_km, service_interval_km, status)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
       RETURNING *`,
      [registration_number, vehicle_code, make, model, year, current_km, service_interval_km, status]
    );

    res.status(201).json({
      success: true,
      data: result.rows[0],
      message: 'Vehicle created successfully'
    });
  } catch (error) {
    logger.error('Error creating vehicle:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to create vehicle',
      error: error.message
    });
  }
});

// Update vehicle
router.put('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const {
      registration_number,
      vehicle_code,
      make,
      model,
      year,
      current_km,
      service_interval_km,
      status
    } = req.body;

    const result = await db.query(
      `UPDATE vehicles 
       SET registration_number = $1, vehicle_code = $2, make = $3, model = $4, 
           year = $5, current_km = $6, service_interval_km = $7, status = $8,
           updated_at = CURRENT_TIMESTAMP
       WHERE vehicle_id = $9
       RETURNING *`,
      [registration_number, vehicle_code, make, model, year, current_km, service_interval_km, status, id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Vehicle not found'
      });
    }

    res.json({
      success: true,
      data: result.rows[0],
      message: 'Vehicle updated successfully'
    });
  } catch (error) {
    logger.error('Error updating vehicle:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to update vehicle',
      error: error.message
    });
  }
});

// Delete vehicle
router.delete('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const result = await db.query('DELETE FROM vehicles WHERE vehicle_id = $1 RETURNING *', [id]);

    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Vehicle not found'
      });
    }

    res.json({
      success: true,
      message: 'Vehicle deleted successfully'
    });
  } catch (error) {
    logger.error('Error deleting vehicle:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to delete vehicle',
      error: error.message
    });
  }
});

// Update vehicle KM
router.patch('/:id/km', async (req, res) => {
  try {
    const { id } = req.params;
    const { current_km } = req.body;

    const result = await db.query(
      'UPDATE vehicles SET current_km = $1, updated_at = CURRENT_TIMESTAMP WHERE vehicle_id = $2 RETURNING *',
      [current_km, id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Vehicle not found'
      });
    }

    res.json({
      success: true,
      data: result.rows[0],
      message: 'Vehicle KM updated successfully'
    });
  } catch (error) {
    logger.error('Error updating vehicle KM:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to update vehicle KM',
      error: error.message
    });
  }
});

module.exports = router;
