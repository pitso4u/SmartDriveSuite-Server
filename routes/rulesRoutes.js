const express = require('express');
const router = express.Router();
const { query } = require('../db'); // Assuming 'query' is an instance of Pool or Client from 'pg'
const logger = require('../logger');
const { normalizeImageUrl } = require('../utils/normalizeImageUrl');

// Create a new rule
router.post('/', async (req, res) => {
    const { question_text, image_url, has_image, option1, option2, option3, correct_option } = req.body;
    
    try {
        const normalizedImageUrl = normalizeImageUrl(image_url, logger);
        const sanitizedHasImage = Boolean(has_image) || Boolean(normalizedImageUrl);

        const result = await query(
            'INSERT INTO rules (question_text, image_url, has_image, option1, option2, option3, correct_option) VALUES ($1, $2, $3, $4, $5, $6, $7) RETURNING question_id',
            [question_text, normalizedImageUrl, sanitizedHasImage, option1, option2, option3, correct_option]
        );
        
        const newQuestionId = result.rows[0].question_id;
        
        res.status(201).json({ message: 'Rule created successfully', question_id: newQuestionId });
    } catch (err) {
        console.error(err);
        res.status(500).json({ message: 'Internal server error' });
    }
});
// Get all rules
router.get('/', async (req, res) => {
    try {
        const result = await query('SELECT * FROM rules');
        
        if (result.rows.length === 0) {
            return res.status(404).json({ message: 'No rules found' });
        }

        res.json(result.rows);
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'An error occurred while fetching rules' });
    }
});

// Get a specific rule by ID
router.get('/:id', async (req, res) => {
    const ruleId = req.params.id;
    try {
        const result = await query('SELECT * FROM rules WHERE question_id = $1', [ruleId]);
        if (result.rows.length === 0) {
            res.status(404).json({ message: 'Rule not found' });
        } else {
            res.status(200).json(result.rows[0]);
        }
    } catch (err) {
        console.error(err);
        res.status(500).json({ message: 'Internal server error' });
    }
});

// Update a rule by ID
router.put('/:id', async (req, res) => {
    const ruleId = req.params.id;
    const { question_text, image_url, has_image, option1, option2, option3, correct_option } = req.body;
    try {
        const normalizedImageUrl = normalizeImageUrl(image_url, logger);
        await query(
            'UPDATE rules SET question_text = $1, image_url = $2, has_image = $3, option1 = $4, option2 = $5, option3 = $6, correct_option = $7 WHERE question_id = $8',
            [question_text, normalizedImageUrl, Boolean(has_image) || Boolean(normalizedImageUrl), option1, option2, option3, correct_option, ruleId]
        );
        res.status(200).json({ message: 'Rule updated successfully' });
    } catch (err) {
        console.error('Error updating rule:', err);
        res.status(500).json({ message: 'Internal server error' });
    }
});

// Delete a rule by ID
router.delete('/:id', async (req, res) => {
    const ruleId = req.params.id;
    try {
        await query('DELETE FROM rules WHERE question_id = $1', [ruleId]);
        res.status(200).json({ message: 'Rule deleted successfully' });
    } catch (err) {
        console.error(err);
        res.status(500).json({ message: 'Internal server error' });
    }
});

module.exports = router;
