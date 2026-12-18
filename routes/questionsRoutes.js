const express = require("express");
const router = express.Router();
const { query } = require("../db");
const logger = require("../logger");
const { normalizeOptions } = require("../utils/questionOptionNormalizer");
const { normalizeImageUrl } = require("../utils/normalizeImageUrl");

/**
 * Convert a given type string to its singular form.
 */
function toSingular(type) {
    return type.toLowerCase().endsWith("s") ? type.slice(0, -1) : type.toLowerCase();
}

/**
 * Validate if the question type is allowed.
 */
function validateQuestionType(type) {
    const singular = toSingular(type);
    return ["control", "rule", "sign"].includes(singular);
}

// image_url normalization lives in utils/normalizeImageUrl.js

/**
 * Convert type to the correct table name.
 */
function getTableName(type) {
    return validateQuestionType(type) ? toSingular(type) + "s" : null;
}

const QUESTION_TABLES = ["controls", "rules", "signs"];

/**
 * Resolve which table holds a question_id. IDs are per-table (not globally unique).
 * @param {string|number} id
 * @param {string} [preferredCategory] - category/type from client (controls, rules, signs)
 * @returns {Promise<string|null>}
 */
async function findQuestionTable(id, preferredCategory) {
    if (preferredCategory && validateQuestionType(preferredCategory)) {
        const preferredTable = getTableName(preferredCategory);
        const preferred = await query(
            `SELECT question_id FROM ${preferredTable} WHERE question_id = $1`,
            [id]
        );
        if (preferred.rows.length > 0) {
            return preferredTable;
        }
    }

    const matches = [];
    for (const table of QUESTION_TABLES) {
        try {
            const result = await query(
                `SELECT question_id FROM ${table} WHERE question_id = $1`,
                [id]
            );
            if (result.rows.length > 0) {
                matches.push(table);
            }
        } catch (err) {
            // Continue to next table
        }
    }

    if (matches.length === 1) {
        return matches[0];
    }

    if (matches.length > 1) {
        return null;
    }

    return null;
}

/**
 * Process image URLs to construct full URLs for client consumption
 */
function processImageUrls(questions, req) {
    const protocol = req.protocol;
    const host = req.get('host');
    const baseUrl = `${protocol}://${host}`;
    
    return questions.map(question => {
        const processed = { ...question };
        
        // Construct full image URL if image_url exists and has_image is true
        if (processed.image_url && processed.has_image) {
            processed.image_url = `${baseUrl}/api/uploads/${processed.image_url}`;
        } else {
            processed.image_url = null;
        }
        
        return processed;
    });
}

/**
 * GET all questions (general endpoint)
 */
router.get("/", async (req, res) => {
    try {
        // Get questions from all tables - use stored category from database
        // If category column doesn't exist, it will fall back to table name
        let controls, rules, signs;
        try {
            [controls, rules, signs] = await Promise.all([
                query(`SELECT *, COALESCE(category, 'controls') as category FROM controls`),
                query(`SELECT *, COALESCE(category, 'rules') as category FROM rules`),
                query(`SELECT *, COALESCE(category, 'signs') as category FROM signs`)
            ]);
        } catch (err) {
            // If category column doesn't exist, use table name as category
            if (err.message && err.message.includes('column') && err.message.includes('category')) {
                [controls, rules, signs] = await Promise.all([
                    query(`SELECT *, 'controls' as category FROM controls`),
                    query(`SELECT *, 'rules' as category FROM rules`),
                    query(`SELECT *, 'signs' as category FROM signs`)
                ]);
            } else {
                throw err;
            }
        }

        const allQuestions = [
            ...controls.rows,
            ...rules.rows,
            ...signs.rows
        ];

        // Process image URLs to construct full URLs
        const processedQuestions = processImageUrls(allQuestions, req);

        res.status(200).json({ success: true, data: processedQuestions });
    } catch (err) {
        logger.error('Error fetching all questions:', err);
        res.status(500).json({ success: false, message: "Internal server error", error: err.message });
    }
});

/**
 * GET questions by type using `/questions?type=sign&limit=10`
 */
