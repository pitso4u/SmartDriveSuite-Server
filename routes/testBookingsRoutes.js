const express = require('express');
const router = express.Router();
const db = require('../db');
const logger = require('../logger');

// Get all test bookings
router.get('/', async (req, res) => {
  try {
    const result = await db.query(`
      SELECT tb.*, l.full_name as learner_name, i.instructor_name, v.registration_number
      FROM test_bookings tb
      LEFT JOIN learners l ON tb.learner_id = l.learner_id
      LEFT JOIN instructors i ON tb.instructor_id = i.instructor_id
      LEFT JOIN vehicles v ON tb.vehicle_id = v.vehicle_id
      ORDER BY tb.test_id DESC
    `);
    res.json({
      success: true,
      data: result.rows
    });
  } catch (error) {
    logger.error('Error fetching test bookings:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch test bookings',
      error: error.message
    });
  }
});

// Get test booking by ID
router.get('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const result = await db.query(`
      SELECT tb.*, l.full_name as learner_name, i.instructor_name, v.registration_number
      FROM test_bookings tb
      LEFT JOIN learners l ON tb.learner_id = l.learner_id
      LEFT JOIN instructors i ON tb.instructor_id = i.instructor_id
      LEFT JOIN vehicles v ON tb.vehicle_id = v.vehicle_id
      WHERE tb.test_id = $1
    `, [id]);
    
    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Test booking not found'
      });
    }
    
    res.json({
      success: true,
      data: result.rows[0]
    });
  } catch (error) {
    logger.error('Error fetching test booking:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch test booking',
      error: error.message
    });
  }
});

// Get test bookings by learner
router.get('/learner/:learnerId', async (req, res) => {
  try {
    const { learnerId } = req.params;
    const result = await db.query(`
      SELECT tb.*, l.full_name as learner_name, i.instructor_name, v.registration_number
      FROM test_bookings tb
      LEFT JOIN learners l ON tb.learner_id = l.learner_id
      LEFT JOIN instructors i ON tb.instructor_id = i.instructor_id
      LEFT JOIN vehicles v ON tb.vehicle_id = v.vehicle_id
      WHERE tb.learner_id = $1
      ORDER BY tb.test_id DESC
    `, [learnerId]);
    
    res.json({
      success: true,
      data: result.rows
    });
  } catch (error) {
    logger.error('Error fetching learner test bookings:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch learner test bookings',
      error: error.message
    });
  }
});

// Get test bookings by instructor
router.get('/instructor/:instructorId', async (req, res) => {
  try {
    const { instructorId } = req.params;
    const result = await db.query(`
      SELECT tb.*, l.full_name as learner_name, i.instructor_name, v.registration_number
      FROM test_bookings tb
      LEFT JOIN learners l ON tb.learner_id = l.learner_id
      LEFT JOIN instructors i ON tb.instructor_id = i.instructor_id
      LEFT JOIN vehicles v ON tb.vehicle_id = v.vehicle_id
      WHERE tb.instructor_id = $1
      ORDER BY tb.test_id DESC
    `, [instructorId]);
    
    res.json({
      success: true,
      data: result.rows
    });
  } catch (error) {
    logger.error('Error fetching instructor test bookings:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch instructor test bookings',
      error: error.message
    });
  }
});

// Get pending test bookings
router.get('/pending', async (req, res) => {
  try {
    const result = await db.query(`
      SELECT tb.*, l.full_name as learner_name, i.instructor_name, v.registration_number
      FROM test_bookings tb
      LEFT JOIN learners l ON tb.learner_id = l.learner_id
      LEFT JOIN instructors i ON tb.instructor_id = i.instructor_id
      LEFT JOIN vehicles v ON tb.vehicle_id = v.vehicle_id
      WHERE tb.result = 'Pending'
      ORDER BY tb.test_id DESC
    `);
    res.json({
      success: true,
      data: result.rows
    });
  } catch (error) {
    logger.error('Error fetching pending test bookings:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch pending test bookings',
      error: error.message
    });
  }
});

// Get upcoming test bookings
router.get('/upcoming/:days', async (req, res) => {
  try {
    const { days } = req.params;
    const result = await db.query(`
      SELECT tb.*, l.full_name as learner_name, i.instructor_name, v.registration_number
      FROM test_bookings tb
      LEFT JOIN learners l ON tb.learner_id = l.learner_id
      LEFT JOIN instructors i ON tb.instructor_id = i.instructor_id
      LEFT JOIN vehicles v ON tb.vehicle_id = v.vehicle_id
      WHERE tb.test_date BETWEEN CURRENT_DATE AND CURRENT_DATE + INTERVAL '${days} days'
      ORDER BY tb.test_date, tb.test_time
    `);
    res.json({
      success: true,
      data: result.rows
    });
  } catch (error) {
    logger.error('Error fetching upcoming test bookings:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch upcoming test bookings',
      error: error.message
    });
  }
});

// Create new test booking
router.post('/', async (req, res) => {
  try {
    const {
      enrollment_id,
      learner_id,
      test_type,
      test_date,
      test_time,
      traffic_department,
      vehicle_id,
      instructor_id,
      instructor_approved,
      office_consultation_completed,
      test_hire_required,
      test_hire_cost,
      attempt_number,
      result,
      notes
    } = req.body;

    const dbResult = await db.query(
      `INSERT INTO test_bookings (enrollment_id, learner_id, test_type, test_date, test_time, traffic_department, vehicle_id, instructor_id, instructor_approved, office_consultation_completed, test_hire_required, test_hire_cost, attempt_number, result, notes)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15)
       RETURNING *`,
      [enrollment_id, learner_id, test_type, test_date, test_time, traffic_department, vehicle_id, instructor_id, instructor_approved, office_consultation_completed, test_hire_required, test_hire_cost, attempt_number, result, notes]
    );

    res.status(201).json({
      success: true,
      data: dbResult.rows[0],
      message: 'Test booking created successfully'
    });
  } catch (error) {
    logger.error('Error creating test booking:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to create test booking',
      error: error.message
    });
  }
});

// Update test booking
router.put('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const {
      enrollment_id,
      learner_id,
      test_type,
      test_date,
      test_time,
      traffic_department,
      vehicle_id,
      instructor_id,
      instructor_approved,
      office_consultation_completed,
      test_hire_required,
      test_hire_cost,
      attempt_number,
      result,
      notes
    } = req.body;

    const dbResult = await db.query(
      `UPDATE test_bookings 
       SET enrollment_id = $1, learner_id = $2, test_type = $3, test_date = $4, test_time = $5,
           traffic_department = $6, vehicle_id = $7, instructor_id = $8, instructor_approved = $9,
           office_consultation_completed = $10, test_hire_required = $11, test_hire_cost = $12,
           attempt_number = $13, result = $14, notes = $15
       WHERE test_id = $16
       RETURNING *`,
      [enrollment_id, learner_id, test_type, test_date, test_time, traffic_department, vehicle_id, instructor_id, instructor_approved, office_consultation_completed, test_hire_required, test_hire_cost, attempt_number, result, notes, id]
    );

    if (dbResult.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Test booking not found'
      });
    }

    res.json({
      success: true,
      data: dbResult.rows[0],
      message: 'Test booking updated successfully'
    });
  } catch (error) {
    logger.error('Error updating test booking:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to update test booking',
      error: error.message
    });
  }
});

// Delete test booking
router.delete('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const result = await db.query('DELETE FROM test_bookings WHERE test_id = $1 RETURNING *', [id]);

    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Test booking not found'
      });
    }

    res.json({
      success: true,
      message: 'Test booking deleted successfully'
    });
  } catch (error) {
    logger.error('Error deleting test booking:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to delete test booking',
      error: error.message
    });
  }
});

// Approve test booking
router.patch('/:id/approve', async (req, res) => {
  try {
    const { id } = req.params;
    const { instructor_id } = req.body;

    const result = await db.query(
      `UPDATE test_bookings 
       SET instructor_approved = true, instructor_id = $1, approval_date = CURRENT_DATE
       WHERE test_id = $2
       RETURNING *`,
      [instructor_id, id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Test booking not found'
      });
    }

    res.json({
      success: true,
      data: result.rows[0],
      message: 'Test booking approved successfully'
    });
  } catch (error) {
    logger.error('Error approving test booking:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to approve test booking',
      error: error.message
    });
  }
});

// Update test result
router.patch('/:id/result', async (req, res) => {
  try {
    const { id } = req.params;
    const { result, notes } = req.body;

    const updateResult = await db.query(
      `UPDATE test_bookings 
       SET result = $1, notes = $2, result_date = CURRENT_DATE
       WHERE test_id = $3
       RETURNING *`,
      [result, notes, id]
    );

    if (updateResult.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Test booking not found'
      });
    }

    res.json({
      success: true,
      data: updateResult.rows[0],
      message: 'Test result updated successfully'
    });
  } catch (error) {
    logger.error('Error updating test result:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to update test result',
      error: error.message
    });
  }
});

module.exports = router;
