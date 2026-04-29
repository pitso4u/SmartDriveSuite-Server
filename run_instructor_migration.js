const { Pool } = require('pg');
const fs = require('fs');
const path = require('path');

// Database connection
const pool = new Pool({
  connectionString: process.env.DATABASE_URL || 'postgresql://postgres:password@localhost:5432/smartdrivesuite'
});

async function runMigration() {
  try {
    console.log('Starting instructor vehicle specialization migration...');
    
    // Read the migration file
    const migrationPath = path.join(__dirname, 'migrations', 'add_instructor_vehicle_specializations.sql');
    const sql = fs.readFileSync(migrationPath, 'utf8');
    
    // Execute the migration
    await pool.query(sql);
    
    console.log('✅ Migration completed successfully!');
    console.log('Instructor vehicle specialization enhancement is now active.');
    
  } catch (error) {
    console.error('❌ Migration failed:', error.message);
    process.exit(1);
  } finally {
    await pool.end();
  }
}

runMigration();

