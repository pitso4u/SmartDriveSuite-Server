const db = require('../db');
const logger = require('../logger');

async function createLessonDetailsTable() {
    try {
        console.log('Creating lesson_details table...');
        
        await db.query(`
            CREATE TABLE IF NOT EXISTS lesson_details (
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
        `);
        
        console.log('✓ lesson_details table created successfully');
        process.exit(0);
    } catch (error) {
        console.error('Error creating lesson_details table:', error);
        logger.error('Error creating lesson_details table:', error);
        process.exit(1);
    }
}

createLessonDetailsTable();
