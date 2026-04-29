/**
 * Finance Routes
 * Handles transactions, receipts, contracts, expenses, payslips, and financial reports
 */

const express = require('express');
const router = express.Router();
const { query } = require('../db');
const logger = require('../logger');
const crypto = require('crypto');

// ============================================
// TRANSACTIONS
// ============================================

// GET /finance/transactions - Get all transactions
router.get('/transactions', async (req, res) => {
    try {
        const result = await query(`
            SELECT 
                t.*,
                l.full_name as learner_name
            FROM transactions t
            LEFT JOIN learners l ON t.learner_id = l.learner_id
            ORDER BY t.created_at DESC
        `);

        res.json({
            status: 'success',
            data: result.rows
        });
    } catch (error) {
        logger.error('Error fetching transactions:', error);
        res.status(500).json({
            status: 'error',
            message: 'Failed to fetch transactions'
        });
    }
});

// GET /finance/transactions/:id - Get single transaction
router.get('/transactions/:id', async (req, res) => {
    try {
        const { id } = req.params;
        
        const result = await query(`
            SELECT 
                t.*,
                l.full_name as learner_name
            FROM transactions t
            LEFT JOIN learners l ON t.learner_id = l.learner_id
            WHERE t.id = $1
        `, [id]);

        if (result.rows.length === 0) {
            return res.status(404).json({
                status: 'error',
                message: 'Transaction not found'
            });
        }

        res.json({
            status: 'success',
            data: result.rows[0]
        });
    } catch (error) {
        logger.error('Error fetching transaction:', error);
        res.status(500).json({
            status: 'error',
            message: 'Failed to fetch transaction'
        });
    }
});

// POST /finance/transactions - Create new transaction
router.post('/transactions', async (req, res) => {
    try {
        const { learner_id, type, amount, method, reference, description } = req.body;

        // Validation
        if (!learner_id || !type || !amount || !method) {
            return res.status(400).json({
                status: 'error',
                message: 'Missing required fields: learner_id, type, amount, method'
            });
        }

        if (!['payment', 'refund'].includes(type)) {
            return res.status(400).json({
                status: 'error',
                message: 'Invalid transaction type. Must be payment or refund'
            });
        }

        if (!['cash', 'card', 'eft', 'other'].includes(method)) {
            return res.status(400).json({
                status: 'error',
                message: 'Invalid payment method'
            });
        }

        // Generate reference if not provided
        const finalReference = reference || `${method.toUpperCase()}-${Date.now()}`;

        const result = await query(`
            INSERT INTO transactions (learner_id, type, amount, method, reference, description, status)
            VALUES ($1, $2, $3, $4, $5, $6, 'completed')
            RETURNING *
        `, [learner_id, type, amount, method, finalReference, description]);

        logger.info(`Transaction created: ${result.rows[0].id}`);

        res.status(201).json({
            status: 'success',
            message: 'Transaction created successfully',
            data: result.rows[0]
        });
    } catch (error) {
        logger.error('Error creating transaction:', error);
        res.status(500).json({
            status: 'error',
            message: 'Failed to create transaction'
        });
    }
});

// GET /finance/transactions/learner/:learnerId - Get transactions for a learner
router.get('/transactions/learner/:learnerId', async (req, res) => {
    try {
        const { learnerId } = req.params;
        
        const result = await query(`
            SELECT * FROM transactions
            WHERE learner_id = $1
            ORDER BY created_at DESC
        `, [learnerId]);

        res.json({
            status: 'success',
            data: result.rows
        });
    } catch (error) {
        logger.error('Error fetching learner transactions:', error);
        res.status(500).json({
            status: 'error',
            message: 'Failed to fetch transactions'
        });
    }
});

// ============================================
// RECEIPTS
// ============================================

