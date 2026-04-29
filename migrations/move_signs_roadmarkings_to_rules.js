/**
 * Migration script to correct categorization of road marking questions.
 *
 * Rules:
 * - Any question that talks about a road marking must belong in the `rules` table.
 *
 * This script:
 *  - Deletes the duplicate road-marking question from `signs` (question_id 738),
 *    which already exists in `rules` as question_id 2066.
 *  - Moves the unique road-marking question from `signs` (question_id 739)
 *    into the `rules` table.
 *
 * Run with:
 *   node migrations/move_signs_roadmarkings_to_rules.js
 */

const db = require("../db");
const logger = require("../logger");
const { normalizeOptions } = require("../utils/questionOptionNormalizer");

async function deleteSignQuestion(questionId) {
    console.log(`\nDeleting road marking question from signs (question_id=${questionId})...`);
    const result = await db.query(
        `DELETE FROM signs WHERE question_id = $1 RETURNING question_id, question_text`,
        [questionId]
    );

    if (result.rows.length === 0) {
        console.log(`⚠️  signs (question_id=${questionId}): Question not found or already deleted.`);
        return;
    }

    console.log(`✅ Deleted signs.question_id=${questionId}: "${result.rows[0].question_text}"`);
}

async function moveSignToRules(questionId) {
    console.log(`\nMoving road marking question from signs to rules (question_id=${questionId})...`);

    const sourceResult = await db.query(
        `SELECT question_id, question_text, image_url, has_image, option1, option2, option3, correct_option, category
         FROM signs
         WHERE question_id = $1`,
        [questionId]
    );

    if (sourceResult.rows.length === 0) {
        console.log(`⚠️  signs (question_id=${questionId}): Question not found, skipping move.`);
        return;
    }

    const q = sourceResult.rows[0];

    console.log(`📋 Found signs.question_id=${questionId}: "${q.question_text.substring(0, 80)}..."`);

    const normalized = normalizeOptions(q.option1, q.option2, q.option3);

    // Insert into rules; let database assign a new question_id
    const insertResult = await db.query(
        `INSERT INTO rules (question_text, image_url, has_image, option1, option2, option3, correct_option)
         VALUES ($1, $2, $3, $4, $5, $6, $7)
         RETURNING question_id`,
        [
            q.question_text,
            q.image_url,
            q.has_image || false,
            normalized.option1,
            normalized.option2,
            normalized.option3,
            q.correct_option || 1,
        ]
    );

    const newId = insertResult.rows[0].question_id;
    console.log(`✅ Inserted into rules as question_id=${newId}`);

    // Remove from signs
    await db.query(`DELETE FROM signs WHERE question_id = $1`, [questionId]);
    console.log(`✅ Deleted original from signs (question_id=${questionId})`);
}

async function run() {
    try {
        console.log("Starting road marking question reclassification (Signs → Rules)...");

        // 1) Delete duplicate road-marking question in signs (already exists in rules)
        // signs.question_id = 738; text: "This road marking..." (duplicates rules.question_id=2066)
        await deleteSignQuestion(738);

        // 2) Move unique road-marking question from signs to rules
        // signs.question_id = 739; text: "This road marking is..."
        await moveSignToRules(739);

        console.log("\n✅ Road marking question reclassification completed.");
        process.exit(0);
    } catch (error) {
        console.error("❌ Road marking reclassification migration failed:", error);
        logger.error("Road marking reclassification migration failed:", error);
        process.exit(1);
    }
}

run();


