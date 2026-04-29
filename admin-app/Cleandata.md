Perfect! I've created an enhanced schema that builds on your existing system. Here's what I've done:
Summary of Changes:
✅ Kept Your Existing Tables (Untouched)

learners
instructors
schedules
packages
learner_packages
questions
progress_tracking
controls, signs, rules
please add this to the database
✨ New Tables Added (7 Major Categories)

Vehicle Management (3 tables)

vehicles - Fleet registry
daily_vehicle_logs - Morning/evening KM tracking
vehicle_maintenance - Service history


Financial Management (3 tables)

enrollments - Links learners to packages with payment tracking
payments - Receipt tracking (unique numbers)
daily_cashup - Daily reconciliation with variance detection


Enhanced Lesson Tracking (1 table)

lesson_details - Links to your existing schedules + adds KM & signatures


License Tracking (1 table)

learners_license_info - Auto-calculates expiry status


Test Management (1 table)

test_bookings - Instructor approval + results


Communication (1 table)

notifications - Email/WhatsApp log


Pricing Configuration (3 tables)

course_pricing - Packages from pamphlet
lesson_pricing - Individual lesson rates
special_courses - Learners classes, Forklift, etc.



🔧 Minor Modifications to Existing Tables
-- ============================================
-- BAKUBUNG DRIVING SCHOOL -please  ENHANCE DATABASE SCHEMA
-- Building on existing system + adding new features
-- ============================================

-- ============================================
-- EXISTING TABLES (Your Current Schema)
-- ============================================

