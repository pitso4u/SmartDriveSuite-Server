const express = require('express');
const bcrypt = require('bcrypt');
const router = express.Router();
const db = require('../db');

router.post('/', async (req, res) => {
    const { username, password, full_name, date_of_birth, email } = req.body;

    // Validate required fields
    if (!username || !password || !full_name || !date_of_birth || !email) {
        return res.status(400).json({ message: 'All fields are required' });
    }

    try {
        const hashedPassword = await bcrypt.hash(password, 10);
        await db.query(
            'INSERT INTO learners (username, password, full_name, date_of_birth, email) VALUES ($1, $2, $3, $4, $5)',
            [username, hashedPassword, full_name, date_of_birth, email]
        );
        res.status(201).json({ message: 'Learner created successfully' });
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Internal server error' });
    }
});

router.get('/', async (req, res) => {
    try {
        const result = await db.query('SELECT * FROM learners');
        res.status(200).json(result);
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Internal server error' });
    }
});

router.get('/:id', async (req, res) => {
    const learnerId = req.params.id;
    try {
        const result = await db.query('SELECT * FROM learners WHERE learner_id = $1', [learnerId]);
        if (result.length === 0) {
            res.status(404).json({ message: 'Learner not found' });
        } else {
            res.status(200).json(result[0]);
        }
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Internal server error' });
    }
});

router.put('/:id', async (req, res) => {
    const learnerId = req.params.id;
    const { username, password, full_name, date_of_birth, email } = req.body;

    // Validate required fields
    if (!username || !password || !full_name || !date_of_birth || !email) {
        return res.status(400).json({ message: 'All fields are required' });
    }

    try {
        const hashedPassword = await bcrypt.hash(password, 10);
        await db.query(
            'UPDATE learners SET username = $1, password = $2, full_name = $3, date_of_birth = $4, email = $5 WHERE learner_id = $6',
            [username, hashedPassword, full_name, date_of_birth, email, learnerId]
        );
        res.status(200).json({ message: 'Learner updated successfully' });
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Internal server error' });
    }
});

router.delete('/:id', async (req, res) => {
    const learnerId = req.params.id;
    try {
        await db.query('DELETE FROM learners WHERE learner_id = $1', [learnerId]);
        res.status(200).json({ message: 'Learner deleted successfully' });
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Internal server error' });
    }
});

module.exports = router;