router.get("/questions", async (req, res) => {
    const { type, limit } = req.query;

    if (!validateQuestionType(type)) {
        return res.status(400).json({ success: false, message: "Invalid question type" });
    }

    const tableName = getTableName(type);
    const queryLimit = parseInt(limit, 10) || 10; // Default limit to 10

    try {
        const result = await query(`SELECT * FROM ${tableName} LIMIT $1`, [queryLimit]);
        
        // Process image URLs to construct full URLs
        const processedQuestions = processImageUrls(result.rows, req);
        
        res.status(200).json({ success: true, data: processedQuestions });
    } catch (err) {
        logger.error(`Error fetching ${type} questions:`, err);
        res.status(500).json({ success: false, message: "Internal server error", error: err.message });
    }
});

/**
 * GET questions using `/signs`
 */
router.get("/:type", async (req, res) => {
    const { type } = req.params;

    if (!validateQuestionType(type)) {
        return res.status(400).json({ success: false, message: "Invalid question type" });
    }

    const tableName = getTableName(type);

    try {
        const result = await query(`SELECT * FROM ${tableName}`);
        
        // Process image URLs to construct full URLs
        const processedQuestions = processImageUrls(result.rows, req);
        
        res.status(200).json({ success: true, data: processedQuestions });
    } catch (err) {
        logger.error(`Error fetching ${type} questions:`, err);
        res.status(500).json({ success: false, message: "Internal server error", error: err.message });
    }
});

/**
 * CREATE a new question
 */
function parseBoolean(value) {
    if (typeof value === "boolean") return value;
    if (typeof value === "string") return value.toLowerCase() === "true";
    return Boolean(value);
}

async function handleCreateQuestion(req, res) {
    const type = req.params.type || req.body.category || req.body.type;
    const { question_text, image_url, has_image, option1, option2, option3, correct_option, category } = req.body;

    if (!validateQuestionType(type)) {
        return res.status(400).json({ success: false, message: "Invalid question type" });
    }

    const tableName = getTableName(type);
    const normalizedImageUrl = normalizeImageUrl(image_url, logger);
    const sanitizedHasImage = parseBoolean(has_image) || Boolean(normalizedImageUrl);
    const safeCorrectOption = parseInt(correct_option, 10);
    // Use provided category or default to table name
    const questionCategory = category || type;

    // Normalize option text fields without touching the question text
    const normalized = normalizeOptions(option1, option2, option3);

    if (![1, 2, 3].includes(safeCorrectOption)) {
        return res.status(400).json({ success: false, message: "correct_option must be 1, 2, or 3" });
    }

    try {
        // Check if category column exists, if not, insert without it
        const result = await query(
            `INSERT INTO ${tableName} (question_text, image_url, has_image, option1, option2, option3, correct_option${category ? ', category' : ''}) 
             VALUES ($1, $2, $3, $4, $5, $6, $7${category ? ', $8' : ''}) RETURNING *`,
            category 
                ? [question_text, normalizedImageUrl, sanitizedHasImage, normalized.option1, normalized.option2, normalized.option3, safeCorrectOption, questionCategory]
                : [question_text, normalizedImageUrl, sanitizedHasImage, normalized.option1, normalized.option2, normalized.option3, safeCorrectOption]
        );

        res.status(201).json({ success: true, data: result.rows[0] });
    } catch (err) {
        // If category column doesn't exist, try without it
        if (err.message && err.message.includes('column') && err.message.includes('category')) {
            try {
                const result = await query(
                    `INSERT INTO ${tableName} (question_text, image_url, has_image, option1, option2, option3, correct_option) 
                     VALUES ($1, $2, $3, $4, $5, $6, $7) RETURNING *`,
                    [question_text, normalizedImageUrl, sanitizedHasImage, normalized.option1, normalized.option2, normalized.option3, safeCorrectOption]
                );
                res.status(201).json({ success: true, data: result.rows[0] });
            } catch (retryErr) {
                logger.error(`Error creating ${type} question:`, retryErr);
                res.status(500).json({ success: false, message: "Internal server error", error: retryErr.message });
            }
        } else {
            logger.error(`Error creating ${type} question:`, err);
            res.status(500).json({ success: false, message: "Internal server error", error: err.message });
        }
    }
}

router.post("/", handleCreateQuestion);
router.post("/:type", handleCreateQuestion);

