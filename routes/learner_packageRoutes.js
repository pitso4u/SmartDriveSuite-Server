const express = require('express');
const router = express.Router();
const db = require('../db'); // Fixed import to match other routes

// Middleware to parse JSON request bodies
router.use(express.json());

// Create a new learner package
router.post('/', async (req, res) => {
    const { learner_id, package_id, start_date, tests_remaining, days_remaining, package_completed, end_date } = req.body;

    if (!learner_id || !package_id || !start_date || !tests_remaining || !days_remaining || !package_completed || !end_date) {
        return res.status(400).json({ message: 'All fields are required' });
    }

    try {
        const query = `
            INSERT INTO learner_packages (learner_id, package_id, start_date, tests_remaining, days_remaining, package_completed, end_date)
            VALUES ($1, $2, $3, $4, $5, $6, $7) RETURNING *`;
        const values = [learner_id, package_id, start_date, tests_remaining, days_remaining, package_completed, end_date];
        const result = await db.query(query, values);
        const newPackage = result.rows[0];
        res.status(201).json({ message: 'Learner package created successfully', learnerPackage: newPackage });
    } catch (error) {
        console.error('Error during learner package creation:', error);
        res.status(500).json({ message: 'Internal server error' });
    }
});

// Read all learner packages
router.get('/', async (req, res) => {
    try {
        const query = `SELECT * FROM learner_packages`;
        const result = await db.query(query);
        res.status(200).json(result.rows);
    } catch (error) {
        console.error('Error fetching learner packages:', error);
        res.status(500).json({ message: 'Internal server error' });
    }
});

// Read a specific learner package by ID
router.get('/:id', async (req, res) => {
    const learnerPackageId = req.params.id;

    try {
        const query = `SELECT * FROM learner_packages WHERE learner_packages_id = $1`;
        const result = await db.query(query, [learnerPackageId]);

        if (result.rows.length === 0) {
            return res.status(404).json({ message: 'Learner package not found' });
        }

        res.status(200).json(result.rows[0]);
    } catch (error) {
        console.error('Error fetching learner package by ID:', error);
        res.status(500).json({ message: 'Internal server error' });
    }
});

// Update a learner package by ID
router.put('/:id', async (req, res) => {
    const learnerPackageId = req.params.id;
    const { learner_id, package_id, start_date, tests_remaining, days_remaining, package_completed, end_date } = req.body;

    if (!learner_id || !package_id || !start_date || !tests_remaining || !days_remaining || !package_completed || !end_date) {
        return res.status(400).json({ message: 'All fields are required' });
    }

    try {
        const query = `
            UPDATE learner_packages
            SET learner_id = $1, package_id = $2, start_date = $3, tests_remaining = $4, days_remaining = $5, package_completed = $6, end_date = $7
            WHERE learner_packages_id = $8`;
        const values = [learner_id, package_id, start_date, tests_remaining, days_remaining, package_completed, end_date, learnerPackageId];
        const result = await db.query(query, values);

        if (result.rowCount === 0) {
            return res.status(404).json({ message: 'Learner package not found' });
        }
        res.status(200).json({ message: 'Learner package updated successfully' });
    } catch (error) {
        console.error('Error updating learner package:', error);
        res.status(500).json({ message: 'Internal server error' });
    }
});

// Delete a learner package by ID
router.delete('/:id', async (req, res) => {
    const learnerPackageId = req.params.id;

    try {
        const query = `DELETE FROM learner_packages WHERE learner_packages_id = $1`;
        const result = await db.query(query, [learnerPackageId]);

        if (result.rowCount === 0) {
            return res.status(404).json({ message: 'Learner package not found' });
        }
        res.status(200).json({ message: 'Learner package deleted successfully' });
    } catch (error) {
        console.error('Error deleting learner package:', error);
        res.status(500).json({ message: 'Internal server error' });
    }
});

module.exports = router;
