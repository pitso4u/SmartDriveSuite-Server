/**
 * Import questions from manual_questions_template.csv using HTTP API
 * Uses the questionsRoutes.js API endpoints
 */

const fs = require('fs');
const path = require('path');
const csv = require('csv-parser');
const { formatCombinationQuestion } = require('../format_combination_questions');

// Configuration - adjust these if your server runs on a different port/host
const API_BASE_URL = process.env.API_BASE_URL || 'http://localhost:3003';
const QUESTIONS_ENDPOINT = `${API_BASE_URL}/api/questions`;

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
                console.log(`Using API: ${QUESTIONS_ENDPOINT}`);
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
                        // Validate required fields - skip rows with missing data
                        if (!category || !question_text || !option_a || !option_b || !option_c || !correct_option) {
                            // Skip rows with missing required fields
                            console.log(`  Skipping Row ${i + 2} (${test_id} Q${question_number}): Missing required fields`);
                            continue;
                        }
                        
                        const normalizedImageUrl = normalizeImageUrl(image_path);
                        const hasImage = Boolean(normalizedImageUrl);
                        const correctOptionNum = mapCorrectOption(correct_option);
                        
                        // Format combination questions (adds line breaks for (i), (ii), (iii) patterns)
                        const formattedQuestionText = formatCombinationQuestion(question_text);
                        
                        // Prepare request body
                        const requestBody = {
                            question_text: formattedQuestionText,
                            image_url: normalizedImageUrl,
                            has_image: hasImage,
                            option1: option_a,
                            option2: option_b,
                            option3: option_c,
                            correct_option: correctOptionNum,
                            category: category.toLowerCase() // Ensure lowercase
                        };
                        
                        // Make API request using fetch
                        const controller = new AbortController();
                        const timeoutId = setTimeout(() => controller.abort(), 10000); // 10 second timeout
                        
                        const response = await fetch(QUESTIONS_ENDPOINT, {
                            method: 'POST',
                            headers: {
                                'Content-Type': 'application/json'
                            },
                            body: JSON.stringify(requestBody),
                            signal: controller.signal
                        });
                        
                        clearTimeout(timeoutId);
                        
                        const responseData = await response.json();
                        
                        if (response.ok && responseData.success) {
                            successCount++;
                            if ((i + 1) % 10 === 0) {
                                console.log(`  Processed ${i + 1}/${questions.length} questions...`);
                            }
                        } else {
                            const errorMsg = responseData?.message || responseData?.error || `HTTP ${response.status}: ${response.statusText}`;
                            throw new Error(errorMsg);
                        }
                    } catch (err) {
                        errorCount++;
                        let errorMsg = `Row ${i + 2} (${test_id} Q${question_number}): `;
                        
                        if (err.name === 'AbortError') {
                            errorMsg += `Request timeout`;
                        } else if (err.message) {
                            errorMsg += err.message;
                        } else {
                            errorMsg += err.toString();
                        }
                        
                        errors.push(errorMsg);
                        console.error(`  ERROR: ${errorMsg}`);
                        
                        if (i < 3) {
                            console.error(`  Full error:`, err.response?.data || err.message);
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
    console.log(`Attempting to connect to API at ${API_BASE_URL}...`);
    importQuestions()
        .then(() => {
            console.log('Done!');
            process.exit(0);
        })
        .catch((err) => {
            console.error('Fatal error:', err);
            console.error(`\nPlease ensure:`);
            console.error(`  1. The server is running (node server.js)`);
            console.error(`  2. The API_BASE_URL is correct (currently: ${API_BASE_URL})`);
            console.error(`  3. The /api/questions endpoint is accessible\n`);
            process.exit(1);
        });
}

module.exports = { importQuestions };
