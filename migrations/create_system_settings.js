const db = require('../db');
const logger = require('../logger');

async function createSystemSettingsTable() {
    try {
        console.log('Creating system_settings table...');
        
        await db.query(`
            CREATE TABLE IF NOT EXISTS system_settings (
                id INTEGER PRIMARY KEY DEFAULT 1,
                org_name VARCHAR(255),
                maintenance_mode BOOLEAN DEFAULT false,
                timezone VARCHAR(100),
                logo_url TEXT,
                favicon_url TEXT,
                max_upload_size VARCHAR(50),
                session_timeout VARCHAR(50),
                enable_notifications BOOLEAN DEFAULT true,
                enable_logging BOOLEAN DEFAULT true,
                backup_frequency VARCHAR(50),
                archive_frequency VARCHAR(50),
                archive_inactive_days INTEGER,
                manual_receipt_entry BOOLEAN DEFAULT false,
                updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
            )
        `);
        
        console.log('✓ system_settings table created successfully');
        
        // Insert default settings if table is empty
        const existing = await db.query('SELECT * FROM system_settings WHERE id = 1');
        
        if (existing.rows.length === 0) {
            await db.query(`
                INSERT INTO system_settings (
                    id, org_name, maintenance_mode, timezone, logo_url, favicon_url,
                    max_upload_size, session_timeout, enable_notifications, enable_logging,
                    backup_frequency, archive_frequency, archive_inactive_days, manual_receipt_entry
                ) VALUES (
                    1, 'SmartDrive Suite', false, 'Africa/Johannesburg', '', '',
                    '10', '30', true, true,
                    'daily', '3months', 10, false
                )
            `);
            console.log('✓ Default settings inserted successfully');
        }
        
        process.exit(0);
    } catch (error) {
        console.error('Error creating system_settings table:', error);
        logger.error('Error creating system_settings table:', error);
        process.exit(1);
    }
}

createSystemSettingsTable();

