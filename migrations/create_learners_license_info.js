const db = require('../db');
const logger = require('../logger');

async function createLearnersLicenseInfoTable() {
    try {
        console.log('Creating learners_license_info table...');
        
        // First, create the update_updated_at_column function if it doesn't exist
        await db.query(`
            CREATE OR REPLACE FUNCTION update_updated_at_column()
            RETURNS TRIGGER AS $$
            BEGIN
                NEW.updated_at = CURRENT_TIMESTAMP;
                RETURN NEW;
            END;
            $$ language 'plpgsql';
        `);
        
        console.log('✓ update_updated_at_column function created');
        
        // Create the table (without generated columns for compatibility)
        await db.query(`
            CREATE TABLE IF NOT EXISTS learners_license_info (
                ll_info_id SERIAL PRIMARY KEY,
                learner_id INTEGER UNIQUE NOT NULL,
                learners_license_number VARCHAR(20),
                learners_license_expiry DATE,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                FOREIGN KEY (learner_id) REFERENCES learners(learner_id)
            );
        `);
        
        console.log('✓ learners_license_info table created');
        
        // Create the trigger
        await db.query(`
            DROP TRIGGER IF EXISTS update_learners_license_info_updated_at ON learners_license_info;
            CREATE TRIGGER update_learners_license_info_updated_at 
            BEFORE UPDATE ON learners_license_info
            FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
        `);
        
        console.log('✓ Trigger created successfully');
        console.log('✓ All migrations completed successfully');
        process.exit(0);
    } catch (error) {
        console.error('Error creating learners_license_info table:', error);
        logger.error('Error creating learners_license_info table:', error);
        process.exit(1);
    }
}

createLearnersLicenseInfoTable();
