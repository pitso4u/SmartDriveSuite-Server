/**
 * Clear all questions from database and import from manual_questions_template.csv
 */

const fs = require('fs');
const path = require('path');
const csv = require('csv-parser');

// Load environment variables from Server directory
require('dotenv').config({ path: path.join(__dirname, '..', '.env') });

const { query } = require('../db');

// Map correct option letter to number
function mapCorrectOption(letter) {
    const mapping = { 'A': 1, 'B': 2, 'C': 3 };
    return mapping[letter.toUpperCase()] || 1;
}

// Normalize image URL
function normalizeImageUrl(imageUrl) {
    if (!imageUrl || typeof imageUrl !== "string") return null;
    
    const trimmed = imageUrl.trim();
    if (trimmed === "") return null;
    
    // Convert Windows path to relative path if needed
    if (trimmed.startsWith("C:\\") || trimmed.startsWith("C:/")) {
        // Extract the relative path from the full path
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

async function clearAllQuestions() {
    console.log('\n============================================================');
    console.log('Clearing all questions from database...');
    console.log('============================================================\n');
    
    const tables = ['controls', 'rules', 'signs'];
    let totalDeleted = 0;
    
    for (const table of tables) {
        try {
            const result = await query(`DELETE FROM ${table}`);
            const count = result.rowCount || 0;
            totalDeleted += count;
            console.log(`  Deleted ${count} questions from ${table}`);
        } catch (err) {
            console.error(`  ERROR deleting from ${table}: ${err.message}`);
        }
    }
    
    console.log(`\nTotal questions deleted: ${totalDeleted}`);
    console.log('============================================================\n');
    
    return totalDeleted;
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
                        
                        // Check if table has category column
                        let insertQuery, insertParams;
                        try {
                            // Try with category column first
                            insertQuery = `INSERT INTO ${tableName} (category, question_text, image_url, has_image, option1, option2, option3, correct_option) 
                                         VALUES ($1, $2, $3, $4, $5, $6, $7, $8) RETURNING question_id`;
                            insertParams = [category.toLowerCase(), question_text, normalizedImageUrl, hasImage, option_a, option_b, option_c, correctOptionNum];
                            
                            await query(insertQuery, insertParams);
                        } catch (err) {
                            // If category column doesn't exist, try without it
                            if (err.message && err.message.includes('column') && err.message.includes('category')) {
                                insertQuery = `INSERT INTO ${tableName} (question_text, image_url, has_image, option1, option2, option3, correct_option) 
                                             VALUES ($1, $2, $3, $4, $5, $6, $7) RETURNING question_id`;
                                insertParams = [question_text, normalizedImageUrl, hasImage, option_a, option_b, option_c, correctOptionNum];
                                
                                await query(insertQuery, insertParams);
                            } else {
                                throw err;
                            }
                        }
                        
                        successCount++;
                        if ((i + 1) % 10 === 0) {
                            console.log(`  Processed ${i + 1}/${questions.length} questions...`);
                        }
                        
                        // Small delay to prevent connection pool exhaustion
                        if ((i + 1) % 50 === 0) {
                            await new Promise(resolve => setTimeout(resolve, 100));
                        }
                    } catch (err) {
                        errorCount++;
                        const errorMsg = `Row ${i + 2} (${test_id} Q${question_number}): ${err.message || err.toString()}`;
                        errors.push(errorMsg);
                        console.error(`  ERROR: ${errorMsg}`);
                        if (i < 3) {
                            console.error(`  Full error:`, err);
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

async function main() {
    try {
        // Step 1: Clear all questions
        await clearAllQuestions();
        
        // Step 2: Import from CSV
        await importQuestions();
        
        // Close the database pool
        const { pool } = require('../db');
        await pool.end();
        
        console.log('Done!');
        process.exit(0);
    } catch (err) {
        console.error('Fatal error:', err);
        const { pool } = require('../db');
        await pool.end();
        process.exit(1);
    }
}

// Run if called directly
if (require.main === module) {
    console.log('Starting clear_and_import script...');
    main().catch(err => {
        console.error('Unhandled error:', err);
        process.exit(1);
    });
}

module.exports = { clearAllQuestions, importQuestions };

