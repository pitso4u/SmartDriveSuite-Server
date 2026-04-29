const express = require('express');
const router = express.Router();
const { query } = require('../db');
const logger = require('../logger');
const { normalizeImageUrl } = require('../utils/normalizeImageUrl');

// Update signs table schema to use consistent types
const createTableQuery = `
CREATE TABLE IF NOT EXISTS signs (
    question_id SERIAL PRIMARY KEY,
    question_text VARCHAR(1000) NOT NULL,
    image_url VARCHAR(500),
    has_image BOOLEAN DEFAULT false,
    option1 VARCHAR(500) NOT NULL,
    option2 VARCHAR(500) NOT NULL,
    option3 VARCHAR(500) NOT NULL,
    correct_option INTEGER NOT NULL
);`;

// Initialize table
(async () => {
    try {
        await query(createTableQuery);
        logger.info('Signs table initialized successfully');
    } catch (err) {
        logger.error('Error initializing signs table:', err);
    }
})();

// Update a sign
router.put('/:id', async (req, res) => {
    const signId = req.params.id;
    const { 
        question_text, 
        image_url, 
        has_image, 
        option1, 
        option2, 
        option3, 
        correct_option 
    } = req.body;
    
    try {
        // Input validation
        if (!question_text || !option1 || !option2 || !option3 || typeof correct_option !== 'number') {
            return res.status(400).json({ message: 'Missing or invalid required fields' });
        }

        // Ensure text fields don't exceed VARCHAR limits
        if (question_text.length > 1000 || option1.length > 500 || 
            option2.length > 500 || option3.length > 500 || 
            (image_url && image_url.length > 500)) {
            return res.status(400).json({ message: 'Text field exceeds maximum length' });
        }

        // Check if sign exists and get current image info
        const currentResult = await query(
            'SELECT image_url, has_image FROM signs WHERE question_id = $1',
            [signId]
        );
        
        if (!currentResult.rows[0]) {
            return res.status(404).json({ message: 'Sign not found' });
        }

        const currentImageUrl = currentResult.rows[0].image_url;
        const normalizedCurrentImageUrl = normalizeImageUrl(currentImageUrl, logger);
        const normalizedIncomingImageUrl = normalizeImageUrl(image_url, logger);
        const shouldUpdateImage = Boolean(has_image) && Boolean(normalizedIncomingImageUrl) && normalizedIncomingImageUrl !== normalizedCurrentImageUrl;

        // Cast all text inputs to strings to ensure type consistency
        const result = await query(
            `UPDATE signs 
             SET question_text = CAST($1 AS VARCHAR(1000)), 
                 image_url = CAST($2 AS VARCHAR(500)), 
                 has_image = $3, 
                 option1 = CAST($4 AS VARCHAR(500)), 
                 option2 = CAST($5 AS VARCHAR(500)), 
                 option3 = CAST($6 AS VARCHAR(500)), 
                 correct_option = $7
             WHERE question_id = $8
             RETURNING *`,
            [
                String(question_text), 
                shouldUpdateImage ? normalizedIncomingImageUrl : (normalizedCurrentImageUrl ?? currentImageUrl ?? null),
                Boolean(has_image) || Boolean(shouldUpdateImage ? normalizedIncomingImageUrl : (normalizedCurrentImageUrl ?? currentImageUrl)),
                String(option1), 
                String(option2), 
                String(option3), 
                Number(correct_option), 
                Number(signId)
            ]
        );
        
        res.status(200).json(result.rows[0]);
    } catch (err) {
        logger.error('Error updating sign:', err);
        res.status(500).json({ 
            message: 'Error updating sign',
            error: process.env.NODE_ENV === 'development' ? err.message : undefined
        });
    }
});

// Create a new sign
router.post('/', async (req, res) => {
    const { question_text, image_url, has_image, option1, option2, option3, correct_option } = req.body;
    
    try {
        // Input validation
        if (!question_text || !option1 || !option2 || !option3 || typeof correct_option !== 'number') {
            return res.status(400).json({ message: 'Missing or invalid required fields' });
        }

        // Ensure text fields don't exceed VARCHAR limits
        if (question_text.length > 1000 || option1.length > 500 || 
            option2.length > 500 || option3.length > 500 || 
            (image_url && image_url.length > 500)) {
            return res.status(400).json({ message: 'Text field exceeds maximum length' });
        }

        const normalizedImageUrl = normalizeImageUrl(image_url, logger);
        const sanitizedHasImage = Boolean(has_image) || Boolean(normalizedImageUrl);

        const result = await query(
            `INSERT INTO signs (
                question_text, 
                image_url, 
                has_image, 
                option1, 
                option2, 
                option3, 
                correct_option
            ) VALUES (
                CAST($1 AS VARCHAR(1000)), 
                CAST($2 AS VARCHAR(500)), 
                $3, 
                CAST($4 AS VARCHAR(500)), 
                CAST($5 AS VARCHAR(500)), 
                CAST($6 AS VARCHAR(500)), 
                $7
            ) RETURNING question_id`,
            [
                String(question_text),
                normalizedImageUrl,
                sanitizedHasImage,
                String(option1),
                String(option2),
                String(option3),
                Number(correct_option)
            ]
        );
        
        const newQuestionId = result.rows[0].question_id;
        res.status(201).json({ 
            message: 'Sign created successfully', 
            question_id: newQuestionId 
        });
    } catch (err) {
        logger.error('Error creating sign:', err);
        res.status(500).json({ 
            message: 'Error creating sign',
            error: process.env.NODE_ENV === 'development' ? err.message : undefined
        });
    }
});

// Get all signs
router.get('/', async (req, res) => {
    try {
        const result = await query('SELECT * FROM signs');
        
        if (result.rows.length === 0) {
            return res.status(404).json({ message: 'No signs found' });
        }

        res.json(result.rows);
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'An error occurred while fetching signs' });
    }
});

// Get a specific sign by ID
router.get('/:id', async (req, res) => {
    const signId = req.params.id;
    try {
        const result = await query('SELECT * FROM signs WHERE question_id = $1', [signId]);
        if (result.rows.length === 0) {
            res.status(404).json({ message: 'Sign not found' });
        } else {
            res.status(200).json(result.rows[0]);
        }
    } catch (err) {
        console.error(err);
        res.status(500).json({ message: 'Internal server error' });
    }
});

// Delete a sign by ID
router.delete('/:id', async (req, res) => {
    const signId = req.params.id;
    try {
        await query('DELETE FROM signs WHERE question_id = $1', [signId]);
        res.status(200).json({ message: 'Sign deleted successfully' });
    } catch (err) {
        console.error(err);
        res.status(500).json({ message: 'Internal server error' });
    }
});

module.exports = router;