/**
 * UPDATE a question by ID (without type parameter)
 */
router.put("/:id", async (req, res) => {
    const { id } = req.params;
    const { question_text, image_url, has_image, option1, option2, option3, correct_option, category, source_category } = req.body;

    // Prefer source_category (table the row came from); IDs repeat across tables
    const tableName = await findQuestionTable(id, source_category || category);

    if (!tableName) {
        const ambiguous = await Promise.all(
            QUESTION_TABLES.map(async (table) => {
                const result = await query(
                    `SELECT question_id FROM ${table} WHERE question_id = $1`,
                    [id]
                );
                return result.rows.length > 0 ? table : null;
            })
        );
        const matches = ambiguous.filter(Boolean);
        if (matches.length > 1) {
            return res.status(409).json({
                success: false,
                message: "Question ID exists in multiple categories. Use PUT /questions/:type/:id with the source category.",
                matches,
            });
        }
        return res.status(404).json({ success: false, message: "Question not found" });
    }

    // Ensure correct_option is a valid integer (1, 2, or 3)
    let safeCorrectOption = parseInt(correct_option, 10);
    if (![1, 2, 3].includes(safeCorrectOption)) {
        return res.status(400).json({ success: false, message: "correct_option must be 1, 2, or 3" });
    }

    const normalizedImageUrl = normalizeImageUrl(image_url, logger);
    const sanitizedHasImage = parseBoolean(has_image) || Boolean(normalizedImageUrl);
    // Use provided category or keep existing (will be handled by database default if column exists)

    // Normalize option text fields without touching the question text
    const normalized = normalizeOptions(option1, option2, option3);

    try {
        // Try to update with category if provided
        let result;
        if (category) {
            try {
                result = await query(
                    `UPDATE ${tableName} 
                     SET question_text = $1, image_url = $2, has_image = $3, option1 = $4, option2 = $5, option3 = $6, correct_option = $7, category = $8
                     WHERE question_id = $9 RETURNING *`,
                    [
                        question_text,
                        normalizedImageUrl,
                        sanitizedHasImage,
                        normalized.option1,
                        normalized.option2,
                        normalized.option3,
                        safeCorrectOption,
                        category,
                        id
                    ]
                );
            } catch (err) {
                // If category column doesn't exist, update without it
                if (err.message && err.message.includes('column') && err.message.includes('category')) {
                    result = await query(
                        `UPDATE ${tableName} 
                         SET question_text = $1, image_url = $2, has_image = $3, option1 = $4, option2 = $5, option3 = $6, correct_option = $7
                         WHERE question_id = $8 RETURNING *`,
                        [
                            question_text,
                            normalizedImageUrl,
                            sanitizedHasImage,
                            normalized.option1,
                            normalized.option2,
                            normalized.option3,
                            safeCorrectOption,
                            id
                        ]
                    );
                } else {
                    throw err;
                }
            }
        } else {
            result = await query(
                `UPDATE ${tableName} 
                 SET question_text = $1, image_url = $2, has_image = $3, option1 = $4, option2 = $5, option3 = $6, correct_option = $7
                 WHERE question_id = $8 RETURNING *`,
                [
                    question_text,
                    normalizedImageUrl,
                    sanitizedHasImage,
                    normalized.option1,
                    normalized.option2,
                    normalized.option3,
                    safeCorrectOption,
                    id
                ]
            );
        }

        if (result.rows.length === 0) {
            return res.status(404).json({ success: false, message: "Question not found" });
        }

        res.status(200).json({ success: true, data: result.rows[0] });
    } catch (err) {
        logger.error(`Error updating question:`, err);
        res.status(500).json({ success: false, message: "Internal server error", error: err.message });
    }
});

/**
 * UPDATE a question by type and ID
 */
