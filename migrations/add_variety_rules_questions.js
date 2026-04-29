/**
 * Migration script to add additional, non-duplicate questions to the `rules` table.
 *
 * All questions:
 * - Are about road rules, signals, or road markings (not vehicle controls).
 * - Use three-option multiple choice format.
 * - Are checked against existing `rules.question_text` to avoid duplicates.
 * - Have their options normalized via `normalizeOptions`.
 *
 * Run with:
 *   node migrations/add_variety_rules_questions.js
 */

const db = require("../db");
const logger = require("../logger");
const { normalizeOptions } = require("../utils/questionOptionNormalizer");

const newRuleQuestions = [
    {
        // Safe following distance at night in rain
        question_text:
            "At night and during light rain, how should you adjust your following distance behind the vehicle in front of you?",
        option1: "Increase your following distance to at least four seconds.",
        option2: "Maintain the same following distance as in clear daylight.",
        option3: "Drive closer so that your headlights can illuminate the road better."
    },
    {
        // Use of horn
        question_text: "When is it appropriate to use your vehicle’s hooter (horn)?",
        option1: "To warn other road users of your presence to avoid an accident.",
        option2: "To greet friends or show impatience in traffic.",
        option3: "To encourage other drivers to move faster."
    },
    {
        // Using headlights in fog
        question_text: "Which lights should you use when driving in heavy mist or fog during the day?",
        option1: "Dipped (dim) headlights or fog lights.",
        option2: "Main (bright) headlights only.",
        option3: "Parking lights only."
    },
    {
        // Use of headlights at night
        question_text: "When driving at night on an unlit road with oncoming traffic, you should…",
        option1: "Switch to dipped (dim) headlights until the other vehicle has passed.",
        option2: "Keep your bright headlights on at all times.",
        option3: "Switch off all your lights to avoid dazzling the other driver."
    },
    {
        // Using hazard lights
        question_text: "In which situation is it correct to use your vehicle’s hazard warning lights?",
        option1: "When your vehicle has broken down and is stationary on the roadway.",
        option2: "When driving slowly in heavy traffic to warn other drivers.",
        option3: "When parking legally in a designated parking bay."
    },
    {
        // Overtaking stationary bus
        question_text:
            "When approaching a stationary bus from behind on a two-way road, what is the safest action?",
        option1: "Slow down, be prepared to stop, and only overtake when it is safe and clear.",
        option2: "Overtake immediately because the bus is not moving.",
        option3: "Sound your hooter continuously and pass the bus at normal speed."
    },
    {
        // School zone behaviour
        question_text: "When driving past a school during opening or closing times, you should…",
        option1: "Reduce speed and be prepared to stop for children crossing the road.",
        option2: "Maintain your normal speed if there is no traffic officer present.",
        option3: "Use your hooter to warn children to move faster."
    },
    {
        // Using the shoulder
        question_text:
            "On a rural road with a yellow line and a narrow shoulder, when may you drive on the shoulder?",
        option1: "Only to allow faster vehicles behind you to overtake, if it is safe to do so.",
        option2: "At any time to overtake slower vehicles on the left-hand side.",
        option3: "To travel faster than the traffic in the right-hand lane."
    },
    {
        // Stopping at a stop line
        question_text:
            "When approaching a stop street where a stop line is painted on the road, you must stop…",
        option1: "With the front wheels exactly at or just before the stop line.",
        option2: "Anywhere before the intersection, as long as you can see clearly.",
        option3: "Only if there is traffic from the left or right."
    },
    {
        // Reversing rules
        question_text: "Which of the following is true about reversing a motor vehicle on a public road?",
        option1: "You may only reverse if it can be done without endangering or obstructing other traffic.",
        option2: "You may reverse for any distance as long as your hazard lights are switched on.",
        option3: "You may reverse on a freeway if you missed your exit."
    }
];

async function addVarietyRuleQuestions() {
    console.log("Starting to add additional rule questions to `rules` table...\n");

    let added = 0;
    let skipped = 0;

    for (const q of newRuleQuestions) {
        try {
            // Check for existing identical question_text to avoid duplicates
            const existing = await db.query(
                "SELECT question_id FROM rules WHERE question_text = $1",
                [q.question_text]
            );

            if (existing.rows.length > 0) {
                console.log(
                    `⚠️  Skipping (already exists): "${q.question_text.substring(0, 70)}..."`
                );
                continue;
            }

            const normalized = normalizeOptions(q.option1, q.option2, q.option3);

            const result = await db.query(
                `INSERT INTO rules (question_text, image_url, has_image, option1, option2, option3, correct_option)
                 VALUES ($1, $2, $3, $4, $5, $6, $7)
                 RETURNING question_id`,
                [
                    q.question_text,
                    null, // no image for these questions
                    false,
                    normalized.option1,
                    normalized.option2,
                    normalized.option3,
                    1 // default correct_option is 1; can be adjusted later if needed
                ]
            );

            console.log(
                `✅ Added rules.question_id=${result.rows[0].question_id}: "${q.question_text.substring(
                    0,
                    70
                )}..."`
            );
            added++;
        } catch (err) {
            console.error(
                `❌ Error adding rule question: "${q.question_text.substring(0, 70)}..."`,
                err.message
            );
            logger.error("Error adding rule question:", err);
        }
    }

    console.log("\n✅ Rules question expansion completed.");
    console.log(`   Added: ${added} new question(s)`);
    console.log(`   Skipped (duplicates): ${skipped} question(s)`);

    process.exit(0);
}

addVarietyRuleQuestions().catch((err) => {
    console.error("❌ add_variety_rules_questions migration failed:", err);
    logger.error("add_variety_rules_questions migration failed:", err);
    process.exit(1);
});


