const express = require('express');
const router = express.Router();
const db = require('../db');
const logger = require('../logger');

// Get all lesson details
router.get('/', async (req, res) => {
  try {
    const result = await db.query(`
      SELECT ld.*, s.session_date, s.session_start_time, s.session_end_time,
             l.full_name as learner_name, v.registration_number
      FROM lesson_details ld
      LEFT JOIN schedules s ON ld.schedule_id = s.schedule_id
      LEFT JOIN learners l ON s.learner_id = l.learner_id
      LEFT JOIN vehicles v ON ld.vehicle_id = v.vehicle_id
      ORDER BY ld.lesson_detail_id DESC
    `);
    res.json({
      success: true,
      data: result.rows
    });
  } catch (error) {
    logger.error('Error fetching lesson details:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch lesson details',
      error: error.message
    });
  }
});

// Get lesson detail by ID
router.get('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const result = await db.query(`
      SELECT ld.*, s.session_date, s.session_start_time, s.session_end_time,
             l.full_name as learner_name, v.registration_number
      FROM lesson_details ld
      LEFT JOIN schedules s ON ld.schedule_id = s.schedule_id
      LEFT JOIN learners l ON s.learner_id = l.learner_id
      LEFT JOIN vehicles v ON ld.vehicle_id = v.vehicle_id
      WHERE ld.lesson_detail_id = $1
    `, [id]);
    
    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Lesson detail not found'
      });
    }
    
    res.json({
      success: true,
      data: result.rows[0]
    });
  } catch (error) {
    logger.error('Error fetching lesson detail:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch lesson detail',
      error: error.message
    });
  }
});

// Get lesson details by schedule
router.get('/schedule/:scheduleId', async (req, res) => {
  try {
    const { scheduleId } = req.params;
    const result = await db.query(`
      SELECT ld.*, s.session_date, s.session_start_time, s.session_end_time,
             l.full_name as learner_name, v.registration_number
      FROM lesson_details ld
      LEFT JOIN schedules s ON ld.schedule_id = s.schedule_id
      LEFT JOIN learners l ON s.learner_id = l.learner_id
      LEFT JOIN vehicles v ON ld.vehicle_id = v.vehicle_id
      WHERE ld.schedule_id = $1
      ORDER BY ld.lesson_detail_id DESC
    `, [scheduleId]);
    
    res.json({
      success: true,
      data: result.rows
    });
  } catch (error) {
    logger.error('Error fetching lesson details by schedule:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch lesson details by schedule',
      error: error.message
    });
  }
});

// Get lesson details by enrollment
router.get('/enrollment/:enrollmentId', async (req, res) => {
  try {
    const { enrollmentId } = req.params;
    const result = await db.query(`
      SELECT ld.*, s.session_date, s.session_start_time, s.session_end_time,
             l.full_name as learner_name, v.registration_number
      FROM lesson_details ld
      LEFT JOIN schedules s ON ld.schedule_id = s.schedule_id
      LEFT JOIN learners l ON s.learner_id = l.learner_id
      LEFT JOIN vehicles v ON ld.vehicle_id = v.vehicle_id
      WHERE ld.enrollment_id = $1
      ORDER BY ld.lesson_detail_id DESC
    `, [enrollmentId]);
    
    res.json({
      success: true,
      data: result.rows
    });
  } catch (error) {
    logger.error('Error fetching lesson details by enrollment:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch lesson details by enrollment',
      error: error.message
    });
  }
});

// Create new lesson detail
router.post('/', async (req, res) => {
  try {
    const {
      schedule_id,
      enrollment_id,
      vehicle_id,
      lesson_number,
      start_km,
      end_km,
      lesson_content,
      skills_practiced,
      instructor_feedback,
      student_signature_path,
      instructor_signature_path
    } = req.body;

    const result = await db.query(
      `INSERT INTO lesson_details (schedule_id, enrollment_id, vehicle_id, lesson_number, start_km, end_km, lesson_content, skills_practiced, instructor_feedback, student_signature_path, instructor_signature_path)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)
       RETURNING *`,
      [schedule_id, enrollment_id, vehicle_id, lesson_number, start_km, end_km, lesson_content, skills_practiced, instructor_feedback, student_signature_path, instructor_signature_path]
    );

    res.status(201).json({
      success: true,
      data: result.rows[0],
      message: 'Lesson detail created successfully'
    });
  } catch (error) {
    logger.error('Error creating lesson detail:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to create lesson detail',
      error: error.message
    });
  }
});

// Update lesson detail
router.put('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const {
      schedule_id,
      enrollment_id,
      vehicle_id,
      lesson_number,
      start_km,
      end_km,
      lesson_content,
      skills_practiced,
      instructor_feedback,
      student_signature_path,
      instructor_signature_path
    } = req.body;

    const result = await db.query(
      `UPDATE lesson_details 
       SET schedule_id = $1, enrollment_id = $2, vehicle_id = $3, lesson_number = $4,
           start_km = $5, end_km = $6, lesson_content = $7, skills_practiced = $8,
           instructor_feedback = $9, student_signature_path = $10, instructor_signature_path = $11
       WHERE lesson_detail_id = $12
       RETURNING *`,
      [schedule_id, enrollment_id, vehicle_id, lesson_number, start_km, end_km, lesson_content, skills_practiced, instructor_feedback, student_signature_path, instructor_signature_path, id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Lesson detail not found'
      });
    }

    res.json({
      success: true,
      data: result.rows[0],
      message: 'Lesson detail updated successfully'
    });
  } catch (error) {
    logger.error('Error updating lesson detail:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to update lesson detail',
      error: error.message
    });
  }
});

// Delete lesson detail
router.delete('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const result = await db.query('DELETE FROM lesson_details WHERE lesson_detail_id = $1 RETURNING *', [id]);

    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Lesson detail not found'
      });
    }

    res.json({
      success: true,
      message: 'Lesson detail deleted successfully'
    });
  } catch (error) {
    logger.error('Error deleting lesson detail:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to delete lesson detail',
      error: error.message
    });
  }
});

// Upload signature
router.post('/:id/signature/:type', async (req, res) => {
  try {
    const { id, type } = req.params;
    const { signature_path } = req.body;

    if (type !== 'student' && type !== 'instructor') {
      return res.status(400).json({
        success: false,
        message: 'Invalid signature type. Must be "student" or "instructor"'
      });
    }

    const column = type === 'student' ? 'student_signature_path' : 'instructor_signature_path';
    const result = await db.query(
      `UPDATE lesson_details SET ${column} = $1 WHERE lesson_detail_id = $2 RETURNING *`,
      [signature_path, id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Lesson detail not found'
      });
    }

    res.json({
      success: true,
      data: result.rows[0],
      message: `${type} signature uploaded successfully`
    });
  } catch (error) {
    logger.error('Error uploading signature:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to upload signature',
      error: error.message
    });
  }
});

module.exports = router;
