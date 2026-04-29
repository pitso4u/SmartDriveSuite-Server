await query(
  `INSERT INTO learners_questions_test1 (category, question_text, image_url, has_image, option1, option2, option3, correct_option) VALUES ($1, $2, $3, $4, $5, $6, $7, $8) RETURNING *`,
  [
    "rules",
    "When is it permissible to park in a ‘No Stopping’ area?",
    null,
    false,
    "It Is Not Permissible To Park Where Stopping Is Not Permitted.",
    "Parking is permissible, however only stopping is not permissible.",
    "Only if no other parking area is available.",
    "1"
  ]
);

await query(
  `INSERT INTO learners_questions_test1 (category, question_text, image_url, has_image, option1, option2, option3, correct_option) VALUES ($1, $2, $3, $4, $5, $6, $7, $8) RETURNING *`,
  [
    "rules",
    "What is the requirement for exhaust silencers?",
    null,
    false,
    "l exhaust gas must emit through the silencer.",
    "Exhaust silencers must be checked professionally once a year.",
    "It mustn't allow exhaust gas to be emitted to rear of the vehicle.",
    "1"
  ]
);

await query(
  `INSERT INTO learners_questions_test1 (category, question_text, image_url, has_image, option1, option2, option3, correct_option) VALUES ($1, $2, $3, $4, $5, $6, $7, $8) RETURNING *`,
  [
    "signs",
    "When you see this sign you know that…",
    null,
    false,
    "The road curves gently to the right and the recommended speed is 80km/h.",
    "The speed limit to turn right is 80km/h.",
    "The road makes a turn to the right for 80km.",
    "1"
  ]
);

await query(
  `INSERT INTO learners_questions_test1 (category, question_text, image_url, has_image, option1, option2, option3, correct_option) VALUES ($1, $2, $3, $4, $5, $6, $7, $8) RETURNING *`,
  [
    "rules",
    "You May Not… (i). Run the engine of your vehicle unattended. (i). Use your vehicle without a cap on the fuel tank. (iii). Spin the wheels of your vehicle when pulling off.",
    null,
    false,
    "None of The above Are Allowed.",
    "Only (i) and (i) are not allowed.",
    "Only (i)is not allowed.",
    "1"
  ]
);

await query(
  `INSERT INTO learners_questions_test1 (category, question_text, image_url, has_image, option1, option2, option3, correct_option) VALUES ($1, $2, $3, $4, $5, $6, $7, $8) RETURNING *`,
  [
    "rules",
    "This road marking warns the road user that…",
    null,
    false,
    "The right lane is a one way.",
    "The right lane is a reversible lane.",
    "No overtaking is allowed.",
    "1"
  ]
);

await query(
  `INSERT INTO learners_questions_test1 (category, question_text, image_url, has_image, option1, option2, option3, correct_option) VALUES ($1, $2, $3, $4, $5, $6, $7, $8) RETURNING *`,
  [
    "rules",
    "This road marking indicates to the road user that…",
    null,
    false,
    "No overtaking.",
    "He/she may overtake other vehicles, but only if it is safe to do so.",
    "Reversing is not permissible.",
    "1"
  ]
);

await query(
  `INSERT INTO learners_questions_test1 (category, question_text, image_url, has_image, option1, option2, option3, correct_option) VALUES ($1, $2, $3, $4, $5, $6, $7, $8) RETURNING *`,
  [
    "rules",
    "This road Marking indicates…",
    null,
    false,
    "n Area set aside for use by disabled persons.",
    "That no disabled persons are allowed.",
    "The driver should be on the lookout for persons in wheelchairs.",
    "1"
  ]
);

await query(
  `INSERT INTO learners_questions_test1 (category, question_text, image_url, has_image, option1, option2, option3, correct_option) VALUES ($1, $2, $3, $4, $5, $6, $7, $8) RETURNING *`,
  [
    "signs",
    "This sign shows the driver that…",
    null,
    false,
    "Only delivery vehicles may pass this sign.",
    "No construction vehicles may pass this sign.",
    "No agricultural vehicles may pass this Sign.",
    "1"
  ]
);

await query(
  `INSERT INTO learners_questions_test1 (category, question_text, image_url, has_image, option1, option2, option3, correct_option) VALUES ($1, $2, $3, $4, $5, $6, $7, $8) RETURNING *`,
  [
    "rules",
    "The Driver of a vehicle shall not cross a public road unless…",
    null,
    false,
    "The road is clear for a sufficient distance to allow him/her to cross the road without obstructing or endangering any traffic.",
    "He/she looks in the rear view mirror.",
    "He/she looks & signals his/her intentions and then moves onto roadway.",
    "1"
  ]
);

