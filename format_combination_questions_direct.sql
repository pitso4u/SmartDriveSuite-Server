-- Direct SQL UPDATE statements to format specific combination questions
-- Use this if you want to manually update specific questions

-- Example: Update the specific question mentioned by the user
UPDATE controls 
SET question_text = 'When control number 9 is used, the distance it takes the driver of a motor vehicle to stop it is ... \n (i) Longer on a wet road than on a dry road. \n (ii) Longer if the vehicle is traveling at a higher speed. \n (iii) Longer if the vehicle is loaded. \n \n SELECT THE CORRECT COMBINATION'
WHERE question_text LIKE '%When control number 9 is used%'
  AND question_text LIKE '%Longer on a wet road%';

-- Or update by question_id if you know it
-- UPDATE controls 
-- SET question_text = 'When control number 9 is used, the distance it takes the driver of a motor vehicle to stop it is ... \n (i) Longer on a wet road than on a dry road. \n (ii) Longer if the vehicle is traveling at a higher speed. \n (iii) Longer if the vehicle is loaded. \n \n SELECT THE CORRECT COMBINATION'
-- WHERE question_id = YOUR_QUESTION_ID;

-- To see the formatted result:
-- SELECT question_id, question_text FROM controls WHERE question_text LIKE '%SELECT THE CORRECT COMBINATION%';
















