const db = require('../db');
const logger = require('../logger');

async function fixLessonDetailsForeignKeys() {
    try {
        console.log('Fixing lesson_details foreign key constraints...');
        
        // Drop the incorrect foreign key constraints
        await db.query(`
            ALTER TABLE lesson_details 
            DROP CONSTRAINT IF EXISTS lesson_details_schedule_id_fkey;
        `);
        
        await db.query(`
            ALTER TABLE lesson_details 
            DROP CONSTRAINT IF EXISTS lesson_details_enrollment_id_fkey;
        `);
        
        await db.query(`
            ALTER TABLE lesson_details 
            DROP CONSTRAINT IF EXISTS lesson_details_vehicle_id_fkey;
        `);
        
        console.log('✓ Dropped old foreign key constraints');
        
        // Add the correct foreign key constraints
        await db.query(`
            ALTER TABLE lesson_details 
            ADD CONSTRAINT lesson_details_schedule_id_fkey 
            FOREIGN KEY (schedule_id) REFERENCES schedule(schedule_id);
        `);
        
        await db.query(`
            ALTER TABLE lesson_details 
            ADD CONSTRAINT lesson_details_enrollment_id_fkey 
            FOREIGN KEY (enrollment_id) REFERENCES enrollments(enrollment_id);
        `);
        
        await db.query(`
            ALTER TABLE lesson_details 
            ADD CONSTRAINT lesson_details_vehicle_id_fkey 
            FOREIGN KEY (vehicle_id) REFERENCES vehicles(vehicle_id);
        `);
        
        console.log('✓ Added correct foreign key constraints');
        console.log('✓ Foreign key constraints fixed successfully');
        process.exit(0);
    } catch (error) {
        console.error('Error fixing foreign key constraints:', error);
        logger.error('Error fixing foreign key constraints:', error);
        process.exit(1);
    }
}

fixLessonDetailsForeignKeys();









