const express = require('express');
const router = express.Router();
const { query } = require('../db'); // Assuming 'query' is an instance of Pool or Client from 'pg'
const { generateDailyProgressReport } = require('../utils/progressReportUtils');

// Middleware to parse JSON request bodies
router.use(express.json());

// Create a new progress tracking record
router.post('/', async (req, res) => {
    const {
        learner_id,
        module_name,
        quiz_score,
        completion_status,
        timestamp,
        instructor_id,
        session_date,
        session_start_time,
        session_end_time,
        notes,
        correct_control,
        total_control,
        correct_rule,
        total_rule,
        correct_sign,
        total_sign
    } = req.body;

    try {
        await query(
            'INSERT INTO progress_tracking (learner_id, module_name, quiz_score, completion_status, timestamp, instructor_id, session_date, session_start_time, session_end_time, notes, correct_control, total_control, correct_rule, total_rule, correct_sign, total_sign) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16)',
            [
                learner_id,
                module_name,
                quiz_score,
                completion_status,
                timestamp,
                instructor_id,
                session_date,
                session_start_time,
                session_end_time,
                notes,
                correct_control,
                total_control,
                correct_rule,
                total_rule,
                correct_sign,
                total_sign
            ]
        );
        res.status(201).json({ 
            success: true,
            message: 'Progress tracking record created successfully' 
        });
    } catch (err) {
        console.error('Error creating progress tracking record:', err);
        res.status(500).json({ 
            success: false,
            message: 'Internal server error' 
        });
    }
});

// Fetch all progress tracking records with learner names
router.get('/', async (req, res) => {
    try {
        const result = await query(`
            SELECT 
                pt.*,
                l.full_name as learner_name,
                l.username as learner_username
            FROM progress_tracking pt
            LEFT JOIN learners l ON pt.learner_id = l.learner_id
            ORDER BY pt.timestamp DESC
        `);
        res.status(200).json({ 
            success: true,
            message: 'Progress tracking records fetched successfully',
            data: result.rows 
        });
    } catch (error) {
        console.error('Error fetching progress_tracking:', error);
        res.status(500).json({ success: false, message: 'Internal server error' });
    }
});

// Generate daily progress report
router.get('/reports/daily', async (req, res) => {
    try {
        const { date, location, match_registration: matchRegistrationQuery } = req.query;

        if (!date) {
            return res.status(400).json({ success: false, message: 'Query parameter "date" is required' });
        }

        const matchRegistrationDate = String(matchRegistrationQuery).toLowerCase() === 'true';

        const params = [date];
        const whereClauses = [
            'COALESCE(pt.session_date::date, pt.timestamp::date) = $1'
        ];

        if (location) {
            const locationIndex = params.push(`%${location}%`);
            whereClauses.push(`(
                COALESCE(l.address, '') ILIKE $${locationIndex}
                OR COALESCE(pt.notes, '') ILIKE $${locationIndex}
            )`);
        }

        if (matchRegistrationDate) {
            whereClauses.push('l.registration_date::date = $1');
        }

        const whereStatement = whereClauses.length ? `WHERE ${whereClauses.join(' AND ')}` : '';

        const result = await query(
            `SELECT 
                pt.*,
                l.full_name as learner_name,
                l.username as learner_username,
                l.registration_date,
                l.address
            FROM progress_tracking pt
            LEFT JOIN learners l ON pt.learner_id = l.learner_id
            ${whereStatement}
            ORDER BY l.full_name NULLS LAST, pt.module_name, pt.timestamp DESC`
        , params);

        const report = generateDailyProgressReport(result.rows, {
            date,
            location: location || null,
            matchRegistrationDate,
        });

        res.status(200).json({
            success: true,
            message: 'Daily progress report generated successfully',
            data: report,
        });
    } catch (error) {
        console.error('Error generating daily progress report:', error);
        res.status(500).json({ success: false, message: 'Internal server error' });
    }
});

