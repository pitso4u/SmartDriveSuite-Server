-- ============================================
-- CHECK EXISTING TABLES AND CREATE MISSING ONES
-- ============================================

-- First, let's see what tables exist
SELECT 'EXISTING TABLES:' as info;
SELECT table_name, table_type 
FROM information_schema.tables 
WHERE table_schema = 'public' 
ORDER BY table_name;

-- Check if we have the basic tables from your original schema
SELECT 'CHECKING FOR BASIC TABLES:' as info;

-- Create learners table if it doesn't exist
CREATE TABLE IF NOT EXISTS learners (
    learner_id SERIAL PRIMARY KEY,
    username VARCHAR(50) UNIQUE NOT NULL,
    password VARCHAR(255) NOT NULL,
    full_name VARCHAR(100) NOT NULL,
    address TEXT,
    contact_number VARCHAR(20),
    email VARCHAR(100),
    id_number VARCHAR(13),
    package_type VARCHAR(50),
    status VARCHAR(20) CHECK (status IN ('Active', 'Inactive', 'Expired')) DEFAULT 'Active',
    registration_date DATE NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Create instructors table if it doesn't exist
CREATE TABLE IF NOT EXISTS instructors (
    instructor_id SERIAL PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    instructor_name VARCHAR(100), -- Duplicate field, consider removing
    email VARCHAR(100),
    contact_number VARCHAR(20),
    specialization VARCHAR(100),
    experience_years INTEGER,
    hire_date DATE,
    status VARCHAR(20) CHECK (status IN ('Active', 'Inactive', 'On Leave')) DEFAULT 'Active',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Create schedules table if it doesn't exist
CREATE TABLE IF NOT EXISTS schedules (
    schedule_id SERIAL PRIMARY KEY,
    learner_id INTEGER NOT NULL,
    learner_name VARCHAR(100), -- Denormalized
    instructor_id INTEGER,
    instructor_name VARCHAR(100), -- Denormalized
    session_date DATE NOT NULL,
    session_start_time TIME NOT NULL,
    session_end_time TIME NOT NULL,
    lesson_type VARCHAR(20) CHECK (lesson_type IN ('Theory', 'Practical', 'Assessment')) NOT NULL,
    status VARCHAR(20) CHECK (status IN ('Scheduled', 'Completed', 'Cancelled', 'Rescheduled', 'No_Show')) DEFAULT 'Scheduled',
    schedule_type VARCHAR(30) CHECK (schedule_type IN ('learner_license', 'driving_appointment')) NOT NULL,
    max_capacity INTEGER DEFAULT 1,
    current_bookings INTEGER DEFAULT 0,
    notes TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (learner_id) REFERENCES learners(learner_id),
    FOREIGN KEY (instructor_id) REFERENCES instructors(instructor_id)
);

-- Create packages table if it doesn't exist
CREATE TABLE IF NOT EXISTS packages (
    id SERIAL PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    duration_days INTEGER NOT NULL,
    total_tests INTEGER NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Create learner_packages table if it doesn't exist
CREATE TABLE IF NOT EXISTS learner_packages (
    id SERIAL PRIMARY KEY,
    learner_id INTEGER NOT NULL,
    package_id INTEGER NOT NULL,
    assigned_date DATE DEFAULT CURRENT_DATE,
    FOREIGN KEY (learner_id) REFERENCES learners(learner_id),
    FOREIGN KEY (package_id) REFERENCES packages(id)
);

-- Create questions table if it doesn't exist
CREATE TABLE IF NOT EXISTS questions (
    question_id SERIAL PRIMARY KEY,
    id INTEGER, -- Duplicate? Consider removing
    category VARCHAR(20) CHECK (category IN ('controls', 'signs', 'rules')) NOT NULL,
    question_text TEXT NOT NULL,
    image_url VARCHAR(255),
    has_image BOOLEAN DEFAULT FALSE,
    option1 VARCHAR(255) NOT NULL,
    option2 VARCHAR(255) NOT NULL,
    option3 VARCHAR(255) NOT NULL,
    correct_option VARCHAR(1) CHECK (correct_option IN ('1', '2', '3')) NOT NULL
);

-- Create progress_tracking table if it doesn't exist
CREATE TABLE IF NOT EXISTS progress_tracking (
    id SERIAL PRIMARY KEY,
    learner_id INTEGER NOT NULL,
    learner_name VARCHAR(100),
    learner_username VARCHAR(50),
    FOREIGN KEY (learner_id) REFERENCES learners(learner_id)
);

-- Create basic control/signs/rules tables if they don't exist
CREATE TABLE IF NOT EXISTS controls (
    id SERIAL PRIMARY KEY,
    name VARCHAR(100),
    description TEXT
);

CREATE TABLE IF NOT EXISTS signs (
    id SERIAL PRIMARY KEY,
    name VARCHAR(100),
    description TEXT
);

CREATE TABLE IF NOT EXISTS rules (
    id SERIAL PRIMARY KEY,
    name VARCHAR(100),
    description TEXT
);

-- Now add the new columns to existing tables
ALTER TABLE schedules 
ADD COLUMN IF NOT EXISTS vehicle_id INTEGER,
ADD COLUMN IF NOT EXISTS receipt_verified BOOLEAN DEFAULT FALSE,
ADD COLUMN IF NOT EXISTS receipt_number VARCHAR(20);

-- Add foreign key constraint if it doesn't exist
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.table_constraints 
        WHERE constraint_name = 'fk_schedules_vehicle_id'
    ) THEN
        ALTER TABLE schedules 
        ADD CONSTRAINT fk_schedules_vehicle_id 
        FOREIGN KEY (vehicle_id) REFERENCES vehicles(vehicle_id);
    END IF;
END $$;

-- Add to existing 'instructors' table
ALTER TABLE instructors
ADD COLUMN IF NOT EXISTS license_types VARCHAR(50),
ADD COLUMN IF NOT EXISTS hourly_rate DECIMAL(10,2);

-- Add to existing 'learners' table
ALTER TABLE learners
ADD COLUMN IF NOT EXISTS learners_license_number VARCHAR(20),
ADD COLUMN IF NOT EXISTS learners_license_expiry DATE;

-- Show final table list
SELECT 'FINAL TABLE LIST:' as info;
SELECT table_name, table_type 
FROM information_schema.tables 
WHERE table_schema = 'public' 
ORDER BY table_name;

SELECT 'All basic tables created/verified successfully!' as status;