await query(
  `INSERT INTO learners_questions_test1 (category, question_text, image_url, has_image, option1, option2, option3, correct_option) VALUES ($1, $2, $3, $4, $5, $6, $7, $8) RETURNING *`,
  [
    "rules",
    "This road marking warns the road user that…",
    null,
    false,
    "The road will split.",
    "The right lane may be used by vehicles in the opposite directions at different times.",
    "No overtaking is allowed.",
    "1"
  ]
);

await query(
  `INSERT INTO learners_questions_test1 (category, question_text, image_url, has_image, option1, option2, option3, correct_option) VALUES ($1, $2, $3, $4, $5, $6, $7, $8) RETURNING *`,
  [
    "rules",
    "When is overtaking prohibited?",
    null,
    false,
    "When driving on multi-lane roadway.",
    "When approaching any place where visibility is poor.",
    "When driving at night.",
    "1"
  ]
);

await query(
  `INSERT INTO learners_questions_test1 (category, question_text, image_url, has_image, option1, option2, option3, correct_option) VALUES ($1, $2, $3, $4, $5, $6, $7, $8) RETURNING *`,
  [
    "rules",
    "What type of brakes must be fitted on a heavy motor vehicle?",
    null,
    false,
    "Service brakes only.",
    "Parking brakes only.",
    "Service brakes, parking brakes and emergency brakes.",
    "1"
  ]
);

await query(
  `INSERT INTO learners_questions_test1 (category, question_text, image_url, has_image, option1, option2, option3, correct_option) VALUES ($1, $2, $3, $4, $5, $6, $7, $8) RETURNING *`,
  [
    "rules",
    "Which one of the statements is correct?",
    null,
    false,
    "The driver is not responsible for any liquid or grease which may spill onto the road way.",
    "The driver must only ensure that fuel does not spill onto the roadway.",
    "The driver of a vehicle may not wilfully Allow Any fuel, oil, grease or other flammable or offensive matter to be deposited onto the roadway.",
    "1"
  ]
);

await query(
  `INSERT INTO learners_questions_test1 (category, question_text, image_url, has_image, option1, option2, option3, correct_option) VALUES ($1, $2, $3, $4, $5, $6, $7, $8) RETURNING *`,
  [
    "signs",
    "In order to draw attention, the background of temporary signs is usually…",
    null,
    false,
    "Red.",
    "Yellow.",
    "White.",
    "1"
  ]
);

await query(
  `INSERT INTO learners_questions_test1 (category, question_text, image_url, has_image, option1, option2, option3, correct_option) VALUES ($1, $2, $3, $4, $5, $6, $7, $8) RETURNING *`,
  [
    "rules",
    "If you only have a learner’s licence for a heavy motor vehicle.…",
    null,
    false,
    "Then there must be someone with the same driving licence.",
    "You are not allowed to drive on a freeway.",
    "No passengers are allowed with you in the vehicle.",
    "1"
  ]
);

await query(
  `INSERT INTO learners_questions_test1 (category, question_text, image_url, has_image, option1, option2, option3, correct_option) VALUES ($1, $2, $3, $4, $5, $6, $7, $8) RETURNING *`,
  [
    "rules",
    "Which statement is correct?",
    null,
    false,
    "driver is not allowed to drive a motor vehicle whilst under the influence of alcohol.",
    "You may drive if you have only drunk a bottle of wine.",
    "You may drive as long as you only drank beers.",
    "1"
  ]
);

await query(
  `INSERT INTO learners_questions_test1 (category, question_text, image_url, has_image, option1, option2, option3, correct_option) VALUES ($1, $2, $3, $4, $5, $6, $7, $8) RETURNING *`,
  [
    "controls",
    "When Control 9 is used, the distance it takes the driver of a motor vehicle to stop is… (i).Longer on a wet road than a dry road. (i). Longer if the vehicle is travelling at a higher speed. (iii). Longer if the vehicle is loaded.",
    null,
    false,
    "l of the above are correct.",
    "Only (i) is correct.",
    "None of the above are correct.",
    "1"
  ]
);

