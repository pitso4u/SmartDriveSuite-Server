// Manual inserts for questions with image-based options
// Fill in placeholders (image paths, option text, correct option) before running these queries.

// === TEST1 (learners_questions_test1) ===
// Q58: Which road traffic sign means turn right only
await query(
  `INSERT INTO learners_questions_test1 (question_text, image_url, has_image, option1, option2, option3, correct_option) VALUES ($1, $2, $3, $4, $5, $6, $7) RETURNING *`,
  [
    "Which road traffic sign means turn right only",
    "<<ADD_IMAGE_PATH>>",
    true,
    "<<OPTION_A>>",
    "<<OPTION_B>>",
    "<<OPTION_C>>",
    "<<CORRECT_LETTER>>"
  ]
);

// === TEST2 (learners_questions_test2) ===
// Q1: run the engine of your vehicle unattended
await query(
  `INSERT INTO learners_questions_test2 (question_text, image_url, has_image, option1, option2, option3, correct_option) VALUES ($1, $2, $3, $4, $5, $6, $7) RETURNING *`,
  [
    "run the engine of your vehicle unattended",
    "<<ADD_IMAGE_PATH>>",
    true,
    "<<OPTION_A>>",
    "<<OPTION_B>>",
    "<<OPTION_C>>",
    "<<CORRECT_LETTER>>"
  ]
);

// Q2: use your vehicle without a cap on the fuel tank
await query(
  `INSERT INTO learners_questions_test2 (question_text, image_url, has_image, option1, option2, option3, correct_option) VALUES ($1, $2, $3, $4, $5, $6, $7) RETURNING *`,
  [
    "use your vehicle without a cap on the fuel tank",
    "<<ADD_IMAGE_PATH>>",
    true,
    "<<OPTION_A>>",
    "<<OPTION_B>>",
    "<<OPTION_C>>",
    "<<CORRECT_LETTER>>"
  ]
);

// Q27: You may not:
await query(
  `INSERT INTO learners_questions_test2 (question_text, image_url, has_image, option1, option2, option3, correct_option) VALUES ($1, $2, $3, $4, $5, $6, $7) RETURNING *`,
  [
    "You may not:",
    "<<ADD_IMAGE_PATH>>",
    true,
    "<<OPTION_A>>",
    "<<OPTION_B>>",
    "<<OPTION_C>>",
    "<<CORRECT_LETTER>>"
  ]
);

// Q64: The Sign Shows That? 66 End Test 2
await query(
  `INSERT INTO learners_questions_test2 (question_text, image_url, has_image, option1, option2, option3, correct_option) VALUES ($1, $2, $3, $4, $5, $6, $7) RETURNING *`,
  [
    "The Sign Shows That? 66 End Test 2",
    "<<ADD_IMAGE_PATH>>",
    true,
    "<<OPTION_A>>",
    "<<OPTION_B>>",
    "<<OPTION_C>>",
    "<<CORRECT_LETTER>>"
  ]
);

// === TEST3 (learners_questions_test3) ===
// Q1: run the engine of your vehicle unattended
await query(
  `INSERT INTO learners_questions_test3 (question_text, image_url, has_image, option1, option2, option3, correct_option) VALUES ($1, $2, $3, $4, $5, $6, $7) RETURNING *`,
  [
    "run the engine of your vehicle unattended",
    "<<ADD_IMAGE_PATH>>",
    true,
    "<<OPTION_A>>",
    "<<OPTION_B>>",
    "<<OPTION_C>>",
    "<<CORRECT_LETTER>>"
  ]
);

// Q2: use your vehicle without a cap on the fuel tank
await query(
  `INSERT INTO learners_questions_test3 (question_text, image_url, has_image, option1, option2, option3, correct_option) VALUES ($1, $2, $3, $4, $5, $6, $7) RETURNING *`,
  [
    "use your vehicle without a cap on the fuel tank",
    "<<ADD_IMAGE_PATH>>",
    true,
    "<<OPTION_A>>",
    "<<OPTION_B>>",
    "<<OPTION_C>>",
    "<<CORRECT_LETTER>>"
  ]
);

// Q11: You may not:
await query(
  `INSERT INTO learners_questions_test3 (question_text, image_url, has_image, option1, option2, option3, correct_option) VALUES ($1, $2, $3, $4, $5, $6, $7) RETURNING *`,
  [
    "You may not:",
    "<<ADD_IMAGE_PATH>>",
    true,
    "<<OPTION_A>>",
    "<<OPTION_B>>",
    "<<OPTION_C>>",
    "<<CORRECT_LETTER>>"
  ]
);

// Q48: It is compulsory for drivers to stop.. (I) if directed by a traffic officer or road sign (II) for pedestrians on or entering a pedestrian crossing (III) if you are involved in an accident
await query(
  `INSERT INTO learners_questions_test3 (question_text, image_url, has_image, option1, option2, option3, correct_option) VALUES ($1, $2, $3, $4, $5, $6, $7) RETURNING *`,
  [
    "It is compulsory for drivers to stop.. (I) if directed by a traffic officer or road sign (II) for pedestrians on or entering a pedestrian crossing (III) if you are involved in an accident",
    "<<ADD_IMAGE_PATH>>",
    true,
    "<<OPTION_A>>",
    "<<OPTION_B>>",
    "<<OPTION_C>>",
    "<<CORRECT_LETTER>>"
  ]
);

