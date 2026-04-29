/**
 * Quick diagnostic: scan question tables for mojibake / weird-encoding artifacts.
 *
 * Run:
 *   node scripts/scan_mojibake_questions.js
 *
 * Optional patterns:
 *   node scripts/scan_mojibake_questions.js --pattern=ÔÇ
 */

const db = require("../db");

const argv = process.argv.slice(2);

function getArgValue(prefix) {
    const found = argv.find((a) => a.startsWith(prefix));
    return found ? found.slice(prefix.length) : null;
}

const PATTERN = getArgValue("--pattern=") || null;

const TABLES = ["controls", "rules", "signs"];
const COLUMNS = ["question_text", "option1", "option2", "option3"];

async function tableExists(table) {
    const r = await db.query(
        `
        SELECT 1
        FROM information_schema.tables
        WHERE table_schema='public' AND table_name=$1
        LIMIT 1
        `,
        [table]
    );
    return r.rows.length > 0;
}

async function existingColumns(table) {
    const r = await db.query(
        `
        SELECT column_name
        FROM information_schema.columns
        WHERE table_schema='public'
          AND table_name=$1
          AND column_name = ANY($2)
        `,
        [table, COLUMNS]
    );
    return r.rows.map((x) => x.column_name);
}

function whereForLike(columns) {
    // Using position() avoids escaping issues with LIKE patterns.
    // We pass the pattern as a parameter and check position(pattern in col) > 0
    return columns.map((c) => `POSITION($1 in "${c}") > 0`).join(" OR ");
}

async function countMatches(table, columns, pattern) {
    const where = whereForLike(columns);
    const sql = `
        SELECT COUNT(*)::int AS c
        FROM ${table}
        WHERE ${where}
    `;
    const r = await db.query(sql, [pattern]);
    return r.rows[0]?.c ?? 0;
}

async function sampleMatches(table, columns, pattern, limit = 5) {
    const where = whereForLike(columns);
    const colList = ["question_id", ...columns].map((c) => `"${c}"`).join(", ");
    const sql = `
        SELECT ${colList}
        FROM ${table}
        WHERE ${where}
        ORDER BY question_id
        LIMIT ${limit}
    `;
    const r = await db.query(sql, [pattern]);
    return r.rows;
}

async function run() {
    const patterns = PATTERN
        ? [PATTERN]
        : [
              "ÔÇ", // common token prefix
              "Ô", // broad
              "â", // common mojibake for UTF-8 decoded as Latin-1 (e.g. â€™, â€¦)
              "\uFFFD", // replacement character
          ];

    console.log("Scanning for suspicious characters in question tables...\n");

    for (const table of TABLES) {
        if (!(await tableExists(table))) {
            console.log(`Table ${table}: (missing)`);
            continue;
        }

        const cols = await existingColumns(table);
        if (cols.length === 0) {
            console.log(`Table ${table}: no candidate columns found`);
            continue;
        }

        console.log(`Table ${table} (columns: ${cols.join(", ")}):`);
        for (const p of patterns) {
            const cnt = await countMatches(table, cols, p);
            console.log(`  pattern ${JSON.stringify(p)} -> ${cnt} row(s)`);
            if (cnt > 0) {
                const samples = await sampleMatches(table, cols, p, 3);
                for (const s of samples) {
                    console.log(`    - question_id=${s.question_id}`);
                    for (const c of cols) {
                        const v = s[c];
                        if (typeof v === "string" && v.includes(p)) {
                            console.log(`      ${c}: ${v}`);
                        }
                    }
                }
            }
        }
        console.log("");
    }

    process.exit(0);
}

run().catch((err) => {
    console.error("Scan failed:", err);
    process.exit(1);
});





