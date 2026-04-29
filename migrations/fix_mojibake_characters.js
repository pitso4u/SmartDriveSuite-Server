/**
 * One-off migration to fix mojibake / broken-encoding sequences like "ÔÇª" and "ÔÇÖ"
 * in question text/options stored in Postgres.
 *
 * Why this happens:
 * - Common punctuation like … ’ “ ” – is UTF-8 bytes starting with E2 80 xx.
 * - If those bytes are mis-decoded as a legacy codepage (often CP850), you see "ÔÇª", "ÔÇÖ", etc.
 *
 * Safety:
 * - Default mode is DRY RUN (no writes).
 * - Only known tokens are replaced (unknown "ÔÇx" tokens are reported and left untouched).
 *
 * Run:
 *   node migrations/fix_mojibake_characters.js
 *
 * Apply changes:
 *   node migrations/fix_mojibake_characters.js --apply
 *
 * Optional:
 *   node migrations/fix_mojibake_characters.js --tables=controls,rules,signs
 */

const db = require("../db");
const logger = require("../logger");

const argv = process.argv.slice(2);
const APPLY = argv.includes("--apply");

function getArgValue(prefix) {
    const found = argv.find((a) => a.startsWith(prefix));
    return found ? found.slice(prefix.length) : null;
}

const tablesArg = getArgValue("--tables=");
const TABLES_DEFAULT = ["controls", "rules", "signs", "questions", "signs_undo"];
const TABLES = tablesArg
    ? tablesArg
          .split(",")
          .map((t) => t.trim())
          .filter(Boolean)
    : TABLES_DEFAULT;

// Only replace tokens we are confident about.
// If the script discovers other tokens in your DB, it will report them and NOT modify them.
const TOKEN_MAP = new Map([
    ["ÔÇª", "…"], // ellipsis
    ["ÔÇÿ", "‘"], // left single quote
    ["ÔÇÖ", "’"], // right single quote / apostrophe
    ["ÔÇ£", "“"], // left double quote
    ["ÔÇØ", "”"], // right double quote
    ["ÔÇô", "–"], // en dash
]);

const CANDIDATE_COLUMNS = ["question_text", "option1", "option2", "option3"];

function hasMojibake(value) {
    return typeof value === "string" && value.includes("ÔÇ");
}

function fixMojibakeString(input, unknownTokens) {
    if (!hasMojibake(input)) return input;

    // Extract 3-char tokens like "ÔÇx"
    const tokens = input.match(/ÔÇ./g) || [];
    for (const token of tokens) {
        if (!TOKEN_MAP.has(token)) unknownTokens.add(token);
    }

    let out = input;
    for (const [from, to] of TOKEN_MAP.entries()) {
        // global replace without regex escaping headaches
        out = out.split(from).join(to);
    }
    return out;
}

async function getExistingTables(candidateTables) {
    const res = await db.query(
        `
        SELECT table_name
        FROM information_schema.tables
        WHERE table_schema = 'public'
          AND table_name = ANY($1)
        `,
        [candidateTables]
    );
    return new Set(res.rows.map((r) => r.table_name));
}

async function getExistingColumns(tableName, candidateColumns) {
    const res = await db.query(
        `
        SELECT column_name
        FROM information_schema.columns
        WHERE table_schema = 'public'
          AND table_name = $1
          AND column_name = ANY($2)
        `,
        [tableName, candidateColumns]
    );
    return res.rows.map((r) => r.column_name);
}

async function sampleRows(tableName, columns) {
    const where = columns.map((c) => `${c} LIKE '%ÔÇ%'`).join(" OR ");
    const colList = ["question_id", ...columns].map((c) => `"${c}"`).join(", ");

    const res = await db.query(
        `
        SELECT ${colList}
        FROM ${tableName}
        WHERE ${where}
        ORDER BY question_id
        LIMIT 5
        `
    );
    return res.rows;
}

