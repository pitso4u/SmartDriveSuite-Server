const { Pool } = require('pg');

// Database connection
const pool = new Pool({
    user: 'postgres',
    host: 'localhost',
    database: 'smartdrive',
    password: 'password',
    port: 5432,
});

async function fixPackages() {
    try {
        console.log('🔍 Checking current packages...');
        
        // Check current packages
        const currentResult = await pool.query('SELECT * FROM packages ORDER BY package_id');
        console.log('\n📋 Current packages:');
        console.table(currentResult.rows);
        
        // Update packages with proper durations
        const packageUpdates = [
            { name: 'Starter Pack', duration: 5, tests: 10 },
            { name: 'Basic Pack', duration: 10, tests: 20 },
            { name: 'Essential Pack', duration: 20, tests: 40 },
            { name: 'Premium Pack', duration: 5, tests: 15 },
            { name: 'Standard Pack', duration: 10, tests: 25 },
            { name: 'Advanced Pack', duration: 20, tests: 50 }
        ];
        
        console.log('\n🔧 Updating packages with proper durations...');
        
        for (const pkg of packageUpdates) {
            const updateQuery = `
                UPDATE packages 
                SET duration = $1, tests_included = $2 
                WHERE name = $3
            `;
            
            const result = await pool.query(updateQuery, [pkg.duration, pkg.tests, pkg.name]);
            
            if (result.rowCount > 0) {
                console.log(`✅ Updated ${pkg.name}: ${pkg.duration} days, ${pkg.tests} tests`);
            } else {
                console.log(`⚠️  Package not found: ${pkg.name}`);
            }
        }
        
        // Check updated packages
        console.log('\n📋 Updated packages:');
        const updatedResult = await pool.query('SELECT * FROM packages ORDER BY package_id');
        console.table(updatedResult.rows);
        
        await pool.end();
        console.log('\n✅ Package updates completed successfully');
        
    } catch (error) {
        console.error('❌ Error:', error.message);
        await pool.end();
    }
}

fixPackages();
