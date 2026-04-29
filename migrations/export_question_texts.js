/**
 * Export all question texts and options from controls, rules, and signs tables
 * to a JSON file for offline spelling review.
 *
 * This script is read-only: it does NOT modify any database data.
 *
 * Run with:
 *   node migrations/export_question_texts.js
 */

const fs = require("fs");
const path = require("path");
const db = require("../db");

async function exportTable(tableName) {
    console.log(`Exporting questions from table: ${tableName}`);

    const sql = `
        SELECT question_id, question_text, option1, option2, option3
        FROM ${tableName}
        ORDER BY question_id
    `;

    const result = await db.query(sql);

    return result.rows.map((row) => ({
        table: tableName,
        question_id: row.question_id,
        question_text: row.question_text,
        option1: row.option1,
        option2: row.option2,
        option3: row.option3,
    }));
}

async function run() {
    try {
        console.log("Starting export of question texts...");

        const tables = ["controls", "rules", "signs"];
        let all = [];

        for (const table of tables) {
            const rows = await exportTable(table);
            all = all.concat(rows);
        }

        const outputPath = path.join(__dirname, "question_texts_export.json");
        fs.writeFileSync(outputPath, JSON.stringify(all, null, 2), "utf8");

        console.log(`\n✅ Export complete. Wrote ${all.length} records to:`);
        console.log(`   ${outputPath}`);
        process.exit(0);
    } catch (error) {
        console.error("\n❌ Export failed:", error);
        process.exit(1);
    }
}

run();


