/**
 * Script to format combination questions with line breaks
 * Detects questions with (i), (ii), (iii) patterns and formats them properly
 * Run: node format_combination_questions.js
 */

const { query } = require('./db');

/**
 * Format question text to add line breaks for combination questions
 * @param {string} questionText - The question text to format
 * @returns {string} Formatted question text with line breaks
 */
function formatCombinationQuestion(questionText) {
    if (!questionText) return questionText;
    
    // Pattern to match (i), (ii), (iii), (iv), etc. (case insensitive, supports roman numerals)
    const combinationPattern = /\(([ivxlcdmIVXLCDM]+)\)/g;
    
    // Check if this is a combination question (must have at least 2 option markers)
    const matches = [...questionText.matchAll(combinationPattern)];
    if (!matches || matches.length < 2) {
        // Not a combination question
        return questionText;
    }
    
    let formatted = questionText;
    
    // Find where options start (usually after "..." or ":" or at the first option marker)
    let firstOptionIndex = matches[0].index;
    let beforeOptions = formatted.substring(0, firstOptionIndex);
    let afterOptions = formatted.substring(firstOptionIndex);
    
    // Check if we need to add \n before the first option
    const needsFirstBreak = beforeOptions.trim().endsWith('...') || 
                           beforeOptions.trim().endsWith(':') ||
                           beforeOptions.trim().endsWith('is');
    
    // Process each option marker - add \n before each one
    let processedOptions = afterOptions;
    
    // Replace each option marker with \n before it
    processedOptions = processedOptions.replace(/\(([ivxlcdmIVXLCDM]+)\)/g, (match, optionNum, offset) => {
        if (offset === 0) {
            // First option - add \n before it if needed
            if (needsFirstBreak) {
                return ` \n ${match}`;
            }
            return match;
        }
        // Subsequent options - always add \n before them
        // Remove any leading spaces before the option marker
        return ` \n ${match}`;
    });
    
    // If first option needs a break, ensure it's there
    if (needsFirstBreak && !processedOptions.startsWith(' \n')) {
        processedOptions = ` \n ${processedOptions}`;
    }
    
    // Clean up extra spaces and preserve formatting
    formatted = beforeOptions.trim() + processedOptions;
    
    // Add "SELECT THE CORRECT COMBINATION" at the end if not already present
    const upperFormatted = formatted.toUpperCase();
    if (!upperFormatted.includes('SELECT THE CORRECT COMBINATION') && 
        !upperFormatted.includes('SELECT THE CORRECT') &&
        !upperFormatted.includes('SELECT CORRECT')) {
        formatted = formatted.trim() + ' \n \n SELECT THE CORRECT COMBINATION';
    }
    
    return formatted;
}

/**
 * Update all combination questions in the database
 */
async function updateCombinationQuestions() {
    console.log('\n============================================================');
    console.log('Formatting combination questions in database');
    console.log('============================================================\n');

    const tables = ['rules', 'signs', 'controls'];
    let totalUpdated = 0;

    for (const tableName of tables) {
        try {
            console.log(`Processing ${tableName} table...`);
            
            // Get all questions
            const result = await query(`SELECT question_id, question_text FROM ${tableName}`);
            
            let tableUpdated = 0;
            for (const row of result.rows) {
                const originalText = row.question_text;
                const formattedText = formatCombinationQuestion(originalText);
                
                if (formattedText !== originalText) {
                    await query(
                        `UPDATE ${tableName} SET question_text = $1 WHERE question_id = $2`,
                        [formattedText, row.question_id]
                    );
                    tableUpdated++;
                    console.log(`  Updated question ${row.question_id}`);
                }
            }
            
            console.log(`  ✓ Updated ${tableUpdated} questions in ${tableName} table\n`);
            totalUpdated += tableUpdated;
        } catch (error) {
            console.error(`  ✗ Error processing ${tableName}:`, error.message);
        }
    }

    console.log('============================================================');
    console.log(`Total questions updated: ${totalUpdated}`);
    console.log('============================================================\n');
}

// Test the formatting function
function testFormatting() {
    const testCases = [
        "When control number 9 is used, the distance it takes the driver of a motor vehicle to stop it is ... (i) Longer on a wet road than on a dry road. (ii) Longer if the vehicle is traveling at a higher speed. (iii) Longer if the vehicle is loaded.",
        "Your vehicles headlights must be switched on. (I) At any time of the day when you cannot see persons and vehicles 150m in front of you. (ii) From sunset to sunrise (iii) when it rains and you cannot see vehicles 100m in front of you.",
        "You may not (i) run the engine of your vehicle unattended (ii) use your vehicle without a cap on the fuel tank (iii) spin the wheels of your vehicle when pulling off."
    ];

    console.log('Testing formatting function:\n');
    testCases.forEach((test, index) => {
        console.log(`Test ${index + 1}:`);
        console.log('Original:', test);
        console.log('Formatted:', formatCombinationQuestion(test));
        console.log('---\n');
    });
}

// Run if called directly
if (require.main === module) {
    const args = process.argv.slice(2);
    
    if (args.includes('--test')) {
        testFormatting();
    } else {
        updateCombinationQuestions()
            .then(() => {
                console.log('Done!');
                process.exit(0);
            })
            .catch((err) => {
                console.error('Error:', err);
                process.exit(1);
            });
    }
}

module.exports = { formatCombinationQuestion, updateCombinationQuestions };

