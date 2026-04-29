-- Migration script to add category column to rules, signs, and controls tables
-- Run this script to add the category column if it doesn't exist

-- Add category column to rules table
DO $$ 
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'rules' AND column_name = 'category'
    ) THEN
        ALTER TABLE rules ADD COLUMN category VARCHAR(50) DEFAULT 'rules';
        UPDATE rules SET category = 'rules' WHERE category IS NULL;
        ALTER TABLE rules ALTER COLUMN category SET NOT NULL;
        RAISE NOTICE 'Added category column to rules table';
    ELSE
        RAISE NOTICE 'Category column already exists in rules table';
    END IF;
END $$;

-- Add category column to signs table
DO $$ 
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'signs' AND column_name = 'category'
    ) THEN
        ALTER TABLE signs ADD COLUMN category VARCHAR(50) DEFAULT 'signs';
        UPDATE signs SET category = 'signs' WHERE category IS NULL;
        ALTER TABLE signs ALTER COLUMN category SET NOT NULL;
        RAISE NOTICE 'Added category column to signs table';
    ELSE
        RAISE NOTICE 'Category column already exists in signs table';
    END IF;
END $$;

-- Add category column to controls table
DO $$ 
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'controls' AND column_name = 'category'
    ) THEN
        ALTER TABLE controls ADD COLUMN category VARCHAR(50) DEFAULT 'controls';
        UPDATE controls SET category = 'controls' WHERE category IS NULL;
        ALTER TABLE controls ALTER COLUMN category SET NOT NULL;
        RAISE NOTICE 'Added category column to controls table';
    ELSE
        RAISE NOTICE 'Category column already exists in controls table';
    END IF;
END $$;

-- Verify the columns were added
SELECT 
    table_name,
    column_name,
    data_type,
    column_default,
    is_nullable
FROM information_schema.columns
WHERE table_name IN ('rules', 'signs', 'controls')
    AND column_name = 'category'
ORDER BY table_name;
















