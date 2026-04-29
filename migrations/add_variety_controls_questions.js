/**
 * Migration script to add variety to controls table with new questions
 * Run this with: node migrations/add_variety_controls_questions.js
 */

const db = require("../db");
const logger = require("../logger");
const { normalizeOptions } = require("../utils/questionOptionNormalizer");

const newQuestions = [
    {
        question_text: "What is the purpose of the speedometer?",
        option1: "To show the vehicle's current speed.",
        option2: "To measure engine temperature.",
        option3: "To indicate fuel level."
    },
    {
        question_text: "Control no. 3 is typically used to…",
        option1: "Control the vehicle's speed.",
        option2: "Operate the windscreen wipers.",
        option3: "Adjust the steering wheel."
    },
    {
        question_text: "What control is used to warn other road users of your presence?",
        option1: "The horn or hooter.",
        option2: "The hazard lights.",
        option3: "The parking brake."
    },
    {
        question_text: "When should you use the hazard warning lights?",
        option1: "Only when the vehicle is stationary and causing an obstruction.",
        option2: "To indicate you are turning left or right.",
        option3: "When driving in heavy rain."
    },
    {
        question_text: "What is the function of the fuel gauge?",
        option1: "To indicate the amount of fuel remaining in the tank.",
        option2: "To show the engine oil level.",
        option3: "To measure the battery voltage."
    },
    {
        question_text: "Control no. 10 is used to…",
        option1: "Activate the hazard warning lights.",
        option2: "Operate the headlights.",
        option3: "Control the air conditioning."
    },
    {
        question_text: "What happens when you press the accelerator pedal?",
        option1: "The vehicle increases speed.",
        option2: "The vehicle slows down.",
        option3: "The engine switches off."
    },
    {
        question_text: "The temperature gauge on the dashboard indicates…",
        option1: "The engine coolant temperature.",
        option2: "The outside air temperature.",
        option3: "The temperature inside the vehicle."
    },
    {
        question_text: "When should you check your mirrors before changing lanes?",
        option1: "Always before changing lanes or direction.",
        option2: "Only when driving on a freeway.",
        option3: "Only when there is heavy traffic."
    },
    {
        question_text: "What is the purpose of the parking brake or handbrake?",
        option1: "To keep the vehicle stationary when parked.",
        option2: "To slow down the vehicle while driving.",
        option3: "To start the engine."
    },
    {
        question_text: "Control no. 2 is typically the…",
        option1: "Windscreen wiper control.",
        option2: "Gear lever.",
        option3: "Brake pedal."
    },
    {
        question_text: "When driving at night, which control should be used to see the road ahead?",
        option1: "The headlights.",
        option2: "The hazard lights.",
        option3: "The interior light."
    },
    {
        question_text: "What does the red warning light on the dashboard usually indicate?",
        option1: "A serious problem that requires immediate attention.",
        option2: "That the vehicle is running normally.",
        option3: "That the fuel tank is full."
    },
    {
        question_text: "The steering wheel is used to…",
        option1: "Change the direction of the vehicle.",
        option2: "Control the vehicle's speed.",
        option3: "Operate the windscreen wipers."
    },
    {
        question_text: "What should you do if the brake warning light comes on while driving?",
        option1: "Stop the vehicle safely and check the brake system immediately.",
        option2: "Continue driving normally.",
        option3: "Increase your speed to reach your destination faster."
    }
];

async function addVarietyQuestions() {
    console.log("Starting to add variety questions to controls table...\n");

    let addedCount = 0;
    let skippedCount = 0;

    for (const question of newQuestions) {
        try {
            // Check if a similar question already exists
            const checkResult = await db.query(
                `SELECT question_id FROM controls WHERE question_text = $1`,
                [question.question_text]
            );

            if (checkResult.rows.length > 0) {
                console.log(`⚠️  Skipping: "${question.question_text.substring(0, 50)}..." (already exists)`);
                skippedCount++;
                continue;
            }

            // Normalize options using the helper
            const normalized = normalizeOptions(
                question.option1,
                question.option2,
                question.option3
            );

            // Insert the new question
            const result = await db.query(
                `INSERT INTO controls (question_text, option1, option2, option3, correct_option, has_image, image_url)
                 VALUES ($1, $2, $3, $4, $5, $6, $7) RETURNING question_id`,
                [
                    question.question_text,
                    normalized.option1,
                    normalized.option2,
                    normalized.option3,
                    1, // Default correct_option to 1 (can be adjusted manually later)
                    false,
                    null
                ]
            );

            console.log(`✅ Added question_id ${result.rows[0].question_id}: "${question.question_text.substring(0, 60)}..."`);
            addedCount++;
        } catch (error) {
            console.error(`❌ Error adding question: "${question.question_text.substring(0, 50)}..."`, error.message);
            logger.error("Error adding variety question:", error);
        }
    }

    console.log(`\n✅ Migration completed.`);
    console.log(`   Added: ${addedCount} new question(s)`);
    console.log(`   Skipped: ${skippedCount} question(s) (already exist)`);
    process.exit(0);
}

addVarietyQuestions().catch((error) => {
    console.error("❌ Migration failed:", error);
    logger.error("Add variety questions migration failed:", error);
    process.exit(1);
});

