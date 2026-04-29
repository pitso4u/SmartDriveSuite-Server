/**
 * Test database connection
 */

const path = require('path');

// Load environment variables from Server directory
require('dotenv').config({ path: path.join(__dirname, '..', '.env') });

const { testDbConnection } = require('../db');

async function main() {
    console.log('Testing database connection...');
    console.log('Environment variables:');
    console.log('  DB_HOST:', process.env.DB_HOST || 'not set');
    console.log('  DB_PORT:', process.env.DB_PORT || 'not set (will use 5433)');
    console.log('  DB_USER:', process.env.DB_USER || 'not set');
    console.log('  DB_DATABASE:', process.env.DB_DATABASE || 'not set');
    console.log('  DB_PASSWORD:', process.env.DB_PASSWORD ? '***set***' : 'not set');
    console.log('');
    
    const connected = await testDbConnection();
    
    if (connected) {
        console.log('✓ Database connection successful!');
        process.exit(0);
    } else {
        console.log('✗ Database connection failed!');
        console.log('\nPlease check:');
        console.log('  1. PostgreSQL is running on port 5433');
        console.log('  2. Your .env file has correct database credentials');
        console.log('  3. DB_PASSWORD is set (even if empty, it should be set as empty string "")');
        process.exit(1);
    }
}

main();

