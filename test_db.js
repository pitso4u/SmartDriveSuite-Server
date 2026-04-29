const { Pool } = require('pg');

// Database connection
const pool = new Pool({
    user: 'postgres',
    host: 'localhost',
    database: 'smartdrive',
    password: 'password',
    port: 5432,
});

async function testDatabase() {
    try {
        console.log('Testing database connection...');
        
        // Test connection
        const result = await pool.query('SELECT NOW()');
        console.log('✅ Database connected:', result.rows[0].now);
        
        // Check learners table structure
        console.log('\n📋 Checking learners table structure...');
        const structureResult = await pool.query(`
            SELECT column_name, data_type, is_nullable 
            FROM information_schema.columns 
            WHERE table_name = 'learners' 
            ORDER BY ordinal_position
        `);
        console.table(structureResult.rows);
        
        // Check sample learners
        console.log('\n👥 Sample learners:');
        const learnersResult = await pool.query(`
            SELECT learner_id, full_name, status, registration_date, package_type 
            FROM learners 
            LIMIT 5
        `);
        console.table(learnersResult.rows);
        
        // Check status counts
        console.log('\n📊 Status counts:');
        const statusResult = await pool.query(`
            SELECT status, COUNT(*) as count 
            FROM learners 
            GROUP BY status
        `);
        console.table(statusResult.rows);
        
        // Check learners with missing data
        console.log('\n⚠️  Learners with missing registration_date:');
        const missingRegResult = await pool.query(`
            SELECT COUNT(*) as count 
            FROM learners 
            WHERE registration_date IS NULL
        `);
        console.log('Missing registration_date:', missingRegResult.rows[0].count);
        
        console.log('\n⚠️  Learners with missing package_type:');
        const missingPkgResult = await pool.query(`
            SELECT COUNT(*) as count 
            FROM learners 
            WHERE package_type IS NULL OR package_type = ''
        `);
        console.log('Missing package_type:', missingPkgResult.rows[0].count);
        
        await pool.end();
        console.log('\n✅ Database test completed');
        
    } catch (error) {
        console.error('❌ Error:', error.message);
        await pool.end();
    }
}

testDatabase();
