const db = require('./db');

async function runMigration() {
    try {
        console.log('Starting registration date migration...');
        
        // Check if registration_date column already exists
        const checkColumnQuery = `
            SELECT column_name 
            FROM information_schema.columns 
            WHERE table_name = 'learners' 
            AND column_name = 'registration_date'
        `;
        
        const checkResult = await db.query(checkColumnQuery);
        
        if (checkResult.rows.length > 0) {
            console.log('registration_date column already exists. Skipping migration.');
            return;
        }
        
        // Add registration_date column
        console.log('Adding registration_date column...');
        await db.query(`
            ALTER TABLE learners 
            ADD COLUMN registration_date TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        `);
        
        // Update existing learners to have their registration_date set to current timestamp
        console.log('Updating existing learners with registration dates...');
        await db.query(`
            UPDATE learners 
            SET registration_date = CURRENT_TIMESTAMP 
            WHERE registration_date IS NULL
        `);
        
        // Add an index for better performance
        console.log('Creating index on registration_date...');
        await db.query(`
            CREATE INDEX idx_learners_registration_date ON learners(registration_date)
        `);
        
        console.log('Migration completed successfully!');
        
    } catch (error) {
        console.error('Migration failed:', error.message);
        throw error;
    }
}

// Run the migration
runMigration()
    .then(() => {
        console.log('Migration script completed successfully');
        process.exit(0);
    })
    .catch((error) => {
        console.error('Migration script failed:', error);
        process.exit(1);
    });
