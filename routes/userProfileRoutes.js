const express = require('express');
const router = express.Router();
const { query } = require('../db'); // Assuming db connection setup is similar

// IMPORTANT: These routes assume an authentication middleware
// has run and populated req.user (or req.learner) with the authenticated user's details,
// including req.user.learner_id or req.learner.id.
// If your authentication setup is different, this will need adjustment.
// Example: router.use(authenticateToken); // where authenticateToken is your auth middleware

// GET current user's schedule
router.get('/me/schedule', async (req, res) => {
    // Attempt to get learnerId from common request properties set by auth middleware
    const learnerId = req.user ? req.user.learner_id : (req.learner ? req.learner.id : null);

    if (!learnerId) {
        // This should ideally be caught by a global authentication middleware if a route requires auth
        return res.status(401).json({ status: "error", message: "Unauthorized: User not authenticated or learner ID not found." });
    }

    try {
        console.log(`Fetching schedules for authenticated learner_id: ${learnerId}`);
        const queryString = `
            SELECT 
                s.schedule_id, 
                s.learner_id, 
                l.full_name as learner_name, 
                s.session_date, 
                s.session_start_time, 
                s.session_end_time, 
                s.attended_days
            FROM schedule s
            JOIN learners l ON s.learner_id = l.learner_id
            WHERE s.learner_id = $1
            ORDER BY s.session_date, s.session_start_time;
        `;
        
        const result = await query(queryString, [learnerId]);
        
        const formattedResult = result.rows.map(schedule => ({
            schedule_id: schedule.schedule_id,
            learner_id: schedule.learner_id,
            learner_name: schedule.learner_name,
            session_date: new Date(schedule.session_date).toLocaleDateString('en-GB'), // Format as dd/MM/yyyy
            session_start_time: schedule.session_start_time,
            session_end_time: schedule.session_end_time,
            attended_days: schedule.attended_days
        }));

        console.log(`Fetched ${formattedResult.length} schedules for learner ${learnerId}.`);
        res.status(200).json({ status: "success", data: formattedResult });

    } catch (error) {
        console.error(`Error fetching schedules for learner ${learnerId}:`, error);
        res.status(500).json({ status: "error", message: 'Internal server error', error: error.message });
    }
});

// GET current user's progress
router.get('/me/progress', async (req, res) => {
    const learnerId = req.user ? req.user.learner_id : (req.learner ? req.learner.id : null);

    if (!learnerId) {
        return res.status(401).json({ status: "error", message: "Unauthorized: User not authenticated or learner ID not found." });
    }

    try {
        console.log(`Fetching progress for authenticated learner_id: ${learnerId}`);
        const queryString = `
            SELECT 
                progress_id, 
                learner_id, 
                module_name, 
                quiz_score, 
                completion_status, 
                timestamp, 
                instructor_id, 
                session_date, 
                session_start_time, 
                session_end_time, 
                notes
            FROM progress_tracking
            WHERE learner_id = $1
            ORDER BY timestamp DESC; 
        `; // Ordered by most recent first
        
        const result = await query(queryString, [learnerId]);
        
        // Format dates if necessary, e.g., session_date, timestamp
        const formattedResult = result.rows.map(progress => ({
            ...progress,
            session_date: progress.session_date ? new Date(progress.session_date).toLocaleDateString('en-GB') : null,
            timestamp: progress.timestamp ? new Date(progress.timestamp).toISOString() : null
        }));

        console.log(`Fetched ${formattedResult.length} progress records for learner ${learnerId}.`);
        res.status(200).json({ status: "success", data: formattedResult });

    } catch (error) {
        console.error(`Error fetching progress for learner ${learnerId}:`, error);
        res.status(500).json({ status: "error", message: 'Internal server error', error: error.message });
    }
});

// POST new progress record for current user
router.post('/me/progress', async (req, res) => {
    const learnerId = req.user ? req.user.learner_id : (req.learner ? req.learner.id : null);

    if (!learnerId) {
        return res.status(401).json({ status: "error", message: "Unauthorized: User not authenticated or learner ID not found." });
    }

    const { 
        module_name, 
        quiz_score, 
        completion_status, 
        instructor_id = null, // Optional, defaults to null
        session_date = null,  // Optional
        session_start_time = null, // Optional
        session_end_time = null,   // Optional
        notes = null               // Optional
    } = req.body;

    // Basic validation
    if (!module_name || quiz_score === undefined || quiz_score === null || !completion_status) {
        return res.status(400).json({ status: "error", message: "Missing required fields: module_name, quiz_score, completion_status." });
    }
    if (typeof quiz_score !== 'number') {
        return res.status(400).json({ status: "error", message: "quiz_score must be a number." });
    }


    try {
        console.log(`Adding progress for authenticated learner_id: ${learnerId}`, req.body);
        const queryString = `
            INSERT INTO progress_tracking 
                (learner_id, module_name, quiz_score, completion_status, timestamp, instructor_id, session_date, session_start_time, session_end_time, notes)
            VALUES 
                ($1, $2, $3, $4, NOW(), $5, $6, $7, $8, $9)
            RETURNING *;
        `;
        
        const result = await query(queryString, [
            learnerId, 
            module_name, 
            quiz_score, 
            completion_status, 
            instructor_id,
            session_date, // Ensure this is in 'YYYY-MM-DD' format if it's a DATE type in PG, or handle conversion
            session_start_time,
            session_end_time,
            notes
        ]);
        
        const newProgressRecord = result.rows[0];
        // Format dates for response
        const formattedRecord = {
            ...newProgressRecord,
            session_date: newProgressRecord.session_date ? new Date(newProgressRecord.session_date).toLocaleDateString('en-GB') : null,
            timestamp: newProgressRecord.timestamp ? new Date(newProgressRecord.timestamp).toISOString() : null
        };


        console.log(`Progress record added for learner ${learnerId}:`, formattedRecord.progress_id);
        res.status(201).json({ status: "success", data: formattedRecord });

    } catch (error) {
        console.error(`Error adding progress for learner ${learnerId}:`, error);
        // Check for specific DB errors, e.g., foreign key violation for instructor_id if it's invalid
        if (error.constraint === 'progress_tracking_instructor_id_fkey') {
             return res.status(400).json({ status: "error", message: "Invalid instructor_id provided." });
        }
        res.status(500).json({ status: "error", message: 'Internal server error', error: error.message });
    }
});

module.exports = router;
