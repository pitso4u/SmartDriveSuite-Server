/**
 * Migration script to fix spelling and grammar errors in question_text fields
 * Run this with: node migrations/fix_question_text_spelling.js
 */

const db = require("../db");
const logger = require("../logger");

const fixes = [
    {
        table: "controls",
        question_id: 108,
        from: "Control no. 6 Is the …",
        to: "Control no. 6 is the …"
    },
    {
        table: "controls",
        question_id: 113,
        from: "Control no…. Is used to change the gear.",
        to: "Control no…. is used to change the gear."
    },
    {
        table: "controls",
        question_id: 109,
        from: "The Following Control is used to change the direction of the vehicle: ",
        to: "The following control is used to change the direction of the vehicle: "
    },
    {
        table: "controls",
        question_id: 129,
        from: "To select a gear in your vehicle,you must use number numbers…… is ",
        to: "To select a gear in your vehicle, you must use control numbers…"
    },
    {
        table: "controls",
        question_id: 116,
        from: "When Control 9 is used, the distance it takes the driver of motor vehicle to stop is… \n(i). Longer on a wet road than a dry road.\n(ii). Longer if the vehicle is travelling at a higher speed.\n(iii). Longer if the vehicle is loaded.",
        to: "When Control 9 is used, the distance it takes the driver of a motor vehicle to stop is… \n(i). Longer on a wet road than a dry road.\n(ii). Longer if the vehicle is travelling at a higher speed.\n(iii). Longer if the vehicle is loaded."
    },
    {
        table: "rules",
        question_id: 2128,
        from: "You may not obtain a learner's licensed if:-\n1) You already have a license that authorises the driving of the same vehicle class.\n2) You are declared unfit to obtain a driving license for a certain period and that period still prevails.\n3) Your license was suspended temporarily and the suspension has not yet expire\n\nSELECT THE CORRECT COMBINATION",
        to: "You may not obtain a learner's licence if:-\n1) You already have a licence that authorises the driving of the same vehicle class.\n2) You are declared unfit to obtain a driving licence for a certain period and that period still prevails.\n3) Your licence was suspended temporarily and the suspension has not yet expired\n\nSELECT THE CORRECT COMBINATION"
    },
    {
        table: "rules",
        question_id: 2015,
        from: "What type of brakes must be ? fitted on a heavy motor vehicle",
        to: "What type of brakes must be fitted on a heavy motor vehicle?"
    },
    {
        table: "rules",
        question_id: 2072,
        from: "What type of brakes must be ? fitted on a heavy motor vehicle",
        to: "What type of brakes must be fitted on a heavy motor vehicle?"
    }
];

async function fixQuestionTextSpelling() {
    console.log("Starting question text spelling fixes...\n");

    let totalFixed = 0;

    for (const fix of fixes) {
        try {
            // Check if the question exists with the exact text
            const checkResult = await db.query(
                `SELECT question_text FROM ${fix.table} WHERE question_id = $1`,
                [fix.question_id]
            );

            if (checkResult.rows.length === 0) {
                console.log(`⚠️  ${fix.table} (question_id=${fix.question_id}): Question not found, skipping.`);
                continue;
            }

            const currentText = checkResult.rows[0].question_text;

            // Only update if the text matches exactly (to avoid updating already-fixed questions)
            if (currentText === fix.from) {
                const updateResult = await db.query(
                    `UPDATE ${fix.table} SET question_text = $1 WHERE question_id = $2 AND question_text = $3`,
                    [fix.to, fix.question_id, fix.from]
                );

                if (updateResult.rowCount > 0) {
                    console.log(`✅ ${fix.table} (question_id=${fix.question_id}): Fixed spelling/grammar.`);
                    totalFixed++;
                } else {
                    console.log(`⚠️  ${fix.table} (question_id=${fix.question_id}): Update did not affect any rows (text may have already been changed).`);
                }
            } else {
                console.log(`ℹ️  ${fix.table} (question_id=${fix.question_id}): Text doesn't match expected pattern, skipping.`);
                console.log(`   Current: "${currentText.substring(0, 60)}..."`);
                console.log(`   Expected: "${fix.from.substring(0, 60)}..."`);
            }
        } catch (error) {
            console.error(`❌ Error fixing ${fix.table} (question_id=${fix.question_id}):`, error.message);
            logger.error(`Error fixing question text spelling:`, error);
        }
    }

    console.log(`\n✅ Question text spelling fix migration completed. Fixed ${totalFixed} question(s).`);
    process.exit(0);
}

fixQuestionTextSpelling().catch((error) => {
    console.error("❌ Migration failed:", error);
    logger.error("Question text spelling fix migration failed:", error);
    process.exit(1);
});

