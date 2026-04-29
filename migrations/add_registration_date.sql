-- Add registration_date column to learners table
-- This will track when the learner was registered for package expiry calculations

ALTER TABLE learners 
ADD COLUMN registration_date TIMESTAMP DEFAULT CURRENT_TIMESTAMP;

-- Update existing learners to have their registration_date set to a reasonable default
-- You may want to adjust this based on your actual data
UPDATE learners 
SET registration_date = CURRENT_TIMESTAMP 
WHERE registration_date IS NULL;

-- Add an index for better performance when querying by registration date
CREATE INDEX idx_learners_registration_date ON learners(registration_date);

-- Add a comment to document the column purpose
COMMENT ON COLUMN learners.registration_date IS 'Date when learner was registered, used for package expiry calculations';
