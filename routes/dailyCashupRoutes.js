const express = require('express');
const router = express.Router();
const db = require('../db');
const logger = require('../logger');

// Get all cashups
router.get('/', async (req, res) => {
  try {
    const result = await db.query('SELECT * FROM daily_cashup ORDER BY cashup_date DESC');
    res.json({
      success: true,
      data: result.rows
    });
  } catch (error) {
    logger.error('Error fetching cashups:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch cashups',
      error: error.message
    });
  }
});

// Get cashup by date
router.get('/date/:date', async (req, res) => {
  try {
    const { date } = req.params;
    const result = await db.query('SELECT * FROM daily_cashup WHERE cashup_date = $1', [date]);
    
    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Cashup not found for this date'
      });
    }
    
    res.json({
      success: true,
      data: result.rows[0]
    });
  } catch (error) {
    logger.error('Error fetching cashup by date:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch cashup',
      error: error.message
    });
  }
});

// Get open cashups
router.get('/open', async (req, res) => {
  try {
    const result = await db.query("SELECT * FROM daily_cashup WHERE status = 'Open' ORDER BY cashup_date DESC");
    res.json({
      success: true,
      data: result.rows
    });
  } catch (error) {
    logger.error('Error fetching open cashups:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch open cashups',
      error: error.message
    });
  }
});

// Get cashup summary for a date
router.get('/summary/:date', async (req, res) => {
  try {
    const { date } = req.params;
    
    // Get payment totals for the date
    const paymentResult = await db.query(`
      SELECT 
        COUNT(*) as transaction_count,
        SUM(CASE WHEN payment_method = 'Cash' THEN amount ELSE 0 END) as total_cash_received,
        SUM(CASE WHEN payment_method = 'EFT' THEN amount ELSE 0 END) as total_eft_received,
        SUM(CASE WHEN payment_method = 'Card' THEN amount ELSE 0 END) as total_card_received,
        SUM(CASE WHEN payment_method = 'Bank Deposit' THEN amount ELSE 0 END) as total_deposits,
        SUM(amount) as total_collected
      FROM payments 
      WHERE payment_date = $1
    `, [date]);
    
    res.json({
      success: true,
      data: paymentResult.rows[0]
    });
  } catch (error) {
    logger.error('Error fetching cashup summary:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch cashup summary',
      error: error.message
    });
  }
});

// Create new cashup
router.post('/', async (req, res) => {
  try {
    const {
      cashup_date,
      opening_balance,
      total_cash_received,
      total_eft_received,
      total_card_received,
      total_expenses,
      closing_balance,
      reconciled_by,
      notes
    } = req.body;

    const result = await db.query(
      `INSERT INTO daily_cashup (
        cashup_date, 
        opening_balance, 
        total_cash_received, 
        total_eft_received, 
        total_card_received,
        total_expenses,
        closing_balance,
        reconciled_by, 
        notes
      )
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
       RETURNING *`,
      [cashup_date, opening_balance, total_cash_received, total_eft_received, total_card_received, total_expenses, closing_balance, reconciled_by, notes]
    );

    res.status(201).json({
      success: true,
      data: result.rows[0],
      message: 'Cashup created successfully'
    });
  } catch (error) {
    logger.error('Error creating cashup:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to create cashup',
      error: error.message
    });
  }
});

// Update cashup
router.put('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const {
      cashup_date,
      opening_balance,
      total_cash_received,
      total_eft_received,
      total_card_received,
      total_expenses,
      closing_balance,
      reconciled_by,
      notes
    } = req.body;

    const result = await db.query(
      `UPDATE daily_cashup 
       SET cashup_date = $1, 
           opening_balance = $2, 
           total_cash_received = $3, 
           total_eft_received = $4, 
           total_card_received = $5,
           total_expenses = $6,
           closing_balance = $7,
           reconciled_by = $8, 
           notes = $9,
           updated_at = CURRENT_TIMESTAMP
       WHERE cashup_id = $10
       RETURNING *`,
      [cashup_date, opening_balance, total_cash_received, total_eft_received, total_card_received, total_expenses, closing_balance, reconciled_by, notes, id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Cashup not found'
      });
    }

    res.json({
      success: true,
      data: result.rows[0],
      message: 'Cashup updated successfully'
    });
  } catch (error) {
    logger.error('Error updating cashup:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to update cashup',
      error: error.message
    });
  }
});

// Reconcile cashup
router.patch('/:id/reconcile', async (req, res) => {
  try {
    const { id } = req.params;
    const { reconciled_by, status } = req.body;

    const result = await db.query(
      `UPDATE daily_cashup 
       SET reconciled_by = $1, status = $2, reconciled_at = CURRENT_TIMESTAMP
       WHERE cashup_id = $3
       RETURNING *`,
      [reconciled_by, status, id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Cashup not found'
      });
    }

    res.json({
      success: true,
      data: result.rows[0],
      message: 'Cashup reconciled successfully'
    });
  } catch (error) {
    logger.error('Error reconciling cashup:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to reconcile cashup',
      error: error.message
    });
  }
});

module.exports = router;
