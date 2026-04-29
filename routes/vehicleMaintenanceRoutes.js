const express = require('express');
const router = express.Router();
const db = require('../db');
const logger = require('../logger');

// Get all vehicle maintenance records
router.get('/', async (req, res) => {
  try {
    const result = await db.query(`
      SELECT vm.*, v.registration_number, v.vehicle_code
      FROM vehicle_maintenance vm
      LEFT JOIN vehicles v ON vm.vehicle_id = v.vehicle_id
      ORDER BY vm.maintenance_id DESC
    `);
    res.json({
      success: true,
      data: result.rows
    });
  } catch (error) {
    logger.error('Error fetching vehicle maintenance records:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch vehicle maintenance records',
      error: error.message
    });
  }
});

// Get vehicle maintenance record by ID
router.get('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const result = await db.query(`
      SELECT vm.*, v.registration_number, v.vehicle_code
      FROM vehicle_maintenance vm
      LEFT JOIN vehicles v ON vm.vehicle_id = v.vehicle_id
      WHERE vm.maintenance_id = $1
    `, [id]);
    
    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Vehicle maintenance record not found'
      });
    }
    
    res.json({
      success: true,
      data: result.rows[0]
    });
  } catch (error) {
    logger.error('Error fetching vehicle maintenance record:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch vehicle maintenance record',
      error: error.message
    });
  }
});

// Get vehicle maintenance records by vehicle
router.get('/vehicle/:vehicleId', async (req, res) => {
  try {
    const { vehicleId } = req.params;
    const result = await db.query(`
      SELECT vm.*, v.registration_number, v.vehicle_code
      FROM vehicle_maintenance vm
      LEFT JOIN vehicles v ON vm.vehicle_id = v.vehicle_id
      WHERE vm.vehicle_id = $1
      ORDER BY vm.service_date DESC
    `, [vehicleId]);
    
    res.json({
      success: true,
      data: result.rows
    });
  } catch (error) {
    logger.error('Error fetching vehicle maintenance records by vehicle:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch vehicle maintenance records by vehicle',
      error: error.message
    });
  }
});

// Get upcoming maintenance
router.get('/upcoming', async (req, res) => {
  try {
    const result = await db.query(`
      SELECT v.vehicle_id, v.registration_number, v.vehicle_code, v.current_km, v.next_service_km,
             (v.next_service_km - v.current_km) as km_until_service
      FROM vehicles v
      WHERE v.next_service_km - v.current_km <= 500 AND v.status = 'Active'
      ORDER BY km_until_service
    `);
    
    res.json({
      success: true,
      data: result.rows
    });
  } catch (error) {
    logger.error('Error fetching upcoming maintenance:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch upcoming maintenance',
      error: error.message
    });
  }
});

// Create new vehicle maintenance record
router.post('/', async (req, res) => {
  try {
    const {
      vehicle_id,
      service_date,
      km_at_service,
      service_type,
      cost,
      next_service_due_km,
      description
    } = req.body;

    const result = await db.query(
      `INSERT INTO vehicle_maintenance (vehicle_id, service_date, km_at_service, service_type, cost, next_service_due_km, description)
       VALUES ($1, $2, $3, $4, $5, $6, $7)
       RETURNING *`,
      [vehicle_id, service_date, km_at_service, service_type, cost, next_service_due_km, description]
    );

    // Update vehicle's next service KM if provided
    if (next_service_due_km) {
      await db.query(
        'UPDATE vehicles SET next_service_km = $1, updated_at = CURRENT_TIMESTAMP WHERE vehicle_id = $2',
        [next_service_due_km, vehicle_id]
      );
    }

    res.status(201).json({
      success: true,
      data: result.rows[0],
      message: 'Vehicle maintenance record created successfully'
    });
  } catch (error) {
    logger.error('Error creating vehicle maintenance record:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to create vehicle maintenance record',
      error: error.message
    });
  }
});

// Update vehicle maintenance record
router.put('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const {
      vehicle_id,
      service_date,
      km_at_service,
      service_type,
      cost,
      next_service_due_km,
      description
    } = req.body;

    const result = await db.query(
      `UPDATE vehicle_maintenance 
       SET vehicle_id = $1, service_date = $2, km_at_service = $3, service_type = $4,
           cost = $5, next_service_due_km = $6, description = $7
       WHERE maintenance_id = $8
       RETURNING *`,
      [vehicle_id, service_date, km_at_service, service_type, cost, next_service_due_km, description, id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Vehicle maintenance record not found'
      });
    }

    // Update vehicle's next service KM if provided
    if (next_service_due_km) {
      await db.query(
        'UPDATE vehicles SET next_service_km = $1, updated_at = CURRENT_TIMESTAMP WHERE vehicle_id = $2',
        [next_service_due_km, vehicle_id]
      );
    }

    res.json({
      success: true,
      data: result.rows[0],
      message: 'Vehicle maintenance record updated successfully'
    });
  } catch (error) {
    logger.error('Error updating vehicle maintenance record:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to update vehicle maintenance record',
      error: error.message
    });
  }
});

// Delete vehicle maintenance record
router.delete('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const result = await db.query('DELETE FROM vehicle_maintenance WHERE maintenance_id = $1 RETURNING *', [id]);

    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Vehicle maintenance record not found'
      });
    }

    res.json({
      success: true,
      message: 'Vehicle maintenance record deleted successfully'
    });
  } catch (error) {
    logger.error('Error deleting vehicle maintenance record:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to delete vehicle maintenance record',
      error: error.message
    });
  }
});

module.exports = router;
