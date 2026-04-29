/**
 * One-off migration to normalize existing question options in the database.
 *
 * It applies the same normalization rules used by the API:
 * - Trim leading/trailing spaces and collapse internal spaces
 * - Ensure exactly one full stop (.) at the end
 * - Capitalize the first letter and the first letter after each full stop
 * - Ensure exactly one space after each full stop (if not at end)
 *
 * Tables: controls, rules, signs
 *
 * Run with:
 *   node migrations/normalize_question_options.js
 */

const db = require("../db");
const { normalizeOptionText } = require("../utils/questionOptionNormalizer");

async function normalizeTable(tableName) {
    console.log(`\nNormalizing options in table: ${tableName}`);

    const selectSql = `
        SELECT question_id, option1, option2, option3
        FROM ${tableName}
    `;

    const result = await db.query(selectSql);
    let updatedCount = 0;

    for (const row of result.rows) {
        const { question_id, option1, option2, option3 } = row;

        const n1 = normalizeOptionText(option1);
        const n2 = normalizeOptionText(option2);
        const n3 = normalizeOptionText(option3);

        // Only issue an UPDATE if something actually changed
        if (n1 !== option1 || n2 !== option2 || n3 !== option3) {
            await db.query(
                `
                UPDATE ${tableName}
                SET option1 = $1, option2 = $2, option3 = $3
                WHERE question_id = $4
                `,
                [n1, n2, n3, question_id]
            );
            updatedCount++;
        }
    }

    console.log(`Updated ${updatedCount} row(s) in ${tableName}.`);
}

async function run() {
    try {
        console.log("Starting question option normalization migration...");

        // Process each question table
        const tables = ["controls", "rules", "signs"];
        for (const table of tables) {
            await normalizeTable(table);
        }

        console.log("\n✅ Question option normalization completed.");
        process.exit(0);
    } catch (error) {
        console.error("\n❌ Question option normalization failed:", error);
        process.exit(1);
    }
}

run();


