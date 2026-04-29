/**
 * Migration script to create active_sessions table
 * Run this with: node migrations/run_active_sessions_migration.js
 */

const fs = require('fs');
const path = require('path');
const db = require('../db');

async function runMigration() {
    try {
        console.log('Starting active_sessions table migration...');
        
        // Read the SQL file
        const sqlPath = path.join(__dirname, 'create_active_sessions.sql');
        const sql = fs.readFileSync(sqlPath, 'utf8');
        
        // Execute the SQL
        await db.query(sql);
        
        console.log('✅ Migration completed successfully!');
        console.log('active_sessions table created with all indexes and constraints.');
        
        process.exit(0);
    } catch (error) {
        console.error('❌ Migration failed:', error);
        process.exit(1);
    }
}

runMigration();

