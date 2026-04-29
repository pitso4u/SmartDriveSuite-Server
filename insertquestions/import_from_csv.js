/**
 * Import questions from manual_questions_template.csv into the database
 * Uses the same database connection as the routes
 */

const fs = require('fs');
const path = require('path');
const csv = require('csv-parser');
const { query } = require('../db');

// Map correct option letter to number
function mapCorrectOption(letter) {
    const mapping = { 'A': 1, 'B': 2, 'C': 3 };
    return mapping[letter.toUpperCase()] || 1;
}

// Normalize image URL (similar to questionsRoutes.js)
function normalizeImageUrl(imageUrl) {
    if (!imageUrl || typeof imageUrl !== "string") return null;
    
    const trimmed = imageUrl.trim();
    if (trimmed === "") return null;
    
    // Convert Windows path to relative path if needed
    if (trimmed.startsWith("C:\\") || trimmed.startsWith("C:/")) {
        // Extract the relative path from the full path
        // Assuming images are in extracted_images folder
        const match = trimmed.match(/extracted_images[\\/].+$/);
        if (match) {
            return match[0].replace(/\\/g, '/');
        }
    }
    
    return trimmed;
}

// Get table name from category
function getTableName(category) {
    const mapping = {
        'rules': 'rules',
        'signs': 'signs',
        'controls': 'controls'
    };
    return mapping[category.toLowerCase()] || 'rules';
}

async function importQuestions() {
    const csvPath = path.join(__dirname, 'answers', 'manual_questions_template.csv');
    
    if (!fs.existsSync(csvPath)) {
        console.error(`CSV file not found: ${csvPath}`);
        process.exit(1);
    }
    
    const questions = [];
    
    // Read and parse CSV
    return new Promise((resolve, reject) => {
        fs.createReadStream(csvPath)
            .pipe(csv())
            .on('data', (row) => {
                questions.push(row);
            })
            .on('end', async () => {
                console.log(`\n============================================================`);
                console.log(`Importing ${questions.length} questions from CSV`);
                console.log(`============================================================\n`);
                
                let successCount = 0;
                let errorCount = 0;
                const errors = [];
                
                for (let i = 0; i < questions.length; i++) {
                    const row = questions[i];
                    const {
                        test_id,
                        question_number,
                        category,
                        question_text,
                        correct_option,
                        image_path,
                        option_a,
                        option_b,
                        option_c,
                        notes
                    } = row;
                    
                    try {
                        // Validate required fields
                        if (!category || !question_text || !option_a || !option_b || !option_c || !correct_option) {
                            throw new Error('Missing required fields');
                        }
                        
                        const tableName = getTableName(category);
                        const normalizedImageUrl = normalizeImageUrl(image_path);
                        const hasImage = Boolean(normalizedImageUrl);
                        const correctOptionNum = mapCorrectOption(correct_option);
                        
                        // Insert question
                        const result = await query(
                            `INSERT INTO ${tableName} (question_text, image_url, has_image, option1, option2, option3, correct_option${category ? ', category' : ''}) 
                             VALUES ($1, $2, $3, $4, $5, $6, $7${category ? ', $8' : ''}) RETURNING question_id`,
                            category
                                ? [question_text, normalizedImageUrl, hasImage, option_a, option_b, option_c, correctOptionNum, category]
                                : [question_text, normalizedImageUrl, hasImage, option_a, option_b, option_c, correctOptionNum]
                        );
                        
                        successCount++;
                        if ((i + 1) % 10 === 0) {
                            console.log(`  Processed ${i + 1}/${questions.length} questions...`);
                        }
                    } catch (err) {
                        errorCount++;
                        const errorMsg = `Row ${i + 2} (${test_id} Q${question_number}): ${err.message || err.toString() || JSON.stringify(err)}`;
                        errors.push(errorMsg);
                        console.error(`  ERROR: ${errorMsg}`);
                        if (i < 3) {
                            console.error(`  Full error:`, err);
                        }
                        
                        // Try without category if category column doesn't exist
                        if (err.message && err.message.includes('column') && err.message.includes('category')) {
                            try {
                                const tableName = getTableName(category);
                                const normalizedImageUrl = normalizeImageUrl(image_path);
                                const hasImage = Boolean(normalizedImageUrl);
                                const correctOptionNum = mapCorrectOption(correct_option);
                                
                                await query(
                                    `INSERT INTO ${tableName} (question_text, image_url, has_image, option1, option2, option3, correct_option) 
                                     VALUES ($1, $2, $3, $4, $5, $6, $7) RETURNING question_id`,
                                    [question_text, normalizedImageUrl, hasImage, option_a, option_b, option_c, correctOptionNum]
                                );
                                
                                successCount++;
                                errorCount--;
                                errors.pop();
                                console.log(`  Retried successfully without category column`);
                            } catch (retryErr) {
                                console.error(`  Retry failed: ${retryErr.message}`);
                            }
                        }
                    }
                }
                
                console.log(`\n============================================================`);
                console.log(`Import Complete!`);
                console.log(`  Success: ${successCount}`);
                console.log(`  Errors: ${errorCount}`);
                if (errors.length > 0 && errors.length <= 10) {
                    console.log(`\nErrors:`);
                    errors.forEach(err => console.log(`  - ${err}`));
                } else if (errors.length > 10) {
                    console.log(`\nFirst 10 errors:`);
                    errors.slice(0, 10).forEach(err => console.log(`  - ${err}`));
                    console.log(`  ... and ${errors.length - 10} more errors`);
                }
                console.log(`============================================================\n`);
                
                resolve({ successCount, errorCount, errors });
            })
            .on('error', (err) => {
                console.error('Error reading CSV:', err);
                reject(err);
            });
    });
}

// Run if called directly
if (require.main === module) {
    importQuestions()
        .then(() => {
            console.log('Done!');
            process.exit(0);
        })
        .catch((err) => {
            console.error('Fatal error:', err);
            process.exit(1);
        });
}

module.exports = { importQuestions };