// GET /finance/receipts - Get all receipts
router.get('/receipts', async (req, res) => {
    try {
        const result = await query(`
            SELECT 
                r.*,
                t.amount,
                t.method,
                l.full_name as learner_name
            FROM receipts r
            JOIN transactions t ON r.transaction_id = t.id
            LEFT JOIN learners l ON t.learner_id = l.learner_id
            ORDER BY r.issued_at DESC
        `);

        res.json({
            status: 'success',
            data: result.rows
        });
    } catch (error) {
        logger.error('Error fetching receipts:', error);
        res.status(500).json({
            status: 'error',
            message: 'Failed to fetch receipts'
        });
    }
});

// POST /finance/receipts/generate - Generate receipt for transaction
router.post('/receipts/generate', async (req, res) => {
    try {
        const { transactionId } = req.body;

        if (!transactionId) {
            return res.status(400).json({
                status: 'error',
                message: 'Transaction ID is required'
            });
        }

        // Get next receipt number
        const seqResult = await query('SELECT nextval(\'receipt_number_seq\') as next_num');
        const receiptNumber = `RCP-${new Date().getFullYear()}-${String(seqResult.rows[0].next_num).padStart(6, '0')}`;

        // Create receipt record (PDF generation would be done here in production)
        const result = await query(`
            INSERT INTO receipts (transaction_id, receipt_number, issued_at)
            VALUES ($1, $2, CURRENT_TIMESTAMP)
            RETURNING *
        `, [transactionId, receiptNumber]);

        logger.info(`Receipt generated: ${receiptNumber}`);

        res.status(201).json({
            status: 'success',
            message: 'Receipt generated successfully',
            receipt: result.rows[0]
        });
    } catch (error) {
        logger.error('Error generating receipt:', error);
        res.status(500).json({
            status: 'error',
            message: 'Failed to generate receipt'
        });
    }
});

// ============================================
// CONTRACTS
// ============================================

// GET /finance/contracts - Get all contracts
router.get('/contracts', async (req, res) => {
    try {
        const result = await query(`
            SELECT 
                c.*,
                l.full_name as learner_name
            FROM contracts c
            LEFT JOIN learners l ON c.learner_id = l.learner_id
            ORDER BY c.created_at DESC
        `);

        res.json({
            status: 'success',
            data: result.rows
        });
    } catch (error) {
        logger.error('Error fetching contracts:', error);
        res.status(500).json({
            status: 'error',
            message: 'Failed to fetch contracts'
        });
    }
});

// POST /finance/contracts/generate - Generate contract for learner
router.post('/contracts/generate', async (req, res) => {
    try {
        const { learnerId } = req.body;

        if (!learnerId) {
            return res.status(400).json({
                status: 'error',
                message: 'Learner ID is required'
            });
        }

        // Get next contract number
        const seqResult = await query('SELECT nextval(\'contract_number_seq\') as next_num');
        const contractNumber = `CON-${new Date().getFullYear()}-${String(seqResult.rows[0].next_num).padStart(6, '0')}`;

        // Create contract record
        const result = await query(`
            INSERT INTO contracts (learner_id, contract_number, status)
            VALUES ($1, $2, 'pending')
            RETURNING *
        `, [learnerId, contractNumber]);

        logger.info(`Contract generated: ${contractNumber}`);

        res.status(201).json({
            status: 'success',
            message: 'Contract generated successfully',
            contract: result.rows[0]
        });
    } catch (error) {
        logger.error('Error generating contract:', error);
        res.status(500).json({
            status: 'error',
            message: 'Failed to generate contract'
        });
    }
});