-- Already exists in your system
CREATE TABLE learners (
    learner_id INT PRIMARY KEY ,
    username VARCHAR(50) UNIQUE NOT NULL,
    password VARCHAR(255) NOT NULL,
    full_name VARCHAR(100) NOT NULL,
    address TEXT,
    contact_number VARCHAR(20),
    email VARCHAR(100),
    id_number VARCHAR(13),
    package_type VARCHAR(50),
    status ENUM('Active', 'Inactive', 'Expired') DEFAULT 'Active',
    registration_date DATE NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Already exists in your system
CREATE TABLE instructors (
    instructor_id INT PRIMARY KEY ,
    name VARCHAR(100) NOT NULL,
    instructor_name VARCHAR(100), -- Duplicate field, consider removing
    email VARCHAR(100),
    contact_number VARCHAR(20),
    specialization VARCHAR(100),
    experience_years INT,
    hire_date DATE,
    status ENUM('Active', 'Inactive', 'On Leave') DEFAULT 'Active',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Already exists in your system
CREATE TABLE schedules (
    schedule_id INT PRIMARY KEY ,
    learner_id INT NOT NULL,
    learner_name VARCHAR(100), -- Denormalized
    instructor_id INT,
    instructor_name VARCHAR(100), -- Denormalized
    session_date DATE NOT NULL,
    session_start_time TIME NOT NULL,
    session_end_time TIME NOT NULL,
    lesson_type ENUM('Theory', 'Practical', 'Assessment') NOT NULL,
    status ENUM('Scheduled', 'Completed', 'Cancelled', 'Rescheduled', 'No_Show') DEFAULT 'Scheduled',
    schedule_type ENUM('learner_license', 'driving_appointment') NOT NULL,
    max_capacity INT DEFAULT 1,
    current_bookings INT DEFAULT 0,
    notes TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (learner_id) REFERENCES learners(learner_id),
    FOREIGN KEY (instructor_id) REFERENCES instructors(instructor_id)
);

-- Already exists in your system
CREATE TABLE packages (
    id INT PRIMARY KEY ,
    name VARCHAR(100) NOT NULL,
    duration_days INT NOT NULL,
    total_tests INT NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Already exists in your system
CREATE TABLE learner_packages (
    id INT PRIMARY KEY ,
    learner_id INT NOT NULL,
    package_id INT NOT NULL,
    assigned_date DATE DEFAULT (CURRENT_DATE),
    FOREIGN KEY (learner_id) REFERENCES learners(learner_id),
    FOREIGN KEY (package_id) REFERENCES packages(id)
);

-- Already exists in your system
CREATE TABLE questions (
    question_id INT PRIMARY KEY ,
    id INT, -- Duplicate? Consider removing
    category ENUM('controls', 'signs', 'rules') NOT NULL,
    question_text TEXT NOT NULL,
    image_url VARCHAR(255),
    has_image BOOLEAN DEFAULT FALSE,
    option1 VARCHAR(255) NOT NULL,
    option2 VARCHAR(255) NOT NULL,
    option3 VARCHAR(255) NOT NULL,
    correct_option ENUM('1', '2', '3') NOT NULL
);

-- Already exists in your system
CREATE TABLE progress_tracking (
    id INT PRIMARY KEY ,
    learner_id INT NOT NULL,
    learner_name VARCHAR(100),
    learner_username VARCHAR(50),
    FOREIGN KEY (learner_id) REFERENCES learners(learner_id)
);

-- Already exists in your system (assumed structure)
CREATE TABLE controls (
    id INT PRIMARY KEY 
    -- Add other fields based on your actual structure
);

-- Already exists in your system (assumed structure)
CREATE TABLE signs (
    id INT PRIMARY KEY 
    -- Add other fields based on your actual structure
);

-- Already exists in your system (assumed structure)
CREATE TABLE rules (
    id INT PRIMARY KEY 
    -- Add other fields based on your actual structure
);

-- ============================================ add this tables
-- NEW TABLES TO ADD FOR ENHANCED FUNCTIONALITY
-- ============================================

-- 1. VEHICLE MANAGEMENT (NEW)
-- ============================================

CREATE TABLE vehicles (
    vehicle_id INT PRIMARY KEY ,
    registration_number VARCHAR(20) UNIQUE NOT NULL,
    vehicle_code ENUM('Code 08', 'Code 10', 'Code 14') NOT NULL,
    make VARCHAR(50),
    model VARCHAR(50),
    year INT,
    status ENUM('Active', 'Maintenance', 'Inactive') DEFAULT 'Active',
    current_km INT NOT NULL, -- Current odometer reading
    last_service_km INT,
    next_service_km INT,
    service_interval_km INT DEFAULT 5000,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

CREATE TABLE daily_vehicle_logs (
    log_id INT PRIMARY KEY ,
    vehicle_id INT NOT NULL,
    log_date DATE NOT NULL,
    opening_km INT NOT NULL,
    closing_km INT,
    total_km_driven INT GENERATED ALWAYS AS (closing_km - opening_km) STORED,
    recorded_by VARCHAR(100) NOT NULL, -- Receptionist name
    opened_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    closed_at TIMESTAMP NULL,
    notes TEXT,
    status ENUM('Open', 'Closed') DEFAULT 'Open',
    FOREIGN KEY (vehicle_id) REFERENCES vehicles(vehicle_id),
    UNIQUE KEY unique_vehicle_date (vehicle_id, log_date)
);

CREATE TABLE vehicle_maintenance (
    maintenance_id INT PRIMARY KEY ,
    vehicle_id INT NOT NULL,
    service_date DATE NOT NULL,
    km_at_service INT NOT NULL,
    service_type VARCHAR(100),
    cost DECIMAL(10,2),
    next_service_due_km INT,
    description TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (vehicle_id) REFERENCES vehicles(vehicle_id)
);

-- 2. FINANCIAL MANAGEMENT (NEW)
-- ============================================

CREATE TABLE enrollments (
    enrollment_id INT PRIMARY KEY ,
    learner_id INT NOT NULL,
    package_id INT,
    license_code ENUM('Code 08', 'Code 10', 'Code 14') NOT NULL,
    total_lessons_purchased INT NOT NULL,
    lessons_completed INT DEFAULT 0,
    lessons_remaining INT GENERATED ALWAYS AS (total_lessons_purchased - lessons_completed) STORED,
    total_amount DECIMAL(10,2) NOT NULL,
    amount_paid DECIMAL(10,2) DEFAULT 0,
    balance DECIMAL(10,2) GENERATED ALWAYS AS (total_amount - amount_paid) STORED,
    enrollment_date DATE NOT NULL,
    agreement_signed BOOLEAN DEFAULT FALSE,
    agreement_signed_date DATE,
    status ENUM('Active', 'Completed', 'Forfeited', 'Cancelled') DEFAULT 'Active',
    notes TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (learner_id) REFERENCES learners(learner_id),
    FOREIGN KEY (package_id) REFERENCES packages(id)
);

CREATE TABLE payments (
    payment_id INT PRIMARY KEY ,
    enrollment_id INT NOT NULL,
    learner_id INT NOT NULL, -- Denormalized for quick lookups
    receipt_number VARCHAR(20) UNIQUE NOT NULL,
    payment_date DATE NOT NULL,
    amount DECIMAL(10,2) NOT NULL,
    payment_method ENUM('Cash', 'EFT', 'Bank Deposit') NOT NULL,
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
    cashup_id INT PRIMARY KEY ,
    cashup_date DATE UNIQUE NOT NULL,
    total_cash DECIMAL(10,2) NOT NULL,
    total_eft DECIMAL(10,2) NOT NULL,
    total_deposits DECIMAL(10,2) NOT NULL,
    total_collected DECIMAL(10,2) GENERATED ALWAYS AS (total_cash + total_eft + total_deposits) STORED,
    system_calculated_total DECIMAL(10,2),
    variance DECIMAL(10,2) GENERATED ALWAYS AS (total_collected - system_calculated_total) STORED,
    reconciled_by VARCHAR(100) NOT NULL,
    notes TEXT,
    status ENUM('Open', 'Reconciled', 'Discrepancy') DEFAULT 'Open',
    reconciled_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
add
-- 3. ENHANCED LESSON TRACKING (NEW)
-- ============================================

CREATE TABLE lesson_details (
    lesson_detail_id INT PRIMARY KEY ,
    schedule_id INT NOT NULL, -- Links to existing schedules table
    enrollment_id INT NOT NULL,
    vehicle_id INT NOT NULL,
    lesson_number INT NOT NULL,
    start_km INT,
    end_km INT,
    km_driven INT GENERATED ALWAYS AS (end_km - start_km) STORED,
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
    ll_info_id INT PRIMARY KEY ,
    learner_id INT UNIQUE NOT NULL,
    learners_license_number VARCHAR(20),
    learners_license_expiry DATE,
    days_until_expiry INT GENERATED ALWAYS AS (DATEDIFF(learners_license_expiry, CURDATE())) STORED,
    is_expired BOOLEAN GENERATED ALWAYS AS (learners_license_expiry < CURDATE()) STORED,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (learner_id) REFERENCES learners(learner_id)
);

-- 5. TEST BOOKING & RESULTS (NEW)
-- ============================================

CREATE TABLE test_bookings (
    test_id INT PRIMARY KEY ,
    enrollment_id INT NOT NULL,
    learner_id INT NOT NULL, -- Denormalized
    test_type ENUM('Learners Test', 'Driving Test') NOT NULL,
    test_date DATE NOT NULL,
    test_time TIME,
    traffic_department VARCHAR(100),
    vehicle_id INT,
    instructor_id INT,
    instructor_approved BOOLEAN DEFAULT FALSE,
    approval_date DATE,
    office_consultation_completed BOOLEAN DEFAULT FALSE,
    test_hire_required BOOLEAN DEFAULT FALSE,
    test_hire_cost DECIMAL(10,2),
    attempt_number INT DEFAULT 1,
    result ENUM('Pending', 'Pass', 'Fail') DEFAULT 'Pending',
    result_date DATE,
    notes TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (enrollment_id) REFERENCES enrollments(enrollment_id),
    FOREIGN KEY (learner_id) REFERENCES learners(learner_id),
    FOREIGN KEY (vehicle_id) REFERENCES vehicles(vehicle_id),
    FOREIGN KEY (instructor_id) REFERENCES instructors(instructor_id)
);
add
-- 6. NOTIFICATIONS & COMMUNICATION (NEW)
-- ============================================

CREATE TABLE notifications (
    notification_id INT PRIMARY KEY ,
    learner_id INT NOT NULL,
    notification_type ENUM('Schedule Change', 'Payment Reminder', 'LL Expiry', 'Test Booking', 'General') NOT NULL,
    method ENUM('Email', 'WhatsApp', 'SMS') NOT NULL,
    subject VARCHAR(200),
    message TEXT NOT NULL,
    sent_date DATETIME NOT NULL,
    status ENUM('Sent', 'Failed', 'Pending') DEFAULT 'Pending',
    error_message TEXT,
    sent_by VARCHAR(100) NOT NULL,
    FOREIGN KEY (learner_id) REFERENCES learners(learner_id)
);

-- 7. PRICING CONFIGURATION (NEW)
-- ============================================

CREATE TABLE course_pricing (
    pricing_id INT PRIMARY KEY ,
    license_code ENUM('Code 08', 'Code 10', 'Code 14') NOT NULL,
    package_name VARCHAR(50) NOT NULL,
    number_of_lessons INT NOT NULL,
    price DECIMAL(10,2) NOT NULL,
    includes_test_hire BOOLEAN DEFAULT FALSE,
    description TEXT,
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE lesson_pricing (
    pricing_id INT PRIMARY KEY ,
    license_code ENUM('Code 08', 'Code 10', 'Code 14') NOT NULL,
    min_lessons INT NOT NULL,
    max_lessons INT,
    price_per_lesson DECIMAL(10,2) NOT NULL,
    total_price DECIMAL(10,2) NOT NULL,
    is_active BOOLEAN DEFAULT TRUE
);

CREATE TABLE special_courses (
    course_id INT PRIMARY KEY ,
    course_name VARCHAR(100) NOT NULL,
    duration_days INT,
    price DECIMAL(10,2) NOT NULL,
    description TEXT,
    is_active BOOLEAN DEFAULT TRUE
);

-- ============================================
-- MODIFICATIONS TO EXISTING TABLES
-- ============================================

-- Add to existing 'schedules' table
ALTER TABLE schedules 
ADD COLUMN vehicle_id INT,
ADD COLUMN receipt_verified BOOLEAN DEFAULT FALSE,
ADD COLUMN receipt_number VARCHAR(20),
ADD FOREIGN KEY (vehicle_id) REFERENCES vehicles(vehicle_id);

-- Add to existing 'instructors' table
ALTER TABLE instructors
ADD COLUMN license_types SET('Code 08', 'Code 10', 'Code 14'),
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
    SUM(TIMESTAMPDIFF(MINUTE, s.session_start_time, s.session_end_time)) as total_minutes,
    ROUND(SUM(TIMESTAMPDIFF(MINUTE, s.session_start_time, s.session_end_time)) / 60, 2) as total_hours,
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
    DATEDIFF(CURDATE(), e.enrollment_date) as days_since_enrollment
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
WHERE lli.learners_license_expiry <= DATE_ADD(CURDATE(), INTERVAL 30 DAY)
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
    CURDATE() as check_date,
    -- Vehicle logs status
    (SELECT COUNT(*) FROM daily_vehicle_logs 
     WHERE log_date = CURDATE() AND status = 'Open') as vehicles_not_closed,
    -- Cash reconciliation status
    (SELECT status FROM daily_cashup WHERE cashup_date = CURDATE()) as cashup_status,
    -- Today's scheduled lessons
    (SELECT COUNT(*) FROM schedules 
     WHERE session_date = CURDATE() AND status = 'Scheduled') as lessons_scheduled_today,
    -- Receipts without verification
    (SELECT COUNT(*) FROM schedules 
     WHERE session_date = CURDATE() AND receipt_verified = FALSE) as unverified_receipts,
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

add this changes to the database