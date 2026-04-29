const fs = require('fs');
const path = require('path');
const csv = require('csv-parser');
const { query } = require('../db');

function normalizeImageUrl(imagePath) {
    if (!imagePath || imagePath.trim() === '') {
        return null;
    }
    return imagePath.trim();
}

function mapCorrectOption(correctOption) {
    if (!correctOption) return null;
    const upper = correctOption.toUpperCase().trim();
    if (upper === 'A') return 1;
    if (upper === 'B') return 2;
    if (upper === 'C') return 3;
    if (upper === 'D') return 4;
    return null;
}

async function importRoadMarkingQuestions() {
    const csvPath = path.join(__dirname, 'road_marking_all_tests.csv');
    
    if (!fs.existsSync(csvPath)) {
        console.error(`CSV file not found: ${csvPath}`);
        process.exit(1);
    }
    
    const questions = [];
    
    return new Promise((resolve, reject) => {
        fs.createReadStream(csvPath)
            .pipe(csv())
            .on('data', (row) => {
                questions.push(row);
            })
            .on('end', async () => {
                console.log(`\n============================================================`);
                console.log(`Importing ${questions.length} ROAD MARKING questions from CSV`);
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
                        // Validate required fields (allow empty correct_option - will be set manually)
                        if (!question_text) {
                            throw new Error('Missing required field: question_text');
                        }
                        
                        // Use empty string if options are missing
                        const optA = option_a || '';
                        const optB = option_b || '';
                        const optC = option_c || '';
                        
                        const normalizedImageUrl = normalizeImageUrl(image_path);
                        const hasImage = Boolean(normalizedImageUrl);
                        // Allow null correct_option if not provided
                        const correctOptionNum = correct_option ? mapCorrectOption(correct_option) : null;
                        
                        // Check if table has category column
                        let insertQuery, insertParams;
                        try {
                            // Try with category column first
                            insertQuery = `INSERT INTO rules (category, question_text, image_url, has_image, option1, option2, option3, correct_option) 
                                         VALUES ($1, $2, $3, $4, $5, $6, $7, $8) RETURNING question_id`;
                            insertParams = ['rules', question_text, normalizedImageUrl, hasImage, optA, optB, optC, correctOptionNum];
                            
                            await query(insertQuery, insertParams);
                        } catch (err) {
                            // If category column doesn't exist, try without it
                            if (err.message && err.message.includes('column') && err.message.includes('category')) {
                                insertQuery = `INSERT INTO rules (question_text, image_url, has_image, option1, option2, option3, correct_option) 
                                             VALUES ($1, $2, $3, $4, $5, $6, $7) RETURNING question_id`;
                                insertParams = [question_text, normalizedImageUrl, hasImage, optA, optB, optC, correctOptionNum];
                                
                                await query(insertQuery, insertParams);
                            } else {
                                throw err;
                            }
                        }
                        
                        successCount++;
                        if ((i + 1) % 10 === 0) {
                            console.log(`  Processed ${i + 1}/${questions.length} questions...`);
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
        await importRoadMarkingQuestions();
        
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

if (require.main === module) {
    console.log('Starting import_road_marking_questions script...');
    main().catch(err => {
        console.error('Unhandled error:', err);
        process.exit(1);
    });
}

