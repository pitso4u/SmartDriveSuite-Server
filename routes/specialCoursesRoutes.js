const express = require('express');
const router = express.Router();
const db = require('../db');
const logger = require('../logger');

// Get all special courses
router.get('/', async (req, res) => {
  try {
    const result = await db.query('SELECT * FROM special_courses ORDER BY course_id DESC');
    res.json({
      success: true,
      data: result.rows
    });
  } catch (error) {
    logger.error('Error fetching special courses:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch special courses',
      error: error.message
    });
  }
});

// Get special course by ID
router.get('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const result = await db.query('SELECT * FROM special_courses WHERE course_id = $1', [id]);
    
    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Special course not found'
      });
    }
    
    res.json({
      success: true,
      data: result.rows[0]
    });
  } catch (error) {
    logger.error('Error fetching special course:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch special course',
      error: error.message
    });
  }
});

// Get active special courses
router.get('/active', async (req, res) => {
  try {
    const result = await db.query('SELECT * FROM special_courses WHERE is_active = true ORDER BY course_id DESC');
    
    res.json({
      success: true,
      data: result.rows
    });
  } catch (error) {
    logger.error('Error fetching active special courses:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch active special courses',
      error: error.message
    });
  }
});

// Create new special course
router.post('/', async (req, res) => {
  try {
    const {
      course_name,
      duration_days,
      price,
      description,
      is_active
    } = req.body;

    const result = await db.query(
      `INSERT INTO special_courses (course_name, duration_days, price, description, is_active)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING *`,
      [course_name, duration_days, price, description, is_active]
    );

    res.status(201).json({
      success: true,
      data: result.rows[0],
      message: 'Special course created successfully'
    });
  } catch (error) {
    logger.error('Error creating special course:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to create special course',
      error: error.message
    });
  }
});

// Update special course
router.put('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const {
      course_name,
      duration_days,
      price,
      description,
      is_active
    } = req.body;

    const result = await db.query(
      `UPDATE special_courses 
       SET course_name = $1, duration_days = $2, price = $3, description = $4, is_active = $5
       WHERE course_id = $6
       RETURNING *`,
      [course_name, duration_days, price, description, is_active, id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Special course not found'
      });
    }

    res.json({
      success: true,
      data: result.rows[0],
      message: 'Special course updated successfully'
    });
  } catch (error) {
    logger.error('Error updating special course:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to update special course',
      error: error.message
    });
  }
});

// Delete special course
router.delete('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const result = await db.query('DELETE FROM special_courses WHERE course_id = $1 RETURNING *', [id]);

    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Special course not found'
      });
    }

    res.json({
      success: true,
      message: 'Special course deleted successfully'
    });
  } catch (error) {
    logger.error('Error deleting special course:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to delete special course',
      error: error.message
    });
  }
});

module.exports = router;
