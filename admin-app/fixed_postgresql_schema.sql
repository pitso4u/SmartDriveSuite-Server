-- ============================================
-- FIXED POSTGRESQL SCHEMA - Addressing the errors
-- ============================================

-- First, let's check what tables exist
\dt

-- Fix the daily_cashup table (remove dependency on generated column)
DROP TABLE IF EXISTS daily_cashup CASCADE;

CREATE TABLE daily_cashup (
    cashup_id SERIAL PRIMARY KEY,
    cashup_date DATE UNIQUE NOT NULL,
    total_cash DECIMAL(10,2) NOT NULL,
    total_eft DECIMAL(10,2) NOT NULL,
    total_deposits DECIMAL(10,2) NOT NULL,
    total_collected DECIMAL(10,2) GENERATED ALWAYS AS (total_cash + total_eft + total_deposits) STORED,
    system_calculated_total DECIMAL(10,2),
    variance DECIMAL(10,2), -- Remove generated column, calculate manually
    reconciled_by VARCHAR(100) NOT NULL,
    notes TEXT,
    status VARCHAR(20) CHECK (status IN ('Open', 'Reconciled', 'Discrepancy')) DEFAULT 'Open',
    reconciled_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Fix the learners_license_info table (remove CURRENT_DATE from generated column)
DROP TABLE IF EXISTS learners_license_info CASCADE;

CREATE TABLE learners_license_info (
    ll_info_id SERIAL PRIMARY KEY,
    learner_id INTEGER UNIQUE NOT NULL,
    learners_license_number VARCHAR(20),
    learners_license_expiry DATE,
    days_until_expiry INTEGER, -- Remove generated column, calculate with trigger
    is_expired BOOLEAN, -- Remove generated column, calculate with trigger
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (learner_id) REFERENCES learners(learner_id)
);

-- Create trigger for updated_at
CREATE TRIGGER update_learners_license_info_updated_at BEFORE UPDATE ON learners_license_info
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- Create function to calculate days until expiry and expired status
CREATE OR REPLACE FUNCTION calculate_license_status()
RETURNS TRIGGER AS $$
BEGIN
    IF NEW.learners_license_expiry IS NOT NULL THEN
        NEW.days_until_expiry = NEW.learners_license_expiry - CURRENT_DATE;
        NEW.is_expired = NEW.learners_license_expiry < CURRENT_DATE;
    END IF;
    RETURN NEW;
END;
$$ language 'plpgsql';

-- Create trigger to calculate license status
CREATE TRIGGER calculate_license_status_trigger 
    BEFORE INSERT OR UPDATE ON learners_license_info
    FOR EACH ROW EXECUTE FUNCTION calculate_license_status();

-- Create the lesson_details table (check if schedules exists first)
DO $$
BEGIN
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'schedules') THEN
        CREATE TABLE lesson_details (
            lesson_detail_id SERIAL PRIMARY KEY,
            schedule_id INTEGER NOT NULL,
            enrollment_id INTEGER NOT NULL,
            vehicle_id INTEGER NOT NULL,
            lesson_number INTEGER NOT NULL,
            start_km INTEGER,
            end_km INTEGER,
            km_driven INTEGER GENERATED ALWAYS AS (end_km - start_km) STORED,
            lesson_content TEXT,
            skills_practiced TEXT,
            instructor_feedback TEXT,
            student_signature_path VARCHAR(255),
            instructor_signature_path VARCHAR(255),
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            FOREIGN KEY (schedule_id) REFERENCES schedules(schedule_id),
            FOREIGN KEY (enrollment_id) REFERENCES enrollments(enrollment_id),
            FOREIGN KEY (vehicle_id) REFERENCES vehicles(vehicle_id)
        );
        
        -- Create indexes for lesson_details
        CREATE INDEX idx_lesson_details_schedule ON lesson_details(schedule_id);
        CREATE INDEX idx_lesson_details_vehicle ON lesson_details(vehicle_id);
    ELSE
        RAISE NOTICE 'schedules table does not exist, skipping lesson_details table';
    END IF;
END $$;

-- Create index for learners_license_info
CREATE INDEX idx_ll_expiry ON learners_license_info(learners_license_expiry);