// Fetch progress tracking record by learner ID with learner names
router.get('/learner/:learner_id', async (req, res) => {
    const learnerId = req.params.learner_id;
    if (isNaN(learnerId)) {
        return res.status(400).json({ success: false, message: 'Learner ID must be a number' });
    }

    try {
        const result = await query(`
            SELECT 
                pt.*,
                l.full_name as learner_name,
                l.username as learner_username
            FROM progress_tracking pt
            LEFT JOIN learners l ON pt.learner_id = l.learner_id
            WHERE pt.learner_id = $1
            ORDER BY pt.timestamp DESC
        `, [learnerId]);
        
        // Always return success: true, even with empty data
        res.status(200).json({ 
            success: true,
            message: 'Progress tracking records fetched successfully',
            data: result.rows 
        });
    } catch (error) {
        console.error('Error fetching progress tracking by learner ID:', error);
        res.status(500).json({ success: false, message: 'Internal server error' });
    }
});

// Fetch progress tracking record by ID with learner names
router.get('/:id', async (req, res) => {
    const progressId = req.params.id;
    if (isNaN(progressId)) {
        return res.status(400).json({ success: false, message: 'Progress ID must be a number' });
    }

    try {
        const result = await query(`
            SELECT 
                pt.*,
                l.full_name as learner_name,
                l.username as learner_username
            FROM progress_tracking pt
            LEFT JOIN learners l ON pt.learner_id = l.learner_id
            WHERE pt.progress_id = $1
        `, [progressId]);
        if (result.rows.length === 0) {
            return res.status(404).json({ 
                success: false,
                message: 'Progress tracking record not found' 
            });
        }
        res.status(200).json({ 
            success: true,
            message: 'Progress tracking record fetched successfully',
            data: result.rows[0] 
        });
    } catch (error) {
        console.error('Error fetching progress tracking by ID:', error);
        res.status(500).json({ success: false, message: 'Internal server error' });
    }
});

// Update a progress tracking record by ID
router.put('/:id', async (req, res) => {
    const progressId = req.params.id;
    const { 
        learner_id, 
        module_name, 
        quiz_score, 
        completion_status, 
        timestamp, 
        instructor_id, 
        session_date, 
        session_start_time, 
        session_end_time, 
        notes, 
        correct_control, 
        total_control, 
        correct_rule, 
        total_rule, 
        correct_sign, 
        total_sign 
    } = req.body;

    if (
        module_name == null || 
        quiz_score == null || 
        completion_status == null || 
        timestamp == null || 
        instructor_id == null || 
        session_date == null || 
        session_start_time == null || 
        session_end_time == null || 
        notes == null 
    ) {
        return res.status(400).json({ success: false, message: 'All fields are required' });
    }

    if (isNaN(progressId)) {
        return res.status(400).json({ success: false, message: 'Progress ID must be a number' });
    }

    try {
        await query(
            'UPDATE progress_tracking SET learner_id = $1, module_name = $2, quiz_score = $3, completion_status = $4, timestamp = $5, instructor_id = $6, session_date = $7, session_start_time = $8, session_end_time = $9, notes = $10, correct_control = $11, total_control = $12, correct_rule = $13, total_rule = $14, correct_sign = $15, total_sign = $16 WHERE progress_id = $17',
            [
                learner_id,
                module_name,
                quiz_score,
                completion_status,
                timestamp,
                instructor_id,
                session_date,
                session_start_time,
                session_end_time,
                notes,
                correct_control,
                total_control,
                correct_rule,
                total_rule,
                correct_sign,
                total_sign,
                progressId
            ]
        );
        res.status(200).json({ 
            success: true,
            message: 'Progress tracking record updated successfully' 
        });
    } catch (error) {
        console.error('Error updating progress tracking record:', error);
        res.status(500).json({ success: false, message: 'Internal server error' });
    }
});

// Delete a progress tracking record by ID
router.delete('/:id', async (req, res) => {
    const progressId = req.params.id;

    if (isNaN(progressId)) {
        return res.status(400).json({ success: false, message: 'Progress ID must be a number' });
    }

    try {
        await query('DELETE FROM progress_tracking WHERE progress_id = $1', [progressId]);
        res.status(200).json({ 
            success: true,
            message: 'Progress tracking record deleted successfully' 
        });
    } catch (error) {
        console.error('Error deleting progress tracking record:', error);
        res.status(500).json({ success: false, message: 'Internal server error' });
    }
});

module.exports = router;
