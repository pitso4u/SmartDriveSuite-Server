const express = require('express');
const router = express.Router();
const db = require('../db');
const logger = require('../logger');

// Get all learners license info
router.get('/', async (req, res) => {
  try {
    const result = await db.query(`
      SELECT lli.*, l.full_name, l.contact_number, l.email,
             (lli.learners_license_expiry - CURRENT_DATE) as days_until_expiry,
             (lli.learners_license_expiry < CURRENT_DATE) as is_expired
      FROM learners_license_info lli
      LEFT JOIN learners l ON lli.learner_id = l.learner_id
      ORDER BY lli.ll_info_id DESC
    `);
    res.json({
      success: true,
      data: result.rows
    });
  } catch (error) {
    logger.error('Error fetching learners license info:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch learners license info',
      error: error.message
    });
  }
});

// Get learners license info by ID
router.get('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const result = await db.query(`
      SELECT lli.*, l.full_name, l.contact_number, l.email,
             (lli.learners_license_expiry - CURRENT_DATE) as days_until_expiry,
             (lli.learners_license_expiry < CURRENT_DATE) as is_expired
      FROM learners_license_info lli
      LEFT JOIN learners l ON lli.learner_id = l.learner_id
      WHERE lli.ll_info_id = $1
    `, [id]);
    
    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Learners license info not found'
      });
    }
    
    res.json({
      success: true,
      data: result.rows[0]
    });
  } catch (error) {
    logger.error('Error fetching learners license info:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch learners license info',
      error: error.message
    });
  }
});

// Get learners license info by learner
router.get('/learner/:learnerId', async (req, res) => {
  try {
    const { learnerId } = req.params;
    const result = await db.query(`
      SELECT lli.*, l.full_name, l.contact_number, l.email,
             (lli.learners_license_expiry - CURRENT_DATE) as days_until_expiry,
             (lli.learners_license_expiry < CURRENT_DATE) as is_expired
      FROM learners_license_info lli
      LEFT JOIN learners l ON lli.learner_id = l.learner_id
      WHERE lli.learner_id = $1
    `, [learnerId]);
    
    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Learners license info not found for this learner'
      });
    }
    
    res.json({
      success: true,
      data: result.rows[0]
    });
  } catch (error) {
    logger.error('Error fetching learners license info by learner:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch learners license info by learner',
      error: error.message
    });
  }
});

// Get expiring licenses
router.get('/expiring/:days', async (req, res) => {
  try {
    const { days } = req.params;
    const result = await db.query(`
      SELECT lli.*, l.full_name, l.contact_number, l.email,
             (lli.learners_license_expiry - CURRENT_DATE) as days_until_expiry,
             (lli.learners_license_expiry < CURRENT_DATE) as is_expired
      FROM learners_license_info lli
      LEFT JOIN learners l ON lli.learner_id = l.learner_id
      WHERE lli.learners_license_expiry <= (CURRENT_DATE + INTERVAL '${days} days')
        AND lli.learners_license_expiry >= CURRENT_DATE
        AND l.status = 'Active'
      ORDER BY lli.learners_license_expiry
    `);
    
    res.json({
      success: true,
      data: result.rows
    });
  } catch (error) {
    logger.error('Error fetching expiring licenses:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch expiring licenses',
      error: error.message
    });
  }
});

// Get expired licenses
router.get('/expired', async (req, res) => {
  try {
    const result = await db.query(`
      SELECT lli.*, l.full_name, l.contact_number, l.email,
             (lli.learners_license_expiry - CURRENT_DATE) as days_until_expiry,
             (lli.learners_license_expiry < CURRENT_DATE) as is_expired
      FROM learners_license_info lli
      LEFT JOIN learners l ON lli.learner_id = l.learner_id
      WHERE lli.learners_license_expiry < CURRENT_DATE
        AND l.status = 'Active'
      ORDER BY lli.learners_license_expiry
    `);
    
    res.json({
      success: true,
      data: result.rows
    });
  } catch (error) {
    logger.error('Error fetching expired licenses:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch expired licenses',
      error: error.message
    });
  }
});

// Create new learners license info
router.post('/', async (req, res) => {
  try {
    const {
      learner_id,
      learners_license_number,
      learners_license_expiry
    } = req.body;

    const result = await db.query(
      `INSERT INTO learners_license_info (learner_id, learners_license_number, learners_license_expiry)
       VALUES ($1, $2, $3)
       RETURNING *`,
      [learner_id, learners_license_number, learners_license_expiry]
    );

    res.status(201).json({
      success: true,
      data: result.rows[0],
      message: 'Learners license info created successfully'
    });
  } catch (error) {
    logger.error('Error creating learners license info:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to create learners license info',
      error: error.message
    });
  }
});

// Update learners license info
router.put('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const {
      learner_id,
      learners_license_number,
      learners_license_expiry
    } = req.body;

    const result = await db.query(
      `UPDATE learners_license_info 
       SET learner_id = $1, learners_license_number = $2, learners_license_expiry = $3,
           updated_at = CURRENT_TIMESTAMP
       WHERE ll_info_id = $4
       RETURNING *`,
      [learner_id, learners_license_number, learners_license_expiry, id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Learners license info not found'
      });
    }

    res.json({
      success: true,
      data: result.rows[0],
      message: 'Learners license info updated successfully'
    });
  } catch (error) {
    logger.error('Error updating learners license info:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to update learners license info',
      error: error.message
    });
  }
});

// Delete learners license info
router.delete('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const result = await db.query('DELETE FROM learners_license_info WHERE ll_info_id = $1 RETURNING *', [id]);

    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Learners license info not found'
      });
    }

    res.json({
      success: true,
      message: 'Learners license info deleted successfully'
    });
  } catch (error) {
    logger.error('Error deleting learners license info:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to delete learners license info',
      error: error.message
    });
  }
});

module.exports = router;