// PUT /finance/contracts/:id/status - Update contract status
router.put('/contracts/:id/status', async (req, res) => {
    try {
        const { id } = req.params;
        const { status } = req.body;

        if (!['pending', 'signed', 'cancelled'].includes(status)) {
            return res.status(400).json({
                status: 'error',
                message: 'Invalid status'
            });
        }

        const result = await query(`
            UPDATE contracts 
            SET status = $1,
                signed_at = CASE WHEN $1 = 'signed' THEN CURRENT_TIMESTAMP ELSE signed_at END
            WHERE id = $2
            RETURNING *
        `, [status, id]);

        res.json({
            status: 'success',
            message: 'Contract status updated',
            data: result.rows[0]
        });
    } catch (error) {
        logger.error('Error updating contract status:', error);
        res.status(500).json({
            status: 'error',
            message: 'Failed to update contract status'
        });
    }
});

// ============================================
// EXPENSES
// ============================================

// GET /finance/expenses - Get all expenses
router.get('/expenses', async (req, res) => {
    try {
        const result = await query(`
            SELECT * FROM expenses
            ORDER BY date DESC, created_at DESC
        `);

        res.json({
            status: 'success',
            data: result.rows
        });
    } catch (error) {
        logger.error('Error fetching expenses:', error);
        res.status(500).json({
            status: 'error',
            message: 'Failed to fetch expenses'
        });
    }
});

// POST /finance/expenses - Create new expense
router.post('/expenses', async (req, res) => {
    try {
        const { date, category, vendor, amount, reference, description, periodicity } = req.body;

        if (!date || !category || !amount) {
            return res.status(400).json({
                status: 'error',
                message: 'Missing required fields: date, category, amount'
            });
        }

        const result = await query(`
            INSERT INTO expenses (date, category, vendor, amount, reference, description, periodicity)
            VALUES ($1, $2, $3, $4, $5, $6, $7)
            RETURNING *
        `, [date, category, vendor, amount, reference, description, periodicity || 'one_time']);

        logger.info(`Expense created: ${result.rows[0].id}`);

        res.status(201).json({
            status: 'success',
            message: 'Expense created successfully',
            data: result.rows[0]
        });
    } catch (error) {
        logger.error('Error creating expense:', error);
        res.status(500).json({
            status: 'error',
            message: 'Failed to create expense'
        });
    }
});

// PUT /finance/expenses/:id - Update expense
router.put('/expenses/:id', async (req, res) => {
    try {
        const { id } = req.params;
        const { date, category, vendor, amount, reference, description, periodicity } = req.body;

        const result = await query(`
            UPDATE expenses 
            SET date = $1, category = $2, vendor = $3, amount = $4, 
                reference = $5, description = $6, periodicity = $7
            WHERE id = $8
            RETURNING *
        `, [date, category, vendor, amount, reference, description, periodicity, id]);

        res.json({
            status: 'success',
            message: 'Expense updated successfully',
            data: result.rows[0]
        });
    } catch (error) {
        logger.error('Error updating expense:', error);
        res.status(500).json({
            status: 'error',
            message: 'Failed to update expense'
        });
    }
});

// POST /finance/expenses/:id/approve - Approve expense
router.post('/expenses/:id/approve', async (req, res) => {
    try {
        const { id } = req.params;

        const result = await query(`
            UPDATE expenses 
            SET approved_at = CURRENT_TIMESTAMP
            WHERE id = $1
            RETURNING *
        `, [id]);

        res.json({
            status: 'success',
            message: 'Expense approved',
            data: result.rows[0]
        });
    } catch (error) {
        logger.error('Error approving expense:', error);
        res.status(500).json({
            status: 'error',
            message: 'Failed to approve expense'
        });
    }
});

// DELETE /finance/expenses/:id - Delete expense
router.delete('/expenses/:id', async (req, res) => {
    try {
        const { id } = req.params;

        await query('DELETE FROM expenses WHERE id = $1', [id]);

        res.json({
            status: 'success',
            message: 'Expense deleted successfully'
        });
    } catch (error) {
        logger.error('Error deleting expense:', error);
        res.status(500).json({
            status: 'error',
            message: 'Failed to delete expense'
        });
    }
});

// ============================================
// REPORTS
// ============================================

