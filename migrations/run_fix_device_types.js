const { Pool } = require('pg');
const fs = require('fs');
const path = require('path');

// Database configuration
const pool = new Pool({
    user: process.env.DB_USER || 'postgres',
    host: process.env.DB_HOST || 'localhost',
    database: process.env.DB_NAME || 'bakubung_db',
    password: process.env.DB_PASSWORD || 'postgres',
    port: process.env.DB_PORT || 5432,
});

async function runMigration() {
    const client = await pool.connect();
    try {
        console.log('Starting device type fix migration...');
        
        // Read the SQL file
        const sqlPath = path.join(__dirname, 'fix_device_types.sql');
        const sql = fs.readFileSync(sqlPath, 'utf8');
        
        // Execute the migration
        await client.query('BEGIN');
        const result = await client.query(sql);
        await client.query('COMMIT');
        
        console.log(`Migration completed successfully. Updated ${result.rowCount || 0} rows.`);
        
        // Verify the fix
        const verifyResult = await client.query(`
            SELECT 
                device_id,
                device_type,
                COUNT(*) as count
            FROM active_sessions
            GROUP BY device_id, device_type
            ORDER BY device_id
        `);
        
        console.log('\nCurrent device types:');
        verifyResult.rows.forEach(row => {
            console.log(`  ${row.device_id}: ${row.device_type} (${row.count} session(s))`);
        });
        
    } catch (error) {
        await client.query('ROLLBACK');
        console.error('Migration failed:', error);
        throw error;
    } finally {
        client.release();
        await pool.end();
    }
}

runMigration()
    .then(() => {
        console.log('Migration script completed.');
        process.exit(0);
    })
    .catch((error) => {
        console.error('Migration script failed:', error);
        process.exit(1);
    });