await query(
  `INSERT INTO learners_questions_test1 (category, question_text, image_url, has_image, option1, option2, option3, correct_option) VALUES ($1, $2, $3, $4, $5, $6, $7, $8) RETURNING *`,
  [
    "rules",
    "To increase or decrease the speed of your vehicle you need to use the…",
    null,
    false,
    "rakes.",
    "ccelerator.",
    "lutch.",
    "1"
  ]
);

await query(
  `INSERT INTO learners_questions_test1 (category, question_text, image_url, has_image, option1, option2, option3, correct_option) VALUES ($1, $2, $3, $4, $5, $6, $7, $8) RETURNING *`,
  [
    "rules",
    "No person shall stop a heavy motor vehicle on a freeway except…",
    null,
    false,
    "To pick up passengers.",
    "In compliance with a road traffic sign.",
    "To make way for cattle herds crossing the roadway.",
    "1"
  ]
);

await query(
  `INSERT INTO learners_questions_test1 (category, question_text, image_url, has_image, option1, option2, option3, correct_option) VALUES ($1, $2, $3, $4, $5, $6, $7, $8) RETURNING *`,
  [
    "rules",
    "What is the requirement of a driver when entering a public road?",
    null,
    false,
    "The driver must always stop before entering.",
    "The driver Shall not enter a public road unless it can be done safely for him/herself and other traffic.",
    "The driver does not always have to slow down before entering or crossing a public road.",
    "1"
  ]
);

await query(
  `INSERT INTO learners_questions_test1 (category, question_text, image_url, has_image, option1, option2, option3, correct_option) VALUES ($1, $2, $3, $4, $5, $6, $7, $8) RETURNING *`,
  [
    "signs",
    "This sign warns the driver that…",
    null,
    false,
    "The road ahead is uneven and the driver should be careful.",
    "There are speed humps in the road.",
    "The river is dangerous when flooded.",
    "1"
  ]
);

await query(
  `INSERT INTO learners_questions_test1 (category, question_text, image_url, has_image, option1, option2, option3, correct_option) VALUES ($1, $2, $3, $4, $5, $6, $7, $8) RETURNING *`,
  [
    "controls",
    "What is the purpose of the gear lever?",
    null,
    false,
    "To drive down a steep.",
    "To select the appropriate gear.",
    "To Assist in Braking.",
    "1"
  ]
);

await query(
  `INSERT INTO learners_questions_test1 (category, question_text, image_url, has_image, option1, option2, option3, correct_option) VALUES ($1, $2, $3, $4, $5, $6, $7, $8) RETURNING *`,
  [
    "rules",
    "What is the duty of a driver when other traffic is approaching from the front?",
    null,
    false,
    "Flash Headlights to warn oncoming traffic.",
    "The driver must ensure that his/her vehicle is not steered to the right where it may endanger or obstruct oncoming traffic.",
    "Slow down And keep as far as possible.",
    "1"
  ]
);

await query(
  `INSERT INTO learners_questions_test1 (category, question_text, image_url, has_image, option1, option2, option3, correct_option) VALUES ($1, $2, $3, $4, $5, $6, $7, $8) RETURNING *`,
  [
    "signs",
    "When approaching this sign the driver must……",
    null,
    false,
    "Know that there is a day stop ahead.",
    "Know that he/she is warned of a stop sign ahead.",
    "Know that there is a stop and go ahead.",
    "1"
  ]
);

await query(
  `INSERT INTO learners_questions_test1 (category, question_text, image_url, has_image, option1, option2, option3, correct_option) VALUES ($1, $2, $3, $4, $5, $6, $7, $8) RETURNING *`,
  [
    "rules",
    "When directly behind another vehicle, the appropriate reaction to this road marking is to…",
    null,
    false,
    "Slow down and maintain a safe following distance behind slow moving traffic.",
    "Pass when no traffic approaching.",
    "Slow down and pass slow traffic when it is safe to do so.",
    "1"
  ]
);

await query(
  `INSERT INTO learners_questions_test1 (category, question_text, image_url, has_image, option1, option2, option3, correct_option) VALUES ($1, $2, $3, $4, $5, $6, $7, $8) RETURNING *`,
  [
    "signs",
    "This sign indicates to the driver that there…",
    null,
    false,
    "re obstructions to the road 1km ahead that affect traffic movement.",
    "Road works for 1 km.",
    "Obstructions in the road for 1 km.",
    "1"
  ]
);