// GET /finance/reports/daily/:date - Daily financial summary
router.get('/reports/daily/:date', async (req, res) => {
    try {
        const { date } = req.params;

        const [income, expenses, transactions] = await Promise.all([
            query(`
                SELECT COALESCE(SUM(amount), 0) as total
                FROM transactions
                WHERE type = 'payment' 
                AND status = 'completed'
                AND DATE(created_at) = $1
            `, [date]),
            query(`
                SELECT COALESCE(SUM(amount), 0) as total
                FROM expenses
                WHERE DATE(date) = $1
            `, [date]),
            query(`
                SELECT COUNT(*) as count
                FROM transactions
                WHERE DATE(created_at) = $1
            `, [date])
        ]);

        const totalIncome = parseFloat(income.rows[0].total);
        const totalExpenses = parseFloat(expenses.rows[0].total);

        res.json({
            status: 'success',
            data: {
                date,
                totalIncome,
                totalExpenses,
                netProfit: totalIncome - totalExpenses,
                transactionCount: parseInt(transactions.rows[0].count)
            }
        });
    } catch (error) {
        logger.error('Error fetching daily report:', error);
        res.status(500).json({
            status: 'error',
            message: 'Failed to fetch daily report'
        });
    }
});

// GET /finance/reports/monthly/:year/:month - Monthly financial summary
router.get('/reports/monthly/:year/:month', async (req, res) => {
    try {
        const { year, month } = req.params;
        const startDate = `${year}-${String(month).padStart(2, '0')}-01`;
        const endDate = `${year}-${String(month).padStart(2, '0')}-31`;

        const [income, expenses, transactions, paymentMethods] = await Promise.all([
            query(`
                SELECT COALESCE(SUM(amount), 0) as total
                FROM transactions
                WHERE type = 'payment' 
                AND status = 'completed'
                AND DATE(created_at) BETWEEN $1 AND $2
            `, [startDate, endDate]),
            query(`
                SELECT COALESCE(SUM(amount), 0) as total
                FROM expenses
                WHERE date BETWEEN $1 AND $2
            `, [startDate, endDate]),
            query(`
                SELECT COUNT(*) as count
                FROM transactions
                WHERE DATE(created_at) BETWEEN $1 AND $2
            `, [startDate, endDate]),
            query(`
                SELECT 
                    method,
                    COALESCE(SUM(amount), 0) as total
                FROM transactions
                WHERE type = 'payment'
                AND status = 'completed'
                AND DATE(created_at) BETWEEN $1 AND $2
                GROUP BY method
            `, [startDate, endDate])
        ]);

        const totalIncome = parseFloat(income.rows[0].total);
        const totalExpenses = parseFloat(expenses.rows[0].total);

        const paymentMethodsObj = {};
        paymentMethods.rows.forEach(row => {
            paymentMethodsObj[row.method] = parseFloat(row.total);
        });

        res.json({
            status: 'success',
            data: {
                year: parseInt(year),
                month: parseInt(month),
                totalIncome,
                totalExpenses,
                netProfit: totalIncome - totalExpenses,
                transactionCount: parseInt(transactions.rows[0].count),
                paymentMethods: paymentMethodsObj
            }
        });
    } catch (error) {
        logger.error('Error fetching monthly report:', error);
        res.status(500).json({
            status: 'error',
            message: 'Failed to fetch monthly report'
        });
    }
});

