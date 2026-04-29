/**
 * Targeted migration to fix known spelling errors in question options.
 *
 * IMPORTANT:
 * - Only updates specific option fields (option1/option2/option3) where both
 *   the table, question_id and existing text match exactly.
 * - Question text (question_text) is NOT modified.
 *
 * Run with:
 *   node migrations/fix_question_option_spelling.js
 */

const db = require("../db");

const FIXES = [
    // controls
    {
        table: "controls",
        questionId: 111,
        column: "option3",
        from: "To Asist in Braking.",
        to: "To Assist in braking.",
    },
    {
        table: "controls",
        questionId: 126,
        column: "option1",
        from: "To disconnect the engine from the transmision.",
        to: "To disconnect the engine from the transmission.",
    },
    {
        table: "controls",
        questionId: 116,
        column: "option3",
        from: "None of the above are orrect.",
        to: "None of the above are correct.",
    },
    {
        table: "controls",
        questionId: 130,
        column: "option3",
        from: "None of the above are orrect.",
        to: "None of the above are correct.",
    },

    // rules
    {
        table: "rules",
        questionId: 1951,
        column: "option1",
        from: "It Is Not Permissible To Park Where Stoping Is Not Permited.",
        to: "It is not permissible to park where stopping is not permitted.",
    },
    {
        table: "rules",
        questionId: 2064,
        column: "option1",
        from: "Parking is permissible, however only stoping is not permisible.",
        to: "Parking is permissible, however only stopping is not permissible.",
    },
    {
        table: "rules",
        questionId: 1969,
        column: "option2",
        from: "In compliance with a road trafic sign.",
        to: "In compliance with a road traffic sign.",
    },
    {
        table: "rules",
        questionId: 2059,
        column: "option1",
        from: "Flash your headlight to warn other trafic.",
        to: "Flash your headlight to warn other traffic.",
    },
    {
        table: "rules",
        questionId: 2002,
        column: "option2",
        from: "Shall be fited with yellow reflective material to the sides and the rear of the vehicle.",
        to: "Shall be fitted with yellow reflective material to the sides and the rear of the vehicle.",
    },
    {
        table: "rules",
        questionId: 2062,
        column: "option2",
        from: "If the road is clear of traffic for a long distance and crossing can be done without obstructing traffi.",
        to: "If the road is clear of traffic for a long distance and crossing can be done without obstructing traffic.",
    },
    {
        table: "rules",
        questionId: 1959,
        column: "option2",
        from: "When aproaching any place where visibility is poor.",
        to: "When approaching any place where visibility is poor.",
    },
    {
        table: "rules",
        questionId: 1971,
        column: "option2",
        from: "To select the apropriate gear.",
        to: "To select the appropriate gear.",
    },
    {
        table: "rules",
        questionId: 1971,
        column: "option3",
        from: "To Asist in Braking.",
        to: "To assist in braking.",
    },
    {
        table: "rules",
        questionId: 2099,
        column: "option1",
        from: "There is a pedestrian crosing ahead.",
        to: "There is a pedestrian crossing ahead.",
    },
    {
        table: "rules",
        questionId: 2101,
        column: "option2",
        from: "There is a pedestrian crosing ahead.",
        to: "There is a pedestrian crossing ahead.",
    },
    {
        table: "rules",
        questionId: 2107,
        column: "option2",
        from: "Motor cycle crosing.",
        to: "Motor cycle crossing.",
    },
    {
        table: "rules",
        questionId: 2111,
        column: "option1",
        from: "Railway crosing ahead.",
        to: "Railway crossing ahead.",
    },

    // signs
    {
        table: "signs",
        questionId: 519,
        column: "option2",
        from: "Pedestrian crosing.",
        to: "Pedestrian crossing.",
    },
];

async function run() {
    try {
        console.log("Starting targeted question option spelling fixes...");

        for (const fix of FIXES) {
            const { table, questionId, column, from, to } = fix;

            const sql = `
                UPDATE ${table}
                SET ${column} = $1
                WHERE question_id = $2
                  AND ${column} = $3
            `;

            const result = await db.query(sql, [to, questionId, from]);

            console.log(
                `${table} (question_id=${questionId}, ${column}): ` +
                    `attempted to update "${from}" -> "${to}", ` +
                    `rows affected: ${result.rowCount}`
            );
        }

        console.log("\n✅ Spelling fix migration completed.");
        process.exit(0);
    } catch (error) {
        console.error("\n❌ Spelling fix migration failed:", error);
        process.exit(1);
    }
}

run();