async function processTable(tableName, columns) {
    const where = columns.map((c) => `${c} LIKE '%ÔÇ%'`).join(" OR ");
    const colList = ["question_id", ...columns].map((c) => `"${c}"`).join(", ");

    const selectRes = await db.query(
        `
        SELECT ${colList}
        FROM ${tableName}
        WHERE ${where}
        ORDER BY question_id
        `
    );

    let updatedRows = 0;
    let updatedFields = 0;
    const unknownTokens = new Set();

    for (const row of selectRes.rows) {
        const updates = {};
        for (const col of columns) {
            const current = row[col];
            const fixed = fixMojibakeString(current, unknownTokens);
            if (fixed !== current) {
                updates[col] = fixed;
            }
        }

        if (Object.keys(updates).length === 0) continue;

        updatedRows++;
        updatedFields += Object.keys(updates).length;

        if (APPLY) {
            const setParts = Object.keys(updates).map((c, idx) => `"${c}" = $${idx + 1}`);
            const values = Object.keys(updates).map((c) => updates[c]);
            values.push(row.question_id);

            await db.query(
                `
                UPDATE ${tableName}
                SET ${setParts.join(", ")}
                WHERE question_id = $${values.length}
                `,
                values
            );
        }
    }

    return { updatedRows, updatedFields, unknownTokens };
}

async function run() {
    console.log(
        `Starting mojibake cleanup (${APPLY ? "APPLY" : "DRY RUN"}) for tables: ${TABLES.join(
            ", "
        )}\n`
    );

    const existingTables = await getExistingTables(TABLES);
    const toProcess = TABLES.filter((t) => existingTables.has(t));

    if (toProcess.length === 0) {
        console.log("No target tables found in this database. Nothing to do.");
        process.exit(0);
    }

    let grandUpdatedRows = 0;
    let grandUpdatedFields = 0;
    const grandUnknownTokens = new Set();

    if (APPLY) {
        await db.query("BEGIN");
    }

    try {
        for (const tableName of toProcess) {
            const columns = await getExistingColumns(tableName, CANDIDATE_COLUMNS);
            if (columns.length === 0) {
                console.log(`Skipping ${tableName}: none of ${CANDIDATE_COLUMNS.join(", ")} exist.`);
                continue;
            }

            console.log(`\nTable: ${tableName}`);
            const samples = await sampleRows(tableName, columns);
            if (samples.length === 0) {
                console.log("  No rows with 'ÔÇ' found.");
                continue;
            }

            console.log(`  Sample affected rows (before -> after):`);
            for (const s of samples) {
                for (const col of columns) {
                    if (!hasMojibake(s[col])) continue;
                    const before = String(s[col]);
                    const unknown = new Set();
                    const after = fixMojibakeString(before, unknown);
                    console.log(`  - question_id=${s.question_id}, ${col}:`);
                    console.log(`    before: ${before}`);
                    console.log(`    after : ${after}`);
                }
            }

            const { updatedRows, updatedFields, unknownTokens } = await processTable(
                tableName,
                columns
            );
            for (const t of unknownTokens) grandUnknownTokens.add(t);

            console.log(
                `  ${APPLY ? "Updated" : "Would update"} ${updatedRows} row(s), ${updatedFields} field(s).`
            );
            grandUpdatedRows += updatedRows;
            grandUpdatedFields += updatedFields;
        }

        if (APPLY) {
            await db.query("COMMIT");
        }
    } catch (err) {
        if (APPLY) {
            await db.query("ROLLBACK");
        }
        console.error("\n❌ Mojibake cleanup failed:", err.message);
        logger.error("Mojibake cleanup failed:", err);
        process.exit(1);
    }

    if (grandUnknownTokens.size > 0) {
        console.log("\n⚠️  Unknown tokens found (left unchanged):");
        for (const t of [...grandUnknownTokens].sort()) console.log(`  - ${t}`);
        console.log(
            "\nIf you want me to map these too, tell me which character each token should become."
        );
    }

    console.log(
        `\n✅ Done. ${APPLY ? "Updated" : "Would update"} ${grandUpdatedRows} row(s), ${grandUpdatedFields} field(s).`
    );
    process.exit(0);
}

run().catch((err) => {
    console.error("\n❌ Mojibake cleanup crashed:", err);
    process.exit(1);
});


