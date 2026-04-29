const express = require('express');
const router = express.Router();
const db = require('../db');  // Fixed path to database module

// Get all packages
router.get('/', async (req, res) => {
    try {
        const result = await db.query('SELECT * FROM packages');
        res.json(result.rows); // Use result.rows
    } catch (error) {
        console.error('Error fetching packages:', error);
        res.status(500).json({ message: 'Internal server error' });
    }
});

// Get a specific package by ID
router.get('/:id', async (req, res) => {
    const packageId = req.params.id;
    try {
        const result = await db.query('SELECT * FROM packages WHERE id = $1', [packageId]);
        if (result.rows.length === 0) {
            return res.status(404).json({ message: 'Package not found' });
        }
        res.json(result.rows[0]); // Use result.rows[0]
    } catch (error) {
        console.error('Error fetching package:', error);
        res.status(500).json({ message: 'Internal server error' });
    }
});

// Create a new package
router.post('/', async (req, res) => {
    const { name, duration_days, total_tests } = req.body;
    try {
        const result = await db.query(
            'INSERT INTO packages (name, duration_days, total_tests) VALUES ($1, $2, $3) RETURNING *',
            [name, duration_days, total_tests]
        );
        res.status(201).json(result.rows[0]); // Use result.rows[0]
    } catch (error) {
        console.error('Error creating package:', error);
        res.status(500).json({ message: 'Internal server error' });
    }
});

// Update a package
router.put('/:id', async (req, res) => {
    const packageId = req.params.id;
    const { name, duration_days, total_tests } = req.body;
    try {
        const result = await db.query(
            'UPDATE packages SET name = $1, duration_days = $2, total_tests = $3 WHERE id = $4 RETURNING *',
            [name, duration_days, total_tests, packageId]
        );
        if (result.rows.length === 0) {
            return res.status(404).json({ message: 'Package not found' });
        }
        res.json(result.rows[0]); // Use result.rows[0]
    } catch (error) {
        console.error('Error updating package:', error);
        res.status(500).json({ message: 'Internal server error' });
    }
});

// Delete a package
router.delete('/:id', async (req, res) => {
    const packageId = req.params.id;
    try {
        const result = await db.query('DELETE FROM packages WHERE id = $1 RETURNING *', [packageId]);
        if (result.rows.length === 0) {
            return res.status(404).json({ message: 'Package not found' });
        }
        res.json({ message: 'Package deleted successfully' });
    } catch (error) {
        console.error('Error deleting package:', error);
        res.status(500).json({ message: 'Internal server error' });
    }
});
module.exports = router;
