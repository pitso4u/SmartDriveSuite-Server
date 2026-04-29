-- ============================================
-- SmartDrive Database Schema Updates
-- Supporting both Learner's License and Driver's License workflows
-- ============================================

-- 1. Add enrollment_type to enrollments table
ALTER TABLE enrollments 
ADD COLUMN IF NOT EXISTS enrollment_type VARCHAR(50) DEFAULT 'drivers_license';

COMMENT ON COLUMN enrollments.enrollment_type IS 'Type of enrollment: learners_license or drivers_license';

-- 2. Make package_id nullable (driver's license doesn't use packages)
ALTER TABLE enrollments 
ALTER COLUMN package_id DROP NOT NULL;

-- 3. Update course_pricing to include both types
-- First, check if columns exist
DO $$ 
BEGIN
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                   WHERE table_name = 'course_pricing' AND column_name = 'course_type') THEN
        ALTER TABLE course_pricing ADD COLUMN course_type VARCHAR(50) DEFAULT 'drivers_license';
    END IF;
    
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                   WHERE table_name = 'course_pricing' AND column_name = 'price_per_lesson') THEN
        ALTER TABLE course_pricing ADD COLUMN price_per_lesson DECIMAL(10,2);
    END IF;
    
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                   WHERE table_name = 'course_pricing' AND column_name = 'discount_at_10_lessons') THEN
        ALTER TABLE course_pricing ADD COLUMN discount_at_10_lessons DECIMAL(10,2) DEFAULT 0;
    END IF;
END $$;

COMMENT ON COLUMN course_pricing.course_type IS 'Type: learners_license or drivers_license';
COMMENT ON COLUMN course_pricing.price_per_lesson IS 'Price per lesson for driver license (null for learner license packages)';
COMMENT ON COLUMN course_pricing.discount_at_10_lessons IS 'Discount amount when purchasing 10 lessons';

-- 4. Insert Learner's License packages
INSERT INTO course_pricing (package_name, license_code, course_type, number_of_lessons, price, is_active)
VALUES 
    ('Learner''s License - 5 Days', 'Learners', 'learners_license', 5, 100.00, true),
    ('Learner''s License - 10 Days', 'Learners', 'learners_license', 10, 200.00, true),
    ('Learner''s License - 20 Days', 'Learners', 'learners_license', 20, 300.00, true)
ON CONFLICT DO NOTHING;

-- 5. Insert/Update Driver's License pricing (per lesson)
INSERT INTO course_pricing (package_name, license_code, course_type, price_per_lesson, discount_at_10_lessons, is_active)
VALUES 
    ('Code 08 - Driving Lessons', 'Code 08', 'drivers_license', 200.00, 500.00, true),
    ('Code 10 - Driving Lessons', 'Code 10', 'drivers_license', 250.00, 500.00, true),
    ('Code 14 - Driving Lessons', 'Code 14', 'drivers_license', 300.00, 500.00, true)
ON CONFLICT DO NOTHING;

-- 6. Create a view for active pricing
CREATE OR REPLACE VIEW vw_active_pricing AS
SELECT 
    pricing_id,
    package_name,
    license_code,
    course_type,
    number_of_lessons,
    price,
    price_per_lesson,
    discount_at_10_lessons,
    is_active,
    CASE 
        WHEN course_type = 'learners_license' THEN 
            package_name || ' - R' || price
        WHEN course_type = 'drivers_license' THEN 
            license_code || ' - R' || price_per_lesson || '/lesson' ||
            CASE WHEN discount_at_10_lessons > 0 
                 THEN ' (R' || discount_at_10_lessons || ' off at 10 lessons)'
                 ELSE ''
            END
    END as display_name
FROM course_pricing
WHERE is_active = true
ORDER BY course_type, license_code;

-- 7. Add helpful comments
COMMENT ON VIEW vw_active_pricing IS 'Active pricing for both learner and driver license courses';

-- Display current pricing
SELECT * FROM vw_active_pricing;