// === TEST4 (learners_questions_test4) ===
// Q1: This sign indicates that. 2. Control no...is used to stop TEST 4 the vehicle especially on decline ROAD SIGNS A.No right turn for buses allowed at the next junction
await query(
  `INSERT INTO learners_questions_test4 (question_text, image_url, has_image, option1, option2, option3, correct_option) VALUES ($1, $2, $3, $4, $5, $6, $7) RETURNING *`,
  [
    "This sign indicates that. 2. Control no...is used to stop TEST 4 the vehicle especially on decline ROAD SIGNS A.No right turn for buses allowed at the next junction",
    "<<ADD_IMAGE_PATH>>",
    true,
    "<<OPTION_A>>",
    "<<OPTION_B>>",
    "<<OPTION_C>>",
    "<<CORRECT_LETTER>>"
  ]
);

// Q11: What is the basic rule of the road
await query(
  `INSERT INTO learners_questions_test4 (question_text, image_url, has_image, option1, option2, option3, correct_option) VALUES ($1, $2, $3, $4, $5, $6, $7) RETURNING *`,
  [
    "What is the basic rule of the road",
    "<<ADD_IMAGE_PATH>>",
    true,
    "<<OPTION_A>>",
    "<<OPTION_B>>",
    "<<OPTION_C>>",
    "<<CORRECT_LETTER>>"
  ]
);

// Q16: Drivers intending to change lanes must
await query(
  `INSERT INTO learners_questions_test4 (question_text, image_url, has_image, option1, option2, option3, correct_option) VALUES ($1, $2, $3, $4, $5, $6, $7) RETURNING *`,
  [
    "Drivers intending to change lanes must",
    "<<ADD_IMAGE_PATH>>",
    true,
    "<<OPTION_A>>",
    "<<OPTION_B>>",
    "<<OPTION_C>>",
    "<<CORRECT_LETTER>>"
  ]
);

// Q34: This sign indicates that. 35. What does the warning sign below
await query(
  `INSERT INTO learners_questions_test4 (question_text, image_url, has_image, option1, option2, option3, correct_option) VALUES ($1, $2, $3, $4, $5, $6, $7) RETURNING *`,
  [
    "This sign indicates that. 35. What does the warning sign below",
    "<<ADD_IMAGE_PATH>>",
    true,
    "<<OPTION_A>>",
    "<<OPTION_B>>",
    "<<OPTION_C>>",
    "<<CORRECT_LETTER>>"
  ]
);

// Q45: Which of the following statements 47. To bring a vehicle to a complete
await query(
  `INSERT INTO learners_questions_test4 (question_text, image_url, has_image, option1, option2, option3, correct_option) VALUES ($1, $2, $3, $4, $5, $6, $7) RETURNING *`,
  [
    "Which of the following statements 47. To bring a vehicle to a complete",
    "<<ADD_IMAGE_PATH>>",
    true,
    "<<OPTION_A>>",
    "<<OPTION_B>>",
    "<<OPTION_C>>",
    "<<CORRECT_LETTER>>"
  ]
);

// Q48: A driver must ensure the safety of 49. Control no. 8 is used to . 50. The sign warns the road users a small child, the child must sit: of.
await query(
  `INSERT INTO learners_questions_test4 (question_text, image_url, has_image, option1, option2, option3, correct_option) VALUES ($1, $2, $3, $4, $5, $6, $7) RETURNING *`,
  [
    "A driver must ensure the safety of 49. Control no. 8 is used to . 50. The sign warns the road users a small child, the child must sit: of.",
    "<<ADD_IMAGE_PATH>>",
    true,
    "<<OPTION_A>>",
    "<<OPTION_B>>",
    "<<OPTION_C>>",
    "<<CORRECT_LETTER>>"
  ]
);

// Q56: What is the proper procedure when
await query(
  `INSERT INTO learners_questions_test4 (question_text, image_url, has_image, option1, option2, option3, correct_option) VALUES ($1, $2, $3, $4, $5, $6, $7) RETURNING *`,
  [
    "What is the proper procedure when",
    "<<ADD_IMAGE_PATH>>",
    true,
    "<<OPTION_A>>",
    "<<OPTION_B>>",
    "<<OPTION_C>>",
    "<<CORRECT_LETTER>>"
  ]
);

// Q61: The road marking warn the drivers
await query(
  `INSERT INTO learners_questions_test4 (question_text, image_url, has_image, option1, option2, option3, correct_option) VALUES ($1, $2, $3, $4, $5, $6, $7) RETURNING *`,
  [
    "The road marking warn the drivers",
    "<<ADD_IMAGE_PATH>>",
    true,
    "<<OPTION_A>>",
    "<<OPTION_B>>",
    "<<OPTION_C>>",
    "<<CORRECT_LETTER>>"
  ]
);

// End of manual inserts
