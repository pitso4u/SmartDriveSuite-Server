const express = require('express');
const router = express.Router();
const db = require('../db');
const logger = require('../logger');

// Get all lesson pricing
router.get('/', async (req, res) => {
  try {
    const result = await db.query('SELECT * FROM lesson_pricing ORDER BY pricing_id DESC');
    res.json({
      success: true,
      data: result.rows
    });
  } catch (error) {
    logger.error('Error fetching lesson pricing:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch lesson pricing',
      error: error.message
    });
  }
});

// Get lesson pricing by ID
router.get('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const result = await db.query('SELECT * FROM lesson_pricing WHERE pricing_id = $1', [id]);
    
    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Lesson pricing not found'
      });
    }
    
    res.json({
      success: true,
      data: result.rows[0]
    });
  } catch (error) {
    logger.error('Error fetching lesson pricing:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch lesson pricing',
      error: error.message
    });
  }
});

// Get lesson pricing by license code
router.get('/license/:code', async (req, res) => {
  try {
    const { code } = req.params;
    const result = await db.query('SELECT * FROM lesson_pricing WHERE license_code = $1 ORDER BY pricing_id DESC', [code]);
    
    res.json({
      success: true,
      data: result.rows
    });
  } catch (error) {
    logger.error('Error fetching lesson pricing by license code:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch lesson pricing by license code',
      error: error.message
    });
  }
});

// Get active lesson pricing
router.get('/active', async (req, res) => {
  try {
    const result = await db.query('SELECT * FROM lesson_pricing WHERE is_active = true ORDER BY pricing_id DESC');
    
    res.json({
      success: true,
      data: result.rows
    });
  } catch (error) {
    logger.error('Error fetching active lesson pricing:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch active lesson pricing',
      error: error.message
    });
  }
});

// Create new lesson pricing
router.post('/', async (req, res) => {
  try {
    const {
      license_code,
      min_lessons,
      max_lessons,
      price_per_lesson,
      total_price,
      is_active
    } = req.body;

    const result = await db.query(
      `INSERT INTO lesson_pricing (license_code, min_lessons, max_lessons, price_per_lesson, total_price, is_active)
       VALUES ($1, $2, $3, $4, $5, $6)
       RETURNING *`,
      [license_code, min_lessons, max_lessons, price_per_lesson, total_price, is_active]
    );

    res.status(201).json({
      success: true,
      data: result.rows[0],
      message: 'Lesson pricing created successfully'
    });
  } catch (error) {
    logger.error('Error creating lesson pricing:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to create lesson pricing',
      error: error.message
    });
  }
});

// Update lesson pricing
router.put('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const {
      license_code,
      min_lessons,
      max_lessons,
      price_per_lesson,
      total_price,
      is_active
    } = req.body;

    const result = await db.query(
      `UPDATE lesson_pricing 
       SET license_code = $1, min_lessons = $2, max_lessons = $3, price_per_lesson = $4,
           total_price = $5, is_active = $6
       WHERE pricing_id = $7
       RETURNING *`,
      [license_code, min_lessons, max_lessons, price_per_lesson, total_price, is_active, id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Lesson pricing not found'
      });
    }

    res.json({
      success: true,
      data: result.rows[0],
      message: 'Lesson pricing updated successfully'
    });
  } catch (error) {
    logger.error('Error updating lesson pricing:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to update lesson pricing',
      error: error.message
    });
  }
});

// Delete lesson pricing
router.delete('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const result = await db.query('DELETE FROM lesson_pricing WHERE pricing_id = $1 RETURNING *', [id]);

    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Lesson pricing not found'
      });
    }

    res.json({
      success: true,
      message: 'Lesson pricing deleted successfully'
    });
  } catch (error) {
    logger.error('Error deleting lesson pricing:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to delete lesson pricing',
      error: error.message
    });
  }
});

module.exports = router;