-- Fix the views that depend on missing tables
-- Drop existing views first
DROP VIEW IF EXISTS vw_daily_vehicle_utilization CASCADE;
DROP VIEW IF EXISTS vw_instructor_daily_schedule CASCADE;
DROP VIEW IF EXISTS vw_receptionist_daily_checklist CASCADE;

-- Create views only for tables that exist
DO $$
BEGIN
    -- Daily Vehicle Utilization (only if schedules exists)
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'schedules') THEN
        EXECUTE '
        CREATE VIEW vw_daily_vehicle_utilization AS
        SELECT 
            v.vehicle_id,
            v.registration_number,
            v.vehicle_code,
            DATE(s.session_date) as schedule_date,
            COUNT(s.schedule_id) as total_lessons,
            SUM(EXTRACT(EPOCH FROM (s.session_end_time - s.session_start_time))/60) as total_minutes,
            ROUND(SUM(EXTRACT(EPOCH FROM (s.session_end_time - s.session_start_time))/3600), 2) as total_hours,
            dvl.opening_km,
            dvl.closing_km,
            dvl.total_km_driven
        FROM vehicles v
        LEFT JOIN schedules s ON v.vehicle_id = s.vehicle_id 
            AND s.status IN (''Scheduled'', ''Completed'')
        LEFT JOIN daily_vehicle_logs dvl ON v.vehicle_id = dvl.vehicle_id 
            AND dvl.log_date = DATE(s.session_date)
        GROUP BY v.vehicle_id, v.registration_number, v.vehicle_code, schedule_date, 
                 dvl.opening_km, dvl.closing_km, dvl.total_km_driven';
    END IF;

    -- Instructor Daily Schedule (only if schedules exists)
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'schedules') THEN
        EXECUTE '
        CREATE VIEW vw_instructor_daily_schedule AS
        SELECT 
            i.instructor_id,
            i.name as instructor_name,
            DATE(s.session_date) as schedule_date,
            s.session_start_time,
            s.session_end_time,
            l.full_name as learner_name,
            l.contact_number as learner_phone,
            v.registration_number,
            s.lesson_type,
            s.status,
            s.receipt_verified
        FROM instructors i
        JOIN schedules s ON i.instructor_id = s.instructor_id
        JOIN learners l ON s.learner_id = l.learner_id
        LEFT JOIN vehicles v ON s.vehicle_id = v.vehicle_id
        WHERE i.status = ''Active''
        ORDER BY s.session_date, s.session_start_time';
    END IF;

    -- Receptionist Daily Checklist (simplified version)
    EXECUTE '
    CREATE VIEW vw_receptionist_daily_checklist AS
    SELECT 
        CURRENT_DATE as check_date,
        -- Vehicle logs status
        (SELECT COUNT(*) FROM daily_vehicle_logs 
         WHERE log_date = CURRENT_DATE AND status = ''Open'') as vehicles_not_closed,
        -- Cash reconciliation status
        (SELECT status FROM daily_cashup WHERE cashup_date = CURRENT_DATE) as cashup_status,
        -- Outstanding balances
        (SELECT COUNT(*) FROM enrollments 
         WHERE balance > 0 AND status = ''Active'') as learners_with_balance';
         
    -- Add schedule-related fields only if schedules table exists
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'schedules') THEN
        EXECUTE '
        CREATE OR REPLACE VIEW vw_receptionist_daily_checklist AS
        SELECT 
            CURRENT_DATE as check_date,
            -- Vehicle logs status
            (SELECT COUNT(*) FROM daily_vehicle_logs 
             WHERE log_date = CURRENT_DATE AND status = ''Open'') as vehicles_not_closed,
            -- Cash reconciliation status
            (SELECT status FROM daily_cashup WHERE cashup_date = CURRENT_DATE) as cashup_status,
            -- Today''s scheduled lessons
            (SELECT COUNT(*) FROM schedules 
             WHERE session_date = CURRENT_DATE AND status = ''Scheduled'') as lessons_scheduled_today,
            -- Receipts without verification
            (SELECT COUNT(*) FROM schedules 
             WHERE session_date = CURRENT_DATE AND receipt_verified = FALSE) as unverified_receipts,
            -- Outstanding balances
            (SELECT COUNT(*) FROM enrollments 
             WHERE balance > 0 AND status = ''Active'') as learners_with_balance';
    END IF;
    
    -- Add license expiry fields only if learners_license_info exists
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'learners_license_info') THEN
        EXECUTE '
        CREATE OR REPLACE VIEW vw_receptionist_daily_checklist AS
        SELECT 
            CURRENT_DATE as check_date,
            -- Vehicle logs status
            (SELECT COUNT(*) FROM daily_vehicle_logs 
             WHERE log_date = CURRENT_DATE AND status = ''Open'') as vehicles_not_closed,
            -- Cash reconciliation status
            (SELECT status FROM daily_cashup WHERE cashup_date = CURRENT_DATE) as cashup_status,
            -- Outstanding balances
            (SELECT COUNT(*) FROM enrollments 
             WHERE balance > 0 AND status = ''Active'') as learners_with_balance,
            -- Expiring licenses this week
            (SELECT COUNT(*) FROM learners_license_info 
             WHERE days_until_expiry BETWEEN 0 AND 7) as licenses_expiring_this_week';
             
        -- Add schedule fields if both exist
        IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'schedules') THEN
            EXECUTE '
            CREATE OR REPLACE VIEW vw_receptionist_daily_checklist AS
            SELECT 
                CURRENT_DATE as check_date,
                -- Vehicle logs status
                (SELECT COUNT(*) FROM daily_vehicle_logs 
                 WHERE log_date = CURRENT_DATE AND status = ''Open'') as vehicles_not_closed,
                -- Cash reconciliation status
                (SELECT status FROM daily_cashup WHERE cashup_date = CURRENT_DATE) as cashup_status,
                -- Today''s scheduled lessons
                (SELECT COUNT(*) FROM schedules 
                 WHERE session_date = CURRENT_DATE AND status = ''Scheduled'') as lessons_scheduled_today,
                -- Receipts without verification
                (SELECT COUNT(*) FROM schedules 
                 WHERE session_date = CURRENT_DATE AND receipt_verified = FALSE) as unverified_receipts,
                -- Outstanding balances
                (SELECT COUNT(*) FROM enrollments 
                 WHERE balance > 0 AND status = ''Active'') as learners_with_balance,
                -- Expiring licenses this week
                (SELECT COUNT(*) FROM learners_license_info 
                 WHERE days_until_expiry BETWEEN 0 AND 7) as licenses_expiring_this_week';
        END IF;
    END IF;
