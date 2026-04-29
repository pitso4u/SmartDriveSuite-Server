-- Add status column to instructors table if it doesn't exist
DO $$ BEGIN
    ALTER TABLE instructors ADD COLUMN status VARCHAR(20) DEFAULT 'Active';
EXCEPTION
    WHEN duplicate_column THEN RAISE NOTICE 'column status already exists in instructors.';
END $$;

-- Update any existing instructors to have 'Active' status
UPDATE instructors SET status = 'Active' WHERE status IS NULL;