await query(
  `INSERT INTO learners_questions_test1 (category, question_text, image_url, has_image, option1, option2, option3, correct_option) VALUES ($1, $2, $3, $4, $5, $6, $7, $8) RETURNING *`,
  [
    "rules",
    "When driving a motor vehicle on your own, what documentation must you have with you?",
    null,
    false,
    "Your expired original driving license.",
    "Your valid copy of driving license.",
    "Your valid original driving licence.",
    "1"
  ]
);

await query(
  `INSERT INTO learners_questions_test1 (category, question_text, image_url, has_image, option1, option2, option3, correct_option) VALUES ($1, $2, $3, $4, $5, $6, $7, $8) RETURNING *`,
  [
    "signs",
    "This signal indicates that…",
    null,
    false,
    "You May drive There.",
    "This lane is for slow moving traffic only.",
    "This lane is for fast moving traffic only.",
    "1"
  ]
);

await query(
  `INSERT INTO learners_questions_test1 (category, question_text, image_url, has_image, option1, option2, option3, correct_option) VALUES ($1, $2, $3, $4, $5, $6, $7, $8) RETURNING *`,
  [
    "signs",
    "This Sign Shows You That…",
    null,
    false,
    "Photo taking is not permitted.",
    "There is a photo studio.",
    "There is a camera monitoring the intersection at the traffic light.",
    "1"
  ]
);

await query(
  `INSERT INTO learners_questions_test1 (category, question_text, image_url, has_image, option1, option2, option3, correct_option) VALUES ($1, $2, $3, $4, $5, $6, $7, $8) RETURNING *`,
  [
    "signs",
    "This sign indicates…",
    null,
    false,
    "The road you may use to leave the freeway.",
    "Proceed to the left at the intersection.",
    "Use the road to exit the freeway.",
    "1"
  ]
);

await query(
  `INSERT INTO learners_questions_test1 (category, question_text, image_url, has_image, option1, option2, option3, correct_option) VALUES ($1, $2, $3, $4, $5, $6, $7, $8) RETURNING *`,
  [
    "rules",
    "When Flags have to be used to indicate projections…",
    null,
    false,
    "They must be any size red flag.",
    "They must be any size yellow flag.",
    "They must be red and at least 300m x 300m.",
    "1"
  ]
);

await query(
  `INSERT INTO learners_questions_test1 (category, question_text, image_url, has_image, option1, option2, option3, correct_option) VALUES ($1, $2, $3, $4, $5, $6, $7, $8) RETURNING *`,
  [
    "rules",
    "A safe following distance is so that when the vehicle in front of you suddenly stops, you can…",
    null,
    false,
    "Stop without swerving.",
    "Swerve and pass.",
    "Swerve just before stopping.",
    "1"
  ]
);

await query(
  `INSERT INTO learners_questions_test1 (category, question_text, image_url, has_image, option1, option2, option3, correct_option) VALUES ($1, $2, $3, $4, $5, $6, $7, $8) RETURNING *`,
  [
    "signs",
    "When May You Stop in front of this sign?",
    null,
    false,
    "When you are tired and want to relax.",
    "Only when you want to wait for other drivers.",
    "Never.",
    "1"
  ]
);

await query(
  `INSERT INTO learners_questions_test1 (category, question_text, image_url, has_image, option1, option2, option3, correct_option) VALUES ($1, $2, $3, $4, $5, $6, $7, $8) RETURNING *`,
  [
    "rules",
    "How far may you park from the left edge of the road way outside an urban area?",
    null,
    false,
    "Not more than 450m from the edge of a roadway.",
    "Not less than 1m from the edge of the roadway.",
    "rivers are not allowed to park in the roadway.",
    "1"
  ]
);

await query(
  `INSERT INTO learners_questions_test1 (category, question_text, image_url, has_image, option1, option2, option3, correct_option) VALUES ($1, $2, $3, $4, $5, $6, $7, $8) RETURNING *`,
  [
    "rules",
    "You May…",
    null,
    false,
    "llow your passengers to give hand signals.",
    "Hold your pet on your lap whilst driving.",
    "Put your arm out of the window only to give legal hand signals.",
    "1"
  ]
);

await query(
  `INSERT INTO learners_questions_test1 (category, question_text, image_url, has_image, option1, option2, option3, correct_option) VALUES ($1, $2, $3, $4, $5, $6, $7, $8) RETURNING *`,
  [
    "signs",
    "This sign shows you that…",
    null,
    false,
    "The road turning to the left ends ahead.",
    "No left turn there.",
    "There is a T-junction to the left.",
    "1"
  ]
);

