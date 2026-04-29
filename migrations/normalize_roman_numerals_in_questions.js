/**
 * Migration script to normalize Roman numerals in question texts and options.
 *
 * Requirement:
 *   - Replace all occurrences of (I), (II), (III) with (i), (ii), (iii)
 *     in question_text, option1, option2 and option3 columns.
 *
 * Tables affected: controls, rules, signs
 *
 * Run with:
 *   node migrations/normalize_roman_numerals_in_questions.js
 */

const db = require("../db");
const logger = require("../logger");

const TABLES = ["controls", "rules", "signs"];

const COLUMNS = ["question_text", "option1", "option2", "option3"];

function buildUpdateSql(tableName) {
    const sets = COLUMNS.map(
        (col) =>
            `${col} = REPLACE(REPLACE(REPLACE(${col}, '(I)', '(i)'), '(II)', '(ii)'), '(III)', '(iii)')`
    ).join(", ");

    return `UPDATE ${tableName} SET ${sets};`;
}

async function normalizeTable(tableName) {
    console.log(`Normalizing Roman numerals in table: ${tableName}...`);

    const sql = buildUpdateSql(tableName);
    const result = await db.query(sql);

    // result.rowCount is number of rows affected, but since we're updating all rows,
    // it's more useful just to log the count of rows touched.
    console.log(`✅ Updated ${result.rowCount} row(s) in ${tableName}.`);
}

async function run() {
    try {
        console.log("Starting Roman numeral normalization for question texts and options...\n");

        for (const table of TABLES) {
            await normalizeTable(table);
        }

        console.log("\n✅ Roman numeral normalization completed.");
        process.exit(0);
    } catch (err) {
        console.error("❌ normalize_roman_numerals_in_questions migration failed:", err);
        logger.error("normalize_roman_numerals_in_questions migration failed:", err);
        process.exit(1);
    }
}

run();