END $$;

-- Create the expiring licenses view only if learners_license_info exists
DO $$
BEGIN
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'learners_license_info') THEN
        EXECUTE '
        CREATE VIEW vw_expiring_licenses AS
        SELECT 
            l.learner_id,
            l.full_name,
            l.contact_number,
            l.email,
            lli.learners_license_number,
            lli.learners_license_expiry,
            lli.days_until_expiry,
            lli.is_expired
        FROM learners l
        JOIN learners_license_info lli ON l.learner_id = lli.learner_id
        WHERE lli.learners_license_expiry <= (CURRENT_DATE + INTERVAL ''30 days'')
            AND l.status = ''Active''
        ORDER BY lli.learners_license_expiry';
    END IF;
END $$;

-- Create a function to calculate variance for daily_cashup
CREATE OR REPLACE FUNCTION calculate_cashup_variance()
RETURNS TRIGGER AS $$
BEGIN
    IF NEW.system_calculated_total IS NOT NULL THEN
        NEW.variance = NEW.total_collected - NEW.system_calculated_total;
    END IF;
    RETURN NEW;
END;
$$ language 'plpgsql';

-- Create trigger for variance calculation
CREATE TRIGGER calculate_cashup_variance_trigger 
    BEFORE INSERT OR UPDATE ON daily_cashup
    FOR EACH ROW EXECUTE FUNCTION calculate_cashup_variance();

-- Show what was created successfully
SELECT 'Fixed PostgreSQL schema applied successfully!' as status;

-- Show existing tables
\dt

-- Show existing views
\dv vw_*