// GET /finance/reports/yearly/:year - Yearly financial summary
router.get('/reports/yearly/:year', async (req, res) => {
    try {
        const { year } = req.params;
        const startDate = `${year}-01-01`;
        const endDate = `${year}-12-31`;

        const [income, expenses, transactions] = await Promise.all([
            query(`
                SELECT COALESCE(SUM(amount), 0) as total
                FROM transactions
                WHERE type = 'payment' 
                AND status = 'completed'
                AND DATE(created_at) BETWEEN $1 AND $2
            `, [startDate, endDate]),
            query(`
                SELECT COALESCE(SUM(amount), 0) as total
                FROM expenses
                WHERE date BETWEEN $1 AND $2
            `, [startDate, endDate]),
            query(`
                SELECT COUNT(*) as count
                FROM transactions
                WHERE DATE(created_at) BETWEEN $1 AND $2
            `, [startDate, endDate])
        ]);

        const totalIncome = parseFloat(income.rows[0].total);
        const totalExpenses = parseFloat(expenses.rows[0].total);

        res.json({
            status: 'success',
            data: {
                year: parseInt(year),
                totalIncome,
                totalExpenses,
                netProfit: totalIncome - totalExpenses,
                transactionCount: parseInt(transactions.rows[0].count)
            }
        });
    } catch (error) {
        logger.error('Error fetching yearly report:', error);
        res.status(500).json({
            status: 'error',
            message: 'Failed to fetch yearly report'
        });
    }
});

// ============================================
// PAYSLIPS
// ============================================

// GET /finance/payslips - Get all payslips
router.get('/payslips', async (req, res) => {
    try {
        const result = await query(`
            SELECT 
                p.*,
                i.instructor_name
            FROM payslips p
            JOIN instructors i ON p.instructor_id = i.instructor_id
            ORDER BY p.created_at DESC
        `);

        res.json({
            status: 'success',
            data: result.rows
        });
    } catch (error) {
        logger.error('Error fetching payslips:', error);
        res.status(500).json({
            status: 'error',
            message: 'Failed to fetch payslips'
        });
    }
});

// POST /finance/payslips/generate - Generate payslip
router.post('/payslips/generate', async (req, res) => {
    try {
        const { instructorId, periodStart, periodEnd } = req.body;

        if (!instructorId || !periodStart || !periodEnd) {
            return res.status(400).json({
                status: 'error',
                message: 'Missing required fields: instructorId, periodStart, periodEnd'
            });
        }

        // Get instructor details including hourly rate
        const instructorResult = await query(`
            SELECT instructor_id, instructor_name, hourly_rate
            FROM instructors
            WHERE instructor_id = $1
        `, [instructorId]);

        if (instructorResult.rows.length === 0) {
            return res.status(404).json({
                status: 'error',
                message: 'Instructor not found'
            });
        }

        const instructor = instructorResult.rows[0];
        const hourlyRate = parseFloat(instructor.hourly_rate) || 0;

        // Calculate lessons completed in period
        const lessonsResult = await query(`
            SELECT 
                COUNT(*) as lessons_count,
                COALESCE(SUM(duration_minutes), 0) as total_minutes
            FROM lessons
            WHERE instructor_id = $1
            AND status = 'completed'
            AND DATE(start_time) BETWEEN $2 AND $3
        `, [instructorId, periodStart, periodEnd]);

        const lessonsCompleted = parseInt(lessonsResult.rows[0].lessons_count);
        const totalMinutes = parseFloat(lessonsResult.rows[0].total_minutes);
        const hoursWorked = totalMinutes / 60;
        const grossPay = hoursWorked * hourlyRate;
        const deductions = 0; // Can be customized
        const netPay = grossPay - deductions;

        // Create payslip
        const result = await query(`
            INSERT INTO payslips (
                instructor_id, period_start, period_end, 
                gross_pay, deductions, net_pay, 
                hours_worked, lessons_completed
            )
            VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
            RETURNING *
        `, [instructorId, periodStart, periodEnd, grossPay, deductions, netPay, hoursWorked, lessonsCompleted]);

        logger.info(`Payslip generated for instructor ${instructorId}`);

        res.status(201).json({
            status: 'success',
            message: 'Payslip generated successfully',
            payslip: result.rows[0]
        });
    } catch (error) {
        logger.error('Error generating payslip:', error);
        res.status(500).json({
            status: 'error',
            message: 'Failed to generate payslip'
        });
    }
});

module.exports = router;