router.put("/:type/:id", async (req, res) => {
    const { type, id } = req.params;
    const { question_text, image_url, has_image, option1, option2, option3, correct_option, category } = req.body;

    if (!validateQuestionType(type)) {
        return res.status(400).json({ success: false, message: "Invalid question type" });
    }

    const tableName = getTableName(type);

    // Ensure correct_option is a valid integer (1, 2, or 3)
    let safeCorrectOption = parseInt(correct_option, 10);
    if (![1, 2, 3].includes(safeCorrectOption)) {
        return res.status(400).json({ success: false, message: "correct_option must be 1, 2, or 3" });
    }

    const normalizedImageUrl = normalizeImageUrl(image_url, logger);
    const sanitizedHasImage = parseBoolean(has_image) || Boolean(normalizedImageUrl);
    // Use provided category or default to type
    const questionCategory = category || type;

    // Normalize option text fields without touching the question text
    const normalized = normalizeOptions(option1, option2, option3);

    try {
        // Try to update with category if provided
        let result;
        if (category) {
            try {
                result = await query(
                    `UPDATE ${tableName} 
                     SET question_text = $1, image_url = $2, has_image = $3, option1 = $4, option2 = $5, option3 = $6, correct_option = $7, category = $8
                     WHERE question_id = $9 RETURNING *`,
                    [
                        question_text,
                        normalizedImageUrl,
                        sanitizedHasImage,
                        normalized.option1,
                        normalized.option2,
                        normalized.option3,
                        safeCorrectOption,
                        questionCategory,
                        id
                    ]
                );
            } catch (err) {
                // If category column doesn't exist, update without it
                if (err.message && err.message.includes('column') && err.message.includes('category')) {
                    result = await query(
                        `UPDATE ${tableName} 
                         SET question_text = $1, image_url = $2, has_image = $3, option1 = $4, option2 = $5, option3 = $6, correct_option = $7
                         WHERE question_id = $8 RETURNING *`,
                        [
                            question_text,
                            normalizedImageUrl,
                            sanitizedHasImage,
                            normalized.option1,
                            normalized.option2,
                            normalized.option3,
                            safeCorrectOption,
                            id
                        ]
                    );
                } else {
                    throw err;
                }
            }
        } else {
            result = await query(
                `UPDATE ${tableName} 
                 SET question_text = $1, image_url = $2, has_image = $3, option1 = $4, option2 = $5, option3 = $6, correct_option = $7
                 WHERE question_id = $8 RETURNING *`,
                [
                    question_text,
                    normalizedImageUrl,
                    sanitizedHasImage,
                    normalized.option1,
                    normalized.option2,
                    normalized.option3,
                    safeCorrectOption,
                    id
                ]
            );
        }

        if (result.rows.length === 0) {
            return res.status(404).json({ success: false, message: "Question not found" });
        }

        res.status(200).json({ success: true, data: result.rows[0] });
    } catch (err) {
        logger.error(`Error updating ${type} question:`, err);
        res.status(500).json({ success: false, message: "Internal server error", error: err.message });
    }
});

/**
 * DELETE a question by ID (without type parameter)
 */
router.delete("/:id", async (req, res) => {
    const { id } = req.params;
    const sourceCategory = req.query.category || req.body?.category;

    const foundTable = await findQuestionTable(id, sourceCategory);

    if (!foundTable) {
        return res.status(404).json({ success: false, message: "Question not found" });
    }

    try {
        const result = await query(`DELETE FROM ${foundTable} WHERE question_id = $1 RETURNING *`, [id]);

        if (result.rows.length === 0) {
            return res.status(404).json({ success: false, message: "Question not found" });
        }

        res.status(200).json({ success: true, message: "Question deleted successfully", data: result.rows[0] });
    } catch (err) {
        logger.error(`Error deleting question:`, err);
        res.status(500).json({ success: false, message: "Internal server error", error: err.message });
    }
});

/**
 * DELETE a question by type and ID
 */
router.delete("/:type/:id", async (req, res) => {
    const { type, id } = req.params;

    if (!validateQuestionType(type)) {
        return res.status(400).json({ success: false, message: "Invalid question type" });
    }

    const tableName = getTableName(type);

    try {
        const result = await query(`DELETE FROM ${tableName} WHERE question_id = $1 RETURNING *`, [id]);

        if (result.rows.length === 0) {
            return res.status(404).json({ success: false, message: "Question not found" });
        }

        res.status(200).json({ success: true, message: "Question deleted successfully" });
    } catch (err) {
        logger.error(`Error deleting ${type} question:`, err);
        res.status(500).json({ success: false, message: "Internal server error", error: err.message });
    }
});

module.exports = router;
