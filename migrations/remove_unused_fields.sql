-- Migration script to remove unused fields from learners table
-- Fields to remove: date_of_birth, gender, emergency_contact, preferred_language, previous_experience, notes, profile_photo

-- First, let's check if the columns exist before dropping them
-- This ensures the migration is idempotent

-- Remove unused columns from learners table
DO $$ 
BEGIN
    -- Drop columns if they exist
    IF EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'learners' AND column_name = 'date_of_birth') THEN
        ALTER TABLE learners DROP COLUMN date_of_birth;
        RAISE NOTICE 'Dropped column date_of_birth';
    END IF;
    
    IF EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'learners' AND column_name = 'gender') THEN
        ALTER TABLE learners DROP COLUMN gender;
        RAISE NOTICE 'Dropped column gender';
    END IF;
    
    IF EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'learners' AND column_name = 'emergency_contact') THEN
        ALTER TABLE learners DROP COLUMN emergency_contact;
        RAISE NOTICE 'Dropped column emergency_contact';
    END IF;
    
    IF EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'learners' AND column_name = 'preferred_language') THEN
        ALTER TABLE learners DROP COLUMN preferred_language;
        RAISE NOTICE 'Dropped column preferred_language';
    END IF;
    
    IF EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'learners' AND column_name = 'previous_experience') THEN
        ALTER TABLE learners DROP COLUMN previous_experience;
        RAISE NOTICE 'Dropped column previous_experience';
    END IF;
    
    IF EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'learners' AND column_name = 'notes') THEN
        ALTER TABLE learners DROP COLUMN notes;
        RAISE NOTICE 'Dropped column notes';
    END IF;
    
    IF EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'learners' AND column_name = 'profile_photo') THEN
        ALTER TABLE learners DROP COLUMN profile_photo;
        RAISE NOTICE 'Dropped column profile_photo';
    END IF;
    
    -- Add updated_at column if it doesn't exist (for tracking changes)
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'learners' AND column_name = 'updated_at') THEN
        ALTER TABLE learners ADD COLUMN updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP;
        RAISE NOTICE 'Added column updated_at';
    END IF;
    
    RAISE NOTICE 'Migration completed successfully';
END $$;
