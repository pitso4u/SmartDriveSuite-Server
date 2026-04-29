const express = require('express');
const router = express.Router();
const db = require('../db');
const logger = require('../logger');

// Get all enrollments
router.get('/', async (req, res) => {
  try {
    const result = await db.query(`
      SELECT e.*, l.full_name as learner_name, l.email as learner_email
      FROM enrollments e
      LEFT JOIN learners l ON e.learner_id = l.learner_id
      ORDER BY e.enrollment_id DESC
    `);
    res.json({
      success: true,
      data: result.rows
    });
  } catch (error) {
    logger.error('Error fetching enrollments:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch enrollments',
      error: error.message
    });
  }
});

// Get enrollment by ID
router.get('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const result = await db.query(`
      SELECT e.*, l.full_name as learner_name, l.email as learner_email
      FROM enrollments e
      LEFT JOIN learners l ON e.learner_id = l.learner_id
      WHERE e.enrollment_id = $1
    `, [id]);
    
    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Enrollment not found'
      });
    }
    
    res.json({
      success: true,
      data: result.rows[0]
    });
  } catch (error) {
    logger.error('Error fetching enrollment:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch enrollment',
      error: error.message
    });
  }
});

// Get active enrollments
router.get('/active', async (req, res) => {
  try {
    const result = await db.query(`
      SELECT e.*, l.full_name as learner_name, l.email as learner_email
      FROM enrollments e
      LEFT JOIN learners l ON e.learner_id = l.learner_id
      WHERE e.status = 'Active'
      ORDER BY e.enrollment_id DESC
    `);
    res.json({
      success: true,
      data: result.rows
    });
  } catch (error) {
    logger.error('Error fetching active enrollments:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch active enrollments',
      error: error.message
    });
  }
});

// Get enrollments by learner
router.get('/learner/:learnerId', async (req, res) => {
  try {
    const { learnerId } = req.params;
    const result = await db.query(`
      SELECT e.*, l.full_name as learner_name, l.email as learner_email
      FROM enrollments e
      LEFT JOIN learners l ON e.learner_id = l.learner_id
      WHERE e.learner_id = $1
      ORDER BY e.enrollment_id DESC
    `, [learnerId]);
    
    res.json({
      success: true,
      data: result.rows
    });
  } catch (error) {
    logger.error('Error fetching learner enrollments:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch learner enrollments',
      error: error.message
    });
  }
});

// Get outstanding enrollments
router.get('/outstanding', async (req, res) => {
  try {
    const result = await db.query(`
      SELECT e.*, l.full_name as learner_name, l.email as learner_email
      FROM enrollments e
      LEFT JOIN learners l ON e.learner_id = l.learner_id
      WHERE e.balance > 0 AND e.status = 'Active'
      ORDER BY e.balance DESC
    `);
    res.json({
      success: true,
      data: result.rows
    });
  } catch (error) {
    logger.error('Error fetching outstanding enrollments:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch outstanding enrollments',
      error: error.message
    });
  }
});

// Create new enrollment
router.post('/', async (req, res) => {
  try {
    const {
      learner_id,
      package_id,
      license_code,
      total_lessons_purchased,
      total_amount,
      enrollment_date,
      agreement_signed,
      status
    } = req.body;

    const result = await db.query(
      `INSERT INTO enrollments (learner_id, package_id, license_code, total_lessons_purchased, total_amount, enrollment_date, agreement_signed, status)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
       RETURNING *`,
      [learner_id, package_id, license_code, total_lessons_purchased, total_amount, enrollment_date, agreement_signed, status]
    );

    res.status(201).json({
      success: true,
      data: result.rows[0],
      message: 'Enrollment created successfully'
    });
  } catch (error) {
    logger.error('Error creating enrollment:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to create enrollment',
      error: error.message
    });
  }
});

// Update enrollment
router.put('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const {
      learner_id,
      package_id,
      license_code,
      total_lessons_purchased,
      total_amount,
      enrollment_date,
      agreement_signed,
      status
    } = req.body;

    const result = await db.query(
      `UPDATE enrollments 
       SET learner_id = $1, package_id = $2, license_code = $3, total_lessons_purchased = $4,
           total_amount = $5, enrollment_date = $6, agreement_signed = $7, status = $8
       WHERE enrollment_id = $9
       RETURNING *`,
      [learner_id, package_id, license_code, total_lessons_purchased, total_amount, enrollment_date, agreement_signed, status, id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Enrollment not found'
      });
    }

    res.json({
      success: true,
      data: result.rows[0],
      message: 'Enrollment updated successfully'
    });
  } catch (error) {
    logger.error('Error updating enrollment:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to update enrollment',
      error: error.message
    });
  }
});

// Delete enrollment
router.delete('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const result = await db.query('DELETE FROM enrollments WHERE enrollment_id = $1 RETURNING *', [id]);

    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Enrollment not found'
      });
    }

    res.json({
      success: true,
      message: 'Enrollment deleted successfully'
    });
  } catch (error) {
    logger.error('Error deleting enrollment:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to delete enrollment',
      error: error.message
    });
  }
});

// Update lessons completed
router.patch('/:id/lessons', async (req, res) => {
  try {
    const { id } = req.params;
    const { lessons_completed } = req.body;

    const result = await db.query(
      'UPDATE enrollments SET lessons_completed = $1 WHERE enrollment_id = $2 RETURNING *',
      [lessons_completed, id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Enrollment not found'
      });
    }

    res.json({
      success: true,
      data: result.rows[0],
      message: 'Lessons updated successfully'
    });
  } catch (error) {
    logger.error('Error updating lessons:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to update lessons',
      error: error.message
    });
  }
});

module.exports = router;
