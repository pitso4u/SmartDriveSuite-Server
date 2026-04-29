-- Migration script to remove active_package_id from learners table
-- This field is being removed as it's not needed for the simplified learner registration

-- Remove active_package_id column from learners table
DO $$ 
BEGIN
    -- Drop active_package_id column if it exists
    IF EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'learners' AND column_name = 'active_package_id') THEN
        ALTER TABLE learners DROP COLUMN active_package_id;
        RAISE NOTICE 'Dropped column active_package_id';
    ELSE
        RAISE NOTICE 'Column active_package_id does not exist or already removed';
    END IF;
    
    RAISE NOTICE 'Migration completed successfully';
END $$;
