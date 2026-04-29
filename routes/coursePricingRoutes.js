const express = require('express');
const router = express.Router();
const db = require('../db');
const logger = require('../logger');

// Get all course pricing
router.get('/', async (req, res) => {
  try {
    const result = await db.query('SELECT * FROM course_pricing ORDER BY pricing_id DESC');
    res.json({
      success: true,
      data: result.rows
    });
  } catch (error) {
    logger.error('Error fetching course pricing:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch course pricing',
      error: error.message
    });
  }
});

// Get course pricing by ID
router.get('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const result = await db.query('SELECT * FROM course_pricing WHERE pricing_id = $1', [id]);
    
    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Course pricing not found'
      });
    }
    
    res.json({
      success: true,
      data: result.rows[0]
    });
  } catch (error) {
    logger.error('Error fetching course pricing:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch course pricing',
      error: error.message
    });
  }
});

// Get course pricing by license code
router.get('/license/:code', async (req, res) => {
  try {
    const { code } = req.params;
    const result = await db.query('SELECT * FROM course_pricing WHERE license_code = $1 ORDER BY pricing_id DESC', [code]);
    
    res.json({
      success: true,
      data: result.rows
    });
  } catch (error) {
    logger.error('Error fetching course pricing by license code:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch course pricing by license code',
      error: error.message
    });
  }
});

// Get active course pricing
router.get('/active', async (req, res) => {
  try {
    const result = await db.query('SELECT * FROM course_pricing WHERE is_active = true ORDER BY pricing_id DESC');
    
    res.json({
      success: true,
      data: result.rows
    });
  } catch (error) {
    logger.error('Error fetching active course pricing:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch active course pricing',
      error: error.message
    });
  }
});

// Create new course pricing
router.post('/', async (req, res) => {
  try {
    const {
      license_code,
      package_name,
      number_of_lessons,
      price,
      includes_test_hire,
      description,
      is_active
    } = req.body;

    const result = await db.query(
      `INSERT INTO course_pricing (license_code, package_name, number_of_lessons, price, includes_test_hire, description, is_active)
       VALUES ($1, $2, $3, $4, $5, $6, $7)
       RETURNING *`,
      [license_code, package_name, number_of_lessons, price, includes_test_hire, description, is_active]
    );

    res.status(201).json({
      success: true,
      data: result.rows[0],
      message: 'Course pricing created successfully'
    });
  } catch (error) {
    logger.error('Error creating course pricing:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to create course pricing',
      error: error.message
    });
  }
});

// Update course pricing
router.put('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const {
      license_code,
      package_name,
      number_of_lessons,
      price,
      includes_test_hire,
      description,
      is_active
    } = req.body;

    const result = await db.query(
      `UPDATE course_pricing 
       SET license_code = $1, package_name = $2, number_of_lessons = $3, price = $4,
           includes_test_hire = $5, description = $6, is_active = $7
       WHERE pricing_id = $8
       RETURNING *`,
      [license_code, package_name, number_of_lessons, price, includes_test_hire, description, is_active, id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Course pricing not found'
      });
    }

    res.json({
      success: true,
      data: result.rows[0],
      message: 'Course pricing updated successfully'
    });
  } catch (error) {
    logger.error('Error updating course pricing:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to update course pricing',
      error: error.message
    });
  }
});

// Delete course pricing
router.delete('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const result = await db.query('DELETE FROM course_pricing WHERE pricing_id = $1 RETURNING *', [id]);

    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Course pricing not found'
      });
    }

    res.json({
      success: true,
      message: 'Course pricing deleted successfully'
    });
  } catch (error) {
    logger.error('Error deleting course pricing:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to delete course pricing',
      error: error.message
    });
  }
});

module.exports = router;
