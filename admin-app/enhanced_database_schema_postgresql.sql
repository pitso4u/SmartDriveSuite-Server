-- ============================================
-- BAKUBUNG DRIVING SCHOOL - ENHANCED DATABASE SCHEMA
-- PostgreSQL Version - Building on existing system + adding new features
-- ============================================

-- ============================================
-- NEW TABLES TO ADD FOR ENHANCED FUNCTIONALITY
-- ============================================

-- 1. VEHICLE MANAGEMENT (NEW)
-- ============================================

CREATE TABLE vehicles (
    vehicle_id SERIAL PRIMARY KEY,
    registration_number VARCHAR(20) UNIQUE NOT NULL,
    vehicle_code VARCHAR(10) CHECK (vehicle_code IN ('Code 08', 'Code 10', 'Code 14')) NOT NULL,
    make VARCHAR(50),
    model VARCHAR(50),
    year INTEGER,
    status VARCHAR(20) CHECK (status IN ('Active', 'Maintenance', 'Inactive')) DEFAULT 'Active',
    current_km INTEGER NOT NULL, -- Current odometer reading
    last_service_km INTEGER,
    next_service_km INTEGER,
    service_interval_km INTEGER DEFAULT 5000,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Create trigger for updated_at
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = CURRENT_TIMESTAMP;
    RETURN NEW;
END;
$$ language 'plpgsql';

CREATE TRIGGER update_vehicles_updated_at BEFORE UPDATE ON vehicles
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TABLE daily_vehicle_logs (
    log_id SERIAL PRIMARY KEY,
    vehicle_id INTEGER NOT NULL,
    log_date DATE NOT NULL,
    opening_km INTEGER NOT NULL,
    closing_km INTEGER,
    total_km_driven INTEGER GENERATED ALWAYS AS (closing_km - opening_km) STORED,
    recorded_by VARCHAR(100) NOT NULL, -- Receptionist name
    opened_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    closed_at TIMESTAMP NULL,
    notes TEXT,
    status VARCHAR(10) CHECK (status IN ('Open', 'Closed')) DEFAULT 'Open',
    FOREIGN KEY (vehicle_id) REFERENCES vehicles(vehicle_id),
    UNIQUE (vehicle_id, log_date)
);

CREATE TABLE vehicle_maintenance (
    maintenance_id SERIAL PRIMARY KEY,
    vehicle_id INTEGER NOT NULL,
    service_date DATE NOT NULL,
    km_at_service INTEGER NOT NULL,
    service_type VARCHAR(100),
    cost DECIMAL(10,2),
    next_service_due_km INTEGER,
    description TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (vehicle_id) REFERENCES vehicles(vehicle_id)
);

-- 2. FINANCIAL MANAGEMENT (NEW)
-- ============================================

CREATE TABLE enrollments (
    enrollment_id SERIAL PRIMARY KEY,
    learner_id INTEGER NOT NULL,
    package_id INTEGER,
    license_code VARCHAR(10) CHECK (license_code IN ('Code 08', 'Code 10', 'Code 14')) NOT NULL,
    total_lessons_purchased INTEGER NOT NULL,
    lessons_completed INTEGER DEFAULT 0,
    lessons_remaining INTEGER GENERATED ALWAYS AS (total_lessons_purchased - lessons_completed) STORED,
    total_amount DECIMAL(10,2) NOT NULL,
    amount_paid DECIMAL(10,2) DEFAULT 0,
    balance DECIMAL(10,2) GENERATED ALWAYS AS (total_amount - amount_paid) STORED,
    enrollment_date DATE NOT NULL,
    agreement_signed BOOLEAN DEFAULT FALSE,
    agreement_signed_date DATE,
    status VARCHAR(20) CHECK (status IN ('Active', 'Completed', 'Forfeited', 'Cancelled')) DEFAULT 'Active',
    notes TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (learner_id) REFERENCES learners(learner_id),
    FOREIGN KEY (package_id) REFERENCES packages(id)
);

CREATE TABLE payments (
    payment_id SERIAL PRIMARY KEY,
    enrollment_id INTEGER NOT NULL,
    learner_id INTEGER NOT NULL, -- Denormalized for quick lookups
    receipt_number VARCHAR(20) UNIQUE NOT NULL,
    payment_date DATE NOT NULL,
    amount DECIMAL(10,2) NOT NULL,
    payment_method VARCHAR(20) CHECK (payment_method IN ('Cash', 'EFT', 'Bank Deposit')) NOT NULL,
    reference_number VARCHAR(50), -- For EFT/Bank deposits
    received_by VARCHAR(100) NOT NULL, -- Receptionist name
    is_duplicate BOOLEAN DEFAULT FALSE,
    original_receipt_number VARCHAR(20),
    notes TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (enrollment_id) REFERENCES enrollments(enrollment_id),
    FOREIGN KEY (learner_id) REFERENCES learners(learner_id)
);

CREATE TABLE daily_cashup (
    cashup_id SERIAL PRIMARY KEY,
    cashup_date DATE UNIQUE NOT NULL,
    total_cash DECIMAL(10,2) NOT NULL,
    total_eft DECIMAL(10,2) NOT NULL,
    total_deposits DECIMAL(10,2) NOT NULL,
    total_collected DECIMAL(10,2) GENERATED ALWAYS AS (total_cash + total_eft + total_deposits) STORED,
    system_calculated_total DECIMAL(10,2),
    variance DECIMAL(10,2) GENERATED ALWAYS AS (total_collected - system_calculated_total) STORED,
    reconciled_by VARCHAR(100) NOT NULL,
    notes TEXT,
    status VARCHAR(20) CHECK (status IN ('Open', 'Reconciled', 'Discrepancy')) DEFAULT 'Open',
    reconciled_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 3. ENHANCED LESSON TRACKING (NEW)
-- ============================================

CREATE TABLE lesson_details (
    lesson_detail_id SERIAL PRIMARY KEY,
    schedule_id INTEGER NOT NULL, -- Links to existing schedules table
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

-- 4. LEARNERS LICENSE TRACKING (NEW)
-- ============================================

CREATE TABLE learners_license_info (
    ll_info_id SERIAL PRIMARY KEY,
    learner_id INTEGER UNIQUE NOT NULL,
    learners_license_number VARCHAR(20),
    learners_license_expiry DATE,
    days_until_expiry INTEGER GENERATED ALWAYS AS (learners_license_expiry - CURRENT_DATE) STORED,
    is_expired BOOLEAN GENERATED ALWAYS AS (learners_license_expiry < CURRENT_DATE) STORED,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (learner_id) REFERENCES learners(learner_id)
);

-- Create trigger for updated_at
CREATE TRIGGER update_learners_license_info_updated_at BEFORE UPDATE ON learners_license_info
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- 5. TEST BOOKING & RESULTS (NEW)
-- ============================================

CREATE TABLE test_bookings (
    test_id SERIAL PRIMARY KEY,
    enrollment_id INTEGER NOT NULL,
    learner_id INTEGER NOT NULL, -- Denormalized
    test_type VARCHAR(20) CHECK (test_type IN ('Learners Test', 'Driving Test')) NOT NULL,
    test_date DATE NOT NULL,
    test_time TIME,
    traffic_department VARCHAR(100),
    vehicle_id INTEGER,
    instructor_id INTEGER,
    instructor_approved BOOLEAN DEFAULT FALSE,
    approval_date DATE,
    office_consultation_completed BOOLEAN DEFAULT FALSE,
    test_hire_required BOOLEAN DEFAULT FALSE,
    test_hire_cost DECIMAL(10,2),
    attempt_number INTEGER DEFAULT 1,
    result VARCHAR(10) CHECK (result IN ('Pending', 'Pass', 'Fail')) DEFAULT 'Pending',
    result_date DATE,
    notes TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (enrollment_id) REFERENCES enrollments(enrollment_id),
    FOREIGN KEY (learner_id) REFERENCES learners(learner_id),
    FOREIGN KEY (vehicle_id) REFERENCES vehicles(vehicle_id),
    FOREIGN KEY (instructor_id) REFERENCES instructors(instructor_id)
);

-- 6. NOTIFICATIONS & COMMUNICATION (NEW)
-- ============================================

CREATE TABLE notifications (
    notification_id SERIAL PRIMARY KEY,
    learner_id INTEGER NOT NULL,
    notification_type VARCHAR(30) CHECK (notification_type IN ('Schedule Change', 'Payment Reminder', 'LL Expiry', 'Test Booking', 'General')) NOT NULL,
    method VARCHAR(20) CHECK (method IN ('Email', 'WhatsApp', 'SMS')) NOT NULL,
    subject VARCHAR(200),
    message TEXT NOT NULL,
    sent_date TIMESTAMP NOT NULL,
    status VARCHAR(10) CHECK (status IN ('Sent', 'Failed', 'Pending')) DEFAULT 'Pending',
    error_message TEXT,
    sent_by VARCHAR(100) NOT NULL,
    FOREIGN KEY (learner_id) REFERENCES learners(learner_id)
);

-- 7. PRICING CONFIGURATION (NEW)
-- ============================================

CREATE TABLE course_pricing (
    pricing_id SERIAL PRIMARY KEY,
    license_code VARCHAR(10) CHECK (license_code IN ('Code 08', 'Code 10', 'Code 14')) NOT NULL,
    package_name VARCHAR(50) NOT NULL,
    number_of_lessons INTEGER NOT NULL,
    price DECIMAL(10,2) NOT NULL,
    includes_test_hire BOOLEAN DEFAULT FALSE,
    description TEXT,
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE lesson_pricing (
    pricing_id SERIAL PRIMARY KEY,
    license_code VARCHAR(10) CHECK (license_code IN ('Code 08', 'Code 10', 'Code 14')) NOT NULL,
    min_lessons INTEGER NOT NULL,
    max_lessons INTEGER,
    price_per_lesson DECIMAL(10,2) NOT NULL,
    total_price DECIMAL(10,2) NOT NULL,
    is_active BOOLEAN DEFAULT TRUE
);

CREATE TABLE special_courses (
    course_id SERIAL PRIMARY KEY,
    course_name VARCHAR(100) NOT NULL,
    duration_days INTEGER,
    price DECIMAL(10,2) NOT NULL,
    description TEXT,
    is_active BOOLEAN DEFAULT TRUE
);

-- ============================================
-- MODIFICATIONS TO EXISTING TABLES
-- ============================================

-- Add to existing 'schedules' table
ALTER TABLE schedules 
ADD COLUMN vehicle_id INTEGER,
ADD COLUMN receipt_verified BOOLEAN DEFAULT FALSE,
ADD COLUMN receipt_number VARCHAR(20);

-- Add foreign key constraint after adding the column
ALTER TABLE schedules 
ADD CONSTRAINT fk_schedules_vehicle_id 
FOREIGN KEY (vehicle_id) REFERENCES vehicles(vehicle_id);

-- Add to existing 'instructors' table
ALTER TABLE instructors
ADD COLUMN license_types VARCHAR(50), -- PostgreSQL doesn't have SET type, using VARCHAR
ADD COLUMN hourly_rate DECIMAL(10,2);

-- Add to existing 'learners' table
ALTER TABLE learners
ADD COLUMN learners_license_number VARCHAR(20),
ADD COLUMN learners_license_expiry DATE;

-- ============================================
-- INDEXES FOR PERFORMANCE
-- ============================================

-- Vehicle logs
CREATE INDEX idx_vehicle_logs_date ON daily_vehicle_logs(log_date);
CREATE INDEX idx_vehicle_logs_status ON daily_vehicle_logs(status);

-- Payments
CREATE INDEX idx_payments_date ON payments(payment_date);
CREATE INDEX idx_payments_learner ON payments(learner_id);
CREATE INDEX idx_payments_method ON payments(payment_method);

-- Enrollments
CREATE INDEX idx_enrollments_learner ON enrollments(learner_id);
CREATE INDEX idx_enrollments_status ON enrollments(status);

-- Lesson details
CREATE INDEX idx_lesson_details_schedule ON lesson_details(schedule_id);
CREATE INDEX idx_lesson_details_vehicle ON lesson_details(vehicle_id);

-- LL Info
CREATE INDEX idx_ll_expiry ON learners_license_info(learners_license_expiry);

-- ============================================
-- VIEWS FOR DASHBOARD & REPORTS
-- ============================================

-- Daily Vehicle Utilization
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
    AND s.status IN ('Scheduled', 'Completed')
LEFT JOIN daily_vehicle_logs dvl ON v.vehicle_id = dvl.vehicle_id 
    AND dvl.log_date = DATE(s.session_date)
GROUP BY v.vehicle_id, v.registration_number, v.vehicle_code, schedule_date, 
         dvl.opening_km, dvl.closing_km, dvl.total_km_driven;

-- Outstanding Balances
CREATE VIEW vw_outstanding_balances AS
SELECT 
    l.learner_id,
    l.full_name,
    l.contact_number,
    e.enrollment_id,
    e.license_code,
    e.total_amount,
    e.amount_paid,
    e.balance,
    e.enrollment_date,
    (CURRENT_DATE - e.enrollment_date) as days_since_enrollment
FROM learners l
JOIN enrollments e ON l.learner_id = e.learner_id
WHERE e.balance > 0 AND e.status = 'Active'
ORDER BY e.balance DESC;

-- Expiring Learners Licenses (30 day warning)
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
WHERE lli.learners_license_expiry <= (CURRENT_DATE + INTERVAL '30 days')
    AND l.status = 'Active'
ORDER BY lli.learners_license_expiry;

-- Daily Cash Summary
CREATE VIEW vw_daily_cash_summary AS
SELECT 
    p.payment_date,
    COUNT(p.payment_id) as number_of_transactions,
    SUM(CASE WHEN p.payment_method = 'Cash' THEN p.amount ELSE 0 END) as total_cash,
    SUM(CASE WHEN p.payment_method = 'EFT' THEN p.amount ELSE 0 END) as total_eft,
    SUM(CASE WHEN p.payment_method = 'Bank Deposit' THEN p.amount ELSE 0 END) as total_deposits,
    SUM(p.amount) as total_collected
FROM payments p
WHERE p.is_duplicate = FALSE
GROUP BY p.payment_date
ORDER BY p.payment_date DESC;

-- Instructor Daily Schedule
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
WHERE i.status = 'Active'
ORDER BY s.session_date, s.session_start_time;

-- Vehicle Maintenance Due
CREATE VIEW vw_vehicles_due_maintenance AS
SELECT 
    v.vehicle_id,
    v.registration_number,
    v.vehicle_code,
    v.current_km,
    v.next_service_km,
    (v.next_service_km - v.current_km) as km_until_service,
    v.status,
    vm.service_date as last_service_date
FROM vehicles v
LEFT JOIN (
    SELECT vehicle_id, MAX(service_date) as service_date
    FROM vehicle_maintenance
    GROUP BY vehicle_id
) vm ON v.vehicle_id = vm.vehicle_id
WHERE v.next_service_km - v.current_km <= 500
    AND v.status = 'Active'
ORDER BY km_until_service;

-- Receptionist Daily Checklist
CREATE VIEW vw_receptionist_daily_checklist AS
SELECT 
    CURRENT_DATE as check_date,
    -- Vehicle logs status
    (SELECT COUNT(*) FROM daily_vehicle_logs 
     WHERE log_date = CURRENT_DATE AND status = 'Open') as vehicles_not_closed,
    -- Cash reconciliation status
    (SELECT status FROM daily_cashup WHERE cashup_date = CURRENT_DATE) as cashup_status,
    -- Today's scheduled lessons
    (SELECT COUNT(*) FROM schedules 
     WHERE session_date = CURRENT_DATE AND status = 'Scheduled') as lessons_scheduled_today,
    -- Receipts without verification
    (SELECT COUNT(*) FROM schedules 
     WHERE session_date = CURRENT_DATE AND receipt_verified = FALSE) as unverified_receipts,
    -- Expiring licenses this week
    (SELECT COUNT(*) FROM learners_license_info 
     WHERE days_until_expiry BETWEEN 0 AND 7) as licenses_expiring_this_week,
    -- Outstanding balances
    (SELECT COUNT(*) FROM enrollments 
     WHERE balance > 0 AND status = 'Active') as learners_with_balance;

-- ============================================
-- INITIAL DATA SETUP
-- ============================================

-- Insert pricing from pamphlet (Code 08)
INSERT INTO course_pricing (license_code, package_name, number_of_lessons, price, includes_test_hire, is_active) VALUES
('Code 08', 'Package 2', 20, 3500.00, TRUE, TRUE),
('Code 08', 'Package 3', 40, 6500.00, TRUE, TRUE);

-- Code 08 individual pricing
INSERT INTO lesson_pricing (license_code, min_lessons, max_lessons, price_per_lesson, total_price, is_active) VALUES
('Code 08', 1, 1, 200.00, 200.00, TRUE),
('Code 08', 5, 5, 200.00, 1000.00, TRUE),
('Code 08', 10, 10, 150.00, 1500.00, TRUE),
('Code 08', 15, 15, 133.33, 2000.00, TRUE);

-- Code 10 pricing
INSERT INTO course_pricing (license_code, package_name, number_of_lessons, price, includes_test_hire, is_active) VALUES
('Code 10', 'Package 2', 20, 4500.00, TRUE, TRUE),
('Code 10', 'Package 3', 40, 7000.00, TRUE, TRUE);

INSERT INTO lesson_pricing (license_code, min_lessons, max_lessons, price_per_lesson, total_price, is_active) VALUES
('Code 10', 1, 1, 250.00, 250.00, TRUE),
('Code 10', 5, 5, 250.00, 1250.00, TRUE),
('Code 10', 10, 10, 200.00, 2000.00, TRUE),
('Code 10', 15, 15, 200.00, 3000.00, TRUE);

-- Code 14 pricing
INSERT INTO course_pricing (license_code, package_name, number_of_lessons, price, includes_test_hire, is_active) VALUES
('Code 14', 'Package 2', 20, 7000.00, TRUE, TRUE),
('Code 14', 'Package 3', 40, 12000.00, TRUE, TRUE);

INSERT INTO lesson_pricing (license_code, min_lessons, max_lessons, price_per_lesson, total_price, is_active) VALUES
('Code 14', 1, 1, 400.00, 400.00, TRUE),
('Code 14', 5, 5, 400.00, 2000.00, TRUE),
('Code 14', 10, 10, 300.00, 3000.00, TRUE),
('Code 14', 15, 15, 266.67, 4000.00, TRUE);

-- Special courses
INSERT INTO special_courses (course_name, duration_days, price, is_active) VALUES
('Learners Licence - 5 Days', 5, 100.00, TRUE),
('Learners Licence - 10 Days', 10, 200.00, TRUE),
('Learners Licence - 20 Days', 20, 300.00, TRUE),
('Forklift Training', 5, 1500.00, TRUE),
('Dangerous Goods', 2, 1500.00, TRUE);

-- ============================================
-- SCRIPT COMPLETION MESSAGE
-- ============================================

SELECT 'Enhanced database schema has been successfully applied to PostgreSQL!' as status,
       'New tables: vehicles, daily_vehicle_logs, vehicle_maintenance, enrollments, payments, daily_cashup, lesson_details, learners_license_info, test_bookings, notifications, course_pricing, lesson_pricing, special_courses' as new_tables,
       'Modified tables: schedules, instructors, learners' as modified_tables,
       'Added: indexes, views, and initial pricing data' as additional_features;
