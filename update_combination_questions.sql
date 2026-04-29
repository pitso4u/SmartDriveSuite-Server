-- SQL script to format combination questions with line breaks
-- This script updates questions that have (i), (ii), (iii) patterns
-- Run this script: psql -U your_user -d your_database -f update_combination_questions.sql

-- Function to format combination questions
CREATE OR REPLACE FUNCTION format_combination_question(text_val TEXT)
RETURNS TEXT AS $$
DECLARE
    formatted TEXT;
    needs_format BOOLEAN;
BEGIN
    -- Check if this is a combination question (has at least 2 option markers)
    SELECT COUNT(*) >= 2 INTO needs_format
    FROM regexp_matches(text_val, '\([ivxlcdmIVXLCDM]+\)', 'g');
    
    IF NOT needs_format THEN
        RETURN text_val;
    END IF;
    
    formatted := text_val;
    
    -- Add \n before each option marker (i), (ii), (iii), etc.
    -- First, check if question ends with ... or : before first option
    IF formatted ~ '\.\.\.\s*\([ivxlcdmIVXLCDM]+\)' OR formatted ~ ':\s*\([ivxlcdmIVXLCDM]+\)' THEN
        -- Add \n before first option
        formatted := regexp_replace(formatted, '(\.\.\.|:)\s*(\([ivxlcdmIVXLCDM]+\))', E'\\1 \\n \\2', 'i');
    END IF;
    
    -- Add \n before subsequent options
    formatted := regexp_replace(formatted, '\s+(\([ivxlcdmIVXLCDM]+\))', E' \\n \\1', 'gi');
    
    -- Add "SELECT THE CORRECT COMBINATION" if not present
    IF UPPER(formatted) NOT LIKE '%SELECT THE CORRECT COMBINATION%' AND
       UPPER(formatted) NOT LIKE '%SELECT THE CORRECT%' AND
       UPPER(formatted) NOT LIKE '%SELECT CORRECT%' THEN
        formatted := TRIM(formatted) || E' \\n \\n SELECT THE CORRECT COMBINATION';
    END IF;
    
    RETURN formatted;
END;
$$ LANGUAGE plpgsql;

-- Update rules table
UPDATE rules 
SET question_text = format_combination_question(question_text)
WHERE question_text ~ '\([ivxlcdmIVXLCDM]+\)' 
  AND (SELECT COUNT(*) FROM regexp_matches(question_text, '\([ivxlcdmIVXLCDM]+\)', 'g')) >= 2;

-- Update signs table
UPDATE signs 
SET question_text = format_combination_question(question_text)
WHERE question_text ~ '\([ivxlcdmIVXLCDM]+\)' 
  AND (SELECT COUNT(*) FROM regexp_matches(question_text, '\([ivxlcdmIVXLCDM]+\)', 'g')) >= 2;

-- Update controls table
UPDATE controls 
SET question_text = format_combination_question(question_text)
WHERE question_text ~ '\([ivxlcdmIVXLCDM]+\)' 
  AND (SELECT COUNT(*) FROM regexp_matches(question_text, '\([ivxlcdmIVXLCDM]+\)', 'g')) >= 2;

-- Show summary
SELECT 
    'rules' as table_name,
    COUNT(*) as total_questions,
    COUNT(CASE WHEN question_text ~ '\([ivxlcdmIVXLCDM]+\)' AND 
                  (SELECT COUNT(*) FROM regexp_matches(question_text, '\([ivxlcdmIVXLCDM]+\)', 'g')) >= 2 
              THEN 1 END) as combination_questions
FROM rules
UNION ALL
SELECT 
    'signs' as table_name,
    COUNT(*) as total_questions,
    COUNT(CASE WHEN question_text ~ '\([ivxlcdmIVXLCDM]+\)' AND 
                  (SELECT COUNT(*) FROM regexp_matches(question_text, '\([ivxlcdmIVXLCDM]+\)', 'g')) >= 2 
              THEN 1 END) as combination_questions
FROM signs
UNION ALL
SELECT 
    'controls' as table_name,
    COUNT(*) as total_questions,
    COUNT(CASE WHEN question_text ~ '\([ivxlcdmIVXLCDM]+\)' AND 
                  (SELECT COUNT(*) FROM regexp_matches(question_text, '\([ivxlcdmIVXLCDM]+\)', 'g')) >= 2 
              THEN 1 END) as combination_questions
FROM controls;

-- Clean up function (optional - comment out if you want to keep it)
-- DROP FUNCTION format_combination_question(TEXT);
















