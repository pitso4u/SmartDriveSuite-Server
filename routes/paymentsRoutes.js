const express = require('express');
const router = express.Router();
const db = require('../db');
const logger = require('../logger');

// Get all payments
router.get('/', async (req, res) => {
  try {
    const result = await db.query(`
      SELECT p.*, l.full_name as learner_name, e.license_code
      FROM payments p
      LEFT JOIN learners l ON p.learner_id = l.learner_id
      LEFT JOIN enrollments e ON p.enrollment_id = e.enrollment_id
      ORDER BY p.payment_id DESC
    `);
    res.json({
      success: true,
      data: result.rows
    });
  } catch (error) {
    logger.error('Error fetching payments:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch payments',
      error: error.message
    });
  }
});

// Get payment by ID
router.get('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const result = await db.query(`
      SELECT p.*, l.full_name as learner_name, e.license_code
      FROM payments p
      LEFT JOIN learners l ON p.learner_id = l.learner_id
      LEFT JOIN enrollments e ON p.enrollment_id = e.enrollment_id
      WHERE p.payment_id = $1
    `, [id]);
    
    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Payment not found'
      });
    }
    
    res.json({
      success: true,
      data: result.rows[0]
    });
  } catch (error) {
    logger.error('Error fetching payment:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch payment',
      error: error.message
    });
  }
});

// Get payments by learner
router.get('/learner/:learnerId', async (req, res) => {
  try {
    const { learnerId } = req.params;
    const result = await db.query(`
      SELECT p.*, l.full_name as learner_name, e.license_code
      FROM payments p
      LEFT JOIN learners l ON p.learner_id = l.learner_id
      LEFT JOIN enrollments e ON p.enrollment_id = e.enrollment_id
      WHERE p.learner_id = $1
      ORDER BY p.payment_id DESC
    `, [learnerId]);
    
    res.json({
      success: true,
      data: result.rows
    });
  } catch (error) {
    logger.error('Error fetching learner payments:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch learner payments',
      error: error.message
    });
  }
});

// Get payments by date
router.get('/date/:date', async (req, res) => {
  try {
    const { date } = req.params;
    const result = await db.query(`
      SELECT p.*, l.full_name as learner_name, e.license_code
      FROM payments p
      LEFT JOIN learners l ON p.learner_id = l.learner_id
      LEFT JOIN enrollments e ON p.enrollment_id = e.enrollment_id
      WHERE p.payment_date = $1
      ORDER BY p.payment_id DESC
    `, [date]);
    
    res.json({
      success: true,
      data: result.rows
    });
  } catch (error) {
    logger.error('Error fetching payments by date:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch payments by date',
      error: error.message
    });
  }
});

// Get next receipt number (sequential formula)
router.get('/next-receipt-number', async (req, res) => {
  try {
    const { enrollment_id } = req.query;
    
    if (!enrollment_id) {
      return res.status(400).json({
        success: false,
        message: 'Enrollment ID is required'
      });
    }

    // Get enrollment and learner details
    const enrollmentResult = await db.query(`
      SELECT e.*, l.id_number, l.license_code
      FROM enrollments e
      JOIN learners l ON e.learner_id = l.learner_id
      WHERE e.enrollment_id = $1
    `, [enrollment_id]);

    if (enrollmentResult.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Enrollment not found'
      });
    }

    const enrollment = enrollmentResult.rows[0];
    const idNumber = enrollment.id_number || '';
    const licenseCode = enrollment.license_code || '';

    // Get sequence number (count of payments for this year)
    const year = new Date().getFullYear();
    const sequenceResult = await db.query(`
      SELECT COUNT(*) + 1 as sequence
      FROM payments
      WHERE EXTRACT(YEAR FROM payment_date) = $1
    `, [year]);
    
    const sequence = sequenceResult.rows[0].sequence;

    // Extract 4 digits after the first 6 digits of ID number
    const idPart = idNumber.length >= 10 ? idNumber.substring(6, 10) : '0000';

    // Count total learners with the same license code
    const learnerCountResult = await db.query(`
      SELECT COUNT(*) as count
      FROM learners
      WHERE license_code = $1
    `, [licenseCode]);
    
    const learnerCount = learnerCountResult.rows[0].count;

    // Format: Rec:sequence,year,idPart,learnerCount
    const receiptNumber = `Rec:${sequence},${year},${idPart},${learnerCount}`;
    
    res.json({
      success: true,
      receipt_number: receiptNumber
    });
  } catch (error) {
    logger.error('Error getting next receipt number:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to get next receipt number',
      error: error.message
    });
  }
});

// Create new payment
router.post('/', async (req, res) => {
  try {
    const {
      enrollment_id,
      learner_id,
      receipt_number,
      payment_date,
      amount,
      payment_method,
      reference_number,
      received_by,
      notes
    } = req.body;

    const result = await db.query(
      `INSERT INTO payments (enrollment_id, learner_id, receipt_number, payment_date, amount, payment_method, reference_number, received_by, notes)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
       RETURNING *`,
      [enrollment_id, learner_id, receipt_number, payment_date, amount, payment_method, reference_number, received_by, notes]
    );

    // Update enrollment amount_paid
    await db.query(
      'UPDATE enrollments SET amount_paid = amount_paid + $1 WHERE enrollment_id = $2',
      [amount, enrollment_id]
    );

    res.status(201).json({
      success: true,
      data: result.rows[0],
      message: 'Payment recorded successfully'
    });
  } catch (error) {
    logger.error('Error creating payment:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to record payment',
      error: error.message
    });
  }
});

// Update payment
router.put('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const {
      enrollment_id,
      learner_id,
      receipt_number,
      payment_date,
      amount,
      payment_method,
      reference_number,
      received_by,
      notes
    } = req.body;

    // Get old payment amount
    const oldPayment = await db.query('SELECT amount, enrollment_id FROM payments WHERE payment_id = $1', [id]);
    
    const result = await db.query(
      `UPDATE payments 
       SET enrollment_id = $1, learner_id = $2, receipt_number = $3, payment_date = $4,
           amount = $5, payment_method = $6, reference_number = $7, received_by = $8, notes = $9
       WHERE payment_id = $10
       RETURNING *`,
      [enrollment_id, learner_id, receipt_number, payment_date, amount, payment_method, reference_number, received_by, notes, id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Payment not found'
      });
    }

    // Update enrollment amount_paid if amount changed
    if (oldPayment.rows.length > 0) {
      const oldAmount = oldPayment.rows[0].amount;
      const oldEnrollmentId = oldPayment.rows[0].enrollment_id;
      const difference = amount - oldAmount;
      
      await db.query(
        'UPDATE enrollments SET amount_paid = amount_paid + $1 WHERE enrollment_id = $2',
        [difference, oldEnrollmentId]
      );
    }

    res.json({
      success: true,
      data: result.rows[0],
      message: 'Payment updated successfully'
    });
  } catch (error) {
    logger.error('Error updating payment:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to update payment',
      error: error.message
    });
  }
});

// Delete payment
router.delete('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    
    // Get payment details before deletion
    const payment = await db.query('SELECT amount, enrollment_id FROM payments WHERE payment_id = $1', [id]);
    
    const result = await db.query('DELETE FROM payments WHERE payment_id = $1 RETURNING *', [id]);

    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Payment not found'
      });
    }

    // Update enrollment amount_paid
    if (payment.rows.length > 0) {
      await db.query(
        'UPDATE enrollments SET amount_paid = amount_paid - $1 WHERE enrollment_id = $2',
        [payment.rows[0].amount, payment.rows[0].enrollment_id]
      );
    }

    res.json({
      success: true,
      message: 'Payment deleted successfully'
    });
  } catch (error) {
    logger.error('Error deleting payment:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to delete payment',
      error: error.message
    });
  }
});

// Mark payment as duplicate
router.patch('/:id/duplicate', async (req, res) => {
  try {
    const { id } = req.params;
    const { original_receipt_number } = req.body;

    const result = await db.query(
      'UPDATE payments SET is_duplicate = true, original_receipt_number = $1 WHERE payment_id = $2 RETURNING *',
      [original_receipt_number, id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Payment not found'
      });
    }

    res.json({
      success: true,
      data: result.rows[0],
      message: 'Payment marked as duplicate'
    });
  } catch (error) {
    logger.error('Error marking payment as duplicate:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to mark payment as duplicate',
      error: error.message
    });
  }
});

module.exports = router;
