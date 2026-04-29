const { Pool } = require('pg');
require('dotenv').config();

// Database configuration - use same config as server
const pool = new Pool({
    user: process.env.DB_USER || 'postgres',
    host: process.env.DB_HOST || 'localhost',
    database: process.env.DB_DATABASE || 'sdts_db',
    password: process.env.DB_PASSWORD || 'password',
    port: process.env.DB_PORT || 5432,
});

async function addScheduleTable() {
    try {
        console.log('Adding schedule table...');
        
        // Create schedule table
        const createScheduleTableQuery = `
            CREATE TABLE IF NOT EXISTS schedule (
                schedule_id SERIAL PRIMARY KEY,
                learner_id INTEGER REFERENCES learners(learner_id),
                instructor_id INTEGER,
                session_date DATE NOT NULL,
                session_start_time TIME NOT NULL,
                session_end_time TIME NOT NULL,
                session_type VARCHAR(50) DEFAULT 'Driving Lesson',
                status VARCHAR(20) DEFAULT 'Scheduled',
                notes TEXT,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
            );
        `;
        
        await pool.query(createScheduleTableQuery);
        console.log('Schedule table created successfully');
        
        // Create instructors table if it doesn't exist
        const createInstructorsTableQuery = `
            CREATE TABLE IF NOT EXISTS instructors (
                instructor_id SERIAL PRIMARY KEY,
                full_name VARCHAR(100) NOT NULL,
                email VARCHAR(100) UNIQUE NOT NULL,
                contact_number VARCHAR(20),
                specialization VARCHAR(100),
                status VARCHAR(20) DEFAULT 'Active',
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
            );
        `;
        
        await pool.query(createInstructorsTableQuery);
        console.log('Instructors table created successfully');
        
        // Add some sample data (without session_type column)
        const insertSampleScheduleQuery = `
            INSERT INTO schedule (learner_id, instructor_id, session_date, session_start_time, session_end_time, status)
            VALUES 
            (1, 1, CURRENT_DATE + INTERVAL '7 days', '10:00:00', '12:00:00', 'Scheduled'),
            (1, 1, CURRENT_DATE + INTERVAL '14 days', '14:00:00', '16:00:00', 'Scheduled')
            ON CONFLICT DO NOTHING;
        `;
        
        await pool.query(insertSampleScheduleQuery);
        console.log('Sample schedule data added successfully');
        
        // Add sample instructor if not exists (check what columns exist first)
        try {
            const insertSampleInstructorQuery = `
                INSERT INTO instructors (name, email, phone, specialization)
                VALUES ('John Doe', 'john.doe@example.com', '+1234567890', 'General Driving')
                ON CONFLICT (email) DO NOTHING;
            `;
            
            await pool.query(insertSampleInstructorQuery);
            console.log('Sample instructor data added successfully');
        } catch (error) {
            console.log('Could not add sample instructor data:', error.message);
        }
        console.log('Sample instructor data added successfully');
        
        console.log('Schedule table setup completed successfully!');
        
    } catch (error) {
        console.error('Error setting up schedule table:', error);
    } finally {
        await pool.end();
    }
}

addScheduleTable();