await query(
  `INSERT INTO learners_questions_test1 (category, question_text, image_url, has_image, option1, option2, option3, correct_option) VALUES ($1, $2, $3, $4, $5, $6, $7, $8) RETURNING *`,
  [
    "signs",
    "When the driver sees this sign, he/she must…",
    null,
    false,
    "Turn left at the stop sign.",
    "Turn left at the next road if he/she drives a delivery vehicle.",
    "Turn left at the next road if he/she drives a vehicle.",
    "1"
  ]
);

await query(
  `INSERT INTO learners_questions_test1 (category, question_text, image_url, has_image, option1, option2, option3, correct_option) VALUES ($1, $2, $3, $4, $5, $6, $7, $8) RETURNING *`,
  [
    "rules",
    "At An intersection…",
    null,
    false,
    "Pedestrians, who are already crossing the road when the red man signal starts showing, have right of way.",
    "You may stop quickly to offload passengers.",
    "You may pass another vehicle stopping at the intersection.",
    "1"
  ]
);

await query(
  `INSERT INTO learners_questions_test1 (category, question_text, image_url, has_image, option1, option2, option3, correct_option) VALUES ($1, $2, $3, $4, $5, $6, $7, $8) RETURNING *`,
  [
    "signs",
    "A temporary sign…",
    null,
    false,
    "Is not as important as permanent a sign.",
    "Has the same legal significance as a permanent sign.",
    "May be ignored.",
    "1"
  ]
);

await query(
  `INSERT INTO learners_questions_test1 (category, question_text, image_url, has_image, option1, option2, option3, correct_option) VALUES ($1, $2, $3, $4, $5, $6, $7, $8) RETURNING *`,
  [
    "rules",
    "To enable the driver to monitor the traffic situation she/he uses the…",
    null,
    false,
    "Gear lever.",
    "Speedometer.",
    "Mirrors.",
    "1"
  ]
);

await query(
  `INSERT INTO learners_questions_test1 (category, question_text, image_url, has_image, option1, option2, option3, correct_option) VALUES ($1, $2, $3, $4, $5, $6, $7, $8) RETURNING *`,
  [
    "rules",
    "When is it permissible to allow a portion of the body to protrude beyond a vehicle?",
    null,
    false,
    "Only for the driver to give a hand signal.",
    "When you want to wave at a friend.",
    "When the driver wants to do so.",
    "1"
  ]
);

await query(
  `INSERT INTO learners_questions_test1 (category, question_text, image_url, has_image, option1, option2, option3, correct_option) VALUES ($1, $2, $3, $4, $5, $6, $7, $8) RETURNING *`,
  [
    "rules",
    "This road marking warns the driver that….",
    null,
    false,
    "There is a pedestrian crossing ahead.",
    "There is a level crossing ahead.",
    "There is a speed hump in the road.",
    "1"
  ]
);

await query(
  `INSERT INTO learners_questions_test1 (category, question_text, image_url, has_image, option1, option2, option3, correct_option) VALUES ($1, $2, $3, $4, $5, $6, $7, $8) RETURNING *`,
  [
    "signs",
    "This sign advises drivers of heavy vehicles that.…",
    null,
    false,
    "They should be travelling in the lowest gear.",
    "Low speed is forbidden.",
    "They must lookout for learners playing on the roadway.",
    "1"
  ]
);

await query(
  `INSERT INTO learners_questions_test1 (category, question_text, image_url, has_image, option1, option2, option3, correct_option) VALUES ($1, $2, $3, $4, $5, $6, $7, $8) RETURNING *`,
  [
    "signs",
    "When Approaching this sign, the driver knows that…",
    null,
    false,
    "rivers on the left side of the road must turn to the left.",
    "lane is added to the left of a two-way roadway.",
    "Vehicles on the left side may be overtaken.",
    "1"
  ]
);

await query(
  `INSERT INTO learners_questions_test1 (category, question_text, image_url, has_image, option1, option2, option3, correct_option) VALUES ($1, $2, $3, $4, $5, $6, $7, $8) RETURNING *`,
  [
    "rules",
    "Which of the following is correct?",
    null,
    false,
    "There are no restrictions regarding exhaust silencer.",
    "Oil may not drip onto the exhaust silencer.",
    "Providing that oil, other flammable liquid or material is not excessive, it may drip onto the exhaust silencer.",
    "1"
  ]
);