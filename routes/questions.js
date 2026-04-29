const express = require('express');
const router = express.Router();
const db = require('../db'); // Import the correct db module

// Fetch questions from specified table
router.get('/:table', async (req, res) => {
    const { table } = req.params;
    const { count } = req.query;

    const validTables = ['controls', 'rules', 'signs'];
    if (!validTables.includes(table) || !count || isNaN(parseInt(count, 10))) {
        return res.status(400).json({ message: 'Invalid request parameters' });
    }

    const numQuestions = parseInt(count, 10);

    try {
        const result = await db.query(
            `SELECT * FROM ${table} `,
        );
        res.status(200).json(result.rows);
    } catch (err) {
        console.error('Error fetching questions:', err);
        res.status(500).json({ message: 'Internal server error' });
    }
});

module.exports = router;
