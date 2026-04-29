const express = require('express');
const router = express.Router();
const { query } = require('../db');
const logger = require('../logger');
const { normalizeImageUrl } = require('../utils/normalizeImageUrl');

router.post('/', async (req, res) => {
    const { question_text, image_url, has_image, option1, option2, option3, correct_option } = req.body;
    
    try {
        const normalizedImageUrl = normalizeImageUrl(image_url, logger);
        const sanitizedHasImage = Boolean(has_image) || Boolean(normalizedImageUrl);

        const result = await query(
            'INSERT INTO controls (question_text, image_url, has_image, option1, option2, option3, correct_option) VALUES ($1, $2, $3, $4, $5, $6, $7) RETURNING question_id',
            [question_text, normalizedImageUrl, sanitizedHasImage, option1, option2, option3, correct_option]
        );
        
        const newQuestionId = result.rows[0].question_id;
        
        res.status(201).json({ message: 'control created successfully', question_id: newQuestionId });
    } catch (err) {
        console.error(err);
        res.status(500).json({ message: 'Internal server error' });
    }
});

// Get all controls
router.get('/', async (req, res) => {
    try {
        const results = await query('SELECT * FROM controls');
        if (!results || results.rows.length === 0) {
            return res.status(404).json({ message: 'No controls found' });
        }
        res.json(results.rows);
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'An error occurred while fetching controls' });
    }
});

// Get a specific control by ID
router.get('/:id', async (req, res) => {
    const controlId = req.params.id;
    try {
        const result = await query('SELECT * FROM controls WHERE question_id = $1', [controlId]);
        if (result.rows.length === 0) {
            res.status(404).json({ message: 'Control not found' });
        } else {
            res.status(200).json(result.rows[0]);
        }
    } catch (err) {
        console.error(err);
        res.status(500).json({ message: 'Internal server error' });
    }
});

// Update a control by ID
// Update a control by ID
router.put('/:id', async (req, res) => {
    // Log the incoming request with the control ID
    const controlId = req.params.id;
    console.log(`Received PUT request to update control with ID: ${controlId}`);
    
    // Log the request body content for debugging
    const { question_text, image_url, has_image, option1, option2, option3, correct_option } = req.body;
    console.log('Request body:', { question_text, image_url, has_image, option1, option2, option3, correct_option });

    try {
        // Log the query execution step
        console.log('Executing SQL query to update control...');
        
        const normalizedImageUrl = normalizeImageUrl(image_url, logger);
        await query(
            'UPDATE controls SET question_text = $1, image_url = $2, has_image = $3, option1 = $4, option2 = $5, option3 = $6, correct_option = $7 WHERE question_id = $8',
            [
                question_text,
                normalizedImageUrl,
                Boolean(has_image) || Boolean(normalizedImageUrl),
                option1,
                option2,
                option3,
                correct_option,
                controlId
            ]
        );

        // Log success message after query execution
        console.log(`Control with ID ${controlId} updated successfully`);

        // Send success response to the client
        res.status(200).json({ message: 'Control updated successfully' });

    } catch (err) {
        // Log the error if the query fails
        console.error('Error updating control:', err);
        
        // Send error response to the client
        res.status(500).json({ message: 'Internal server error' });
    }
});


// Delete a control by ID
router.delete('/:id', async (req, res) => {
    const controlId = req.params.id;
    try {
        await query('DELETE FROM controls WHERE question_id = $1', [controlId]);
        res.status(200).json({ message: 'Control deleted successfully' });
    } catch (err) {
        console.error(err);
        res.status(500).json({ message: 'Internal server error' });
    }
});

module.exports = router;