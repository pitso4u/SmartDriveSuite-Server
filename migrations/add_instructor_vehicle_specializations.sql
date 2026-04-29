-- ============================================
-- INSTRUCTOR VEHICLE CODE SPECIALIZATION ENHANCEMENT
-- ============================================
-- This migration adds support for multiple vehicle code specializations
-- based on license hierarchy rules

-- Add new columns to instructors table
ALTER TABLE instructors 
ADD COLUMN IF NOT EXISTS license_code VARCHAR(10),
ADD COLUMN IF NOT EXISTS specializations TEXT[] DEFAULT '{}';

-- Create index for efficient querying of specializations
CREATE INDEX IF NOT EXISTS idx_instructors_specializations ON instructors USING GIN (specializations);

-- Add a check constraint to ensure license codes are valid
ALTER TABLE instructors 
ADD CONSTRAINT IF NOT EXISTS chk_valid_license_code 
CHECK (license_code IN ('Code 8', 'Code 10', 'Code 14') OR license_code IS NULL);

-- Create a function to validate specializations based on license hierarchy
CREATE OR REPLACE FUNCTION validate_instructor_specializations()
RETURNS TRIGGER AS $$
BEGIN
    -- If license_code is set, validate specializations
    IF NEW.license_code IS NOT NULL THEN
        -- Check if specializations are valid for the license code
        CASE NEW.license_code
            WHEN 'Code 8' THEN
                -- Code 8 can only train Code 8
                IF NOT (NEW.specializations = ARRAY['Code 8'] OR NEW.specializations = '{}') THEN
                    RAISE EXCEPTION 'Code 8 license can only train Code 8 vehicles';
                END IF;
            WHEN 'Code 10' THEN
                -- Code 10 can train Code 8 and Code 10
                IF NOT (NEW.specializations <@ ARRAY['Code 8', 'Code 10'] AND 
                       NOT (NEW.specializations && ARRAY['Code 14'])) THEN
                    RAISE EXCEPTION 'Code 10 license can only train Code 8 and Code 10 vehicles';
                END IF;
            WHEN 'Code 14' THEN
                -- Code 14 can train Code 8, Code 10, and Code 14
                IF NOT (NEW.specializations <@ ARRAY['Code 8', 'Code 10', 'Code 14']) THEN
                    RAISE EXCEPTION 'Code 14 license can train Code 8, Code 10, and Code 14 vehicles';
                END IF;
        END CASE;
    END IF;
    
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Create trigger to enforce specialization validation
DROP TRIGGER IF EXISTS trg_validate_instructor_specializations ON instructors;
CREATE TRIGGER trg_validate_instructor_specializations
    BEFORE INSERT OR UPDATE ON instructors
    FOR EACH ROW
    EXECUTE FUNCTION validate_instructor_specializations();

-- Create a function to auto-populate specializations based on license code
CREATE OR REPLACE FUNCTION auto_populate_specializations()
RETURNS TRIGGER AS $$
BEGIN
    -- Auto-populate specializations based on license hierarchy
    IF NEW.license_code IS NOT NULL AND (NEW.specializations = '{}' OR NEW.specializations IS NULL) THEN
        CASE NEW.license_code
            WHEN 'Code 8' THEN
                NEW.specializations := ARRAY['Code 8'];
            WHEN 'Code 10' THEN
                NEW.specializations := ARRAY['Code 8', 'Code 10'];
            WHEN 'Code 14' THEN
                NEW.specializations := ARRAY['Code 8', 'Code 10', 'Code 14'];
        END CASE;
    END IF;
    
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Create trigger to auto-populate specializations
DROP TRIGGER IF EXISTS trg_auto_populate_specializations ON instructors;
CREATE TRIGGER trg_auto_populate_specializations
    BEFORE INSERT OR UPDATE ON instructors
    FOR EACH ROW
    EXECUTE FUNCTION auto_populate_specializations();

-- Update existing instructors to have default specializations
-- This is a one-time migration for existing data
UPDATE instructors 
SET license_code = 'Code 14', 
    specializations = ARRAY['Code 8', 'Code 10', 'Code 14']
WHERE specialization IS NOT NULL 
AND specialization != '' 
AND license_code IS NULL;

-- For instructors without specialization, default to Code 8
UPDATE instructors 
SET license_code = 'Code 8', 
    specializations = ARRAY['Code 8']
WHERE license_code IS NULL 
AND (specialization IS NULL OR specialization = '');

-- Add comments for documentation
COMMENT ON COLUMN instructors.license_code IS 'Primary license code of the instructor (Code 8, Code 10, or Code 14)';
COMMENT ON COLUMN instructors.specializations IS 'Array of vehicle codes the instructor is licensed to train (based on license hierarchy)';
COMMENT ON FUNCTION validate_instructor_specializations() IS 'Validates that instructor specializations match license hierarchy rules';
COMMENT ON FUNCTION auto_populate_specializations() IS 'Auto-populates specializations array based on license code hierarchy';
