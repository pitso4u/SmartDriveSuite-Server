/**
 * Migration script to move questions from Rules and Signs tables to Controls table
 * where they belong based on their content (vehicle controls vs road rules/signs)
 * 
 * Run this with: node migrations/move_questions_to_controls.js
 */

const db = require("../db");
const logger = require("../logger");
const { normalizeOptions } = require("../utils/questionOptionNormalizer");

const questionsToMove = [
    {
        fromTable: "rules",
        questionId: 1971,
        reason: "Question about gear lever purpose - clearly a vehicle control question"
    },
    {
        fromTable: "signs",
        questionId: 610,
        reason: "Question about accelerator/brakes/clutch - clearly a vehicle control question"
    }
];

async function moveQuestionsToControls() {
    console.log("Starting to move questions to Controls table...\n");

    let movedCount = 0;
    let errorCount = 0;

    for (const move of questionsToMove) {
        try {
            // First, get the question data from the source table
            const sourceResult = await db.query(
                `SELECT question_text, option1, option2, option3, correct_option, has_image, image_url, category
                 FROM ${move.fromTable} 
                 WHERE question_id = $1`,
                [move.questionId]
            );

            if (sourceResult.rows.length === 0) {
                console.log(`⚠️  ${move.fromTable} (question_id=${move.questionId}): Question not found, skipping.`);
                errorCount++;
                continue;
            }

            const question = sourceResult.rows[0];
            console.log(`\n📋 Found in ${move.fromTable} (question_id=${move.questionId}):`);
            console.log(`   "${question.question_text.substring(0, 70)}..."`);
            console.log(`   Reason: ${move.reason}`);

            // Normalize options
            const normalized = normalizeOptions(
                question.option1,
                question.option2,
                question.option3
            );

            // Insert into controls table
            const insertResult = await db.query(
                `INSERT INTO controls (question_text, option1, option2, option3, correct_option, has_image, image_url)
                 VALUES ($1, $2, $3, $4, $5, $6, $7) RETURNING question_id`,
                [
                    question.question_text,
                    normalized.option1,
                    normalized.option2,
                    normalized.option3,
                    question.correct_option || 1,
                    question.has_image || false,
                    question.image_url
                ]
            );

            const newQuestionId = insertResult.rows[0].question_id;
            console.log(`   ✅ Inserted into controls as question_id=${newQuestionId}`);

            // Delete from source table
            await db.query(
                `DELETE FROM ${move.fromTable} WHERE question_id = $1`,
                [move.questionId]
            );

            console.log(`   ✅ Deleted from ${move.fromTable} (question_id=${move.questionId})`);
            movedCount++;
        } catch (error) {
            console.error(`❌ Error moving ${move.fromTable} (question_id=${move.questionId}):`, error.message);
            logger.error(`Error moving question to controls:`, error);
            errorCount++;
        }
    }

    console.log(`\n✅ Migration completed.`);
    console.log(`   Moved: ${movedCount} question(s)`);
    console.log(`   Errors: ${errorCount} question(s)`);
    process.exit(0);
}

moveQuestionsToControls().catch((error) => {
    console.error("❌ Migration failed:", error);
    logger.error("Move questions to controls migration failed:", error);
    process.exit(1);
});

