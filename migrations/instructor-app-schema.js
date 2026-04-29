/**
 * Database Migration for Instructor Tablet App
 * Version: 1.0
 * Author: Pitso / Team
 * Date: 2025-10-08
 * 
 * This migration creates all necessary tables for the instructor tablet app:
 * - vehicles
 * - sessions
 * - vehicle_logs
 * - notifications
 * - audit_logs
 * - devices
 * - Updates learners table to add QR code field
 * - Updates instructors table for mobile app authentication
 */

const { query } = require('../db');
const logger = require('../logger');

async function up() {
    try {
        logger.info('Starting instructor app schema migration...');

        // 1. Create vehicles table
        await query(`
            CREATE TABLE IF NOT EXISTS vehicles (
                id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
                code VARCHAR(50) NOT NULL,
                plate_number VARCHAR(20) NOT NULL UNIQUE,
                current_odometer DECIMAL(10, 2) NOT NULL DEFAULT 0,
                notes TEXT,
                is_active BOOLEAN DEFAULT true,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
            );
        `);
        logger.info('✓ Vehicles table created');

        // 2. Create sessions table
        await query(`
            CREATE TABLE IF NOT EXISTS sessions (
                id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
                learner_id INTEGER REFERENCES learners(learner_id) ON DELETE CASCADE,
                instructor_id INTEGER REFERENCES instructors(instructor_id) ON DELETE CASCADE,
                vehicle_id UUID REFERENCES vehicles(id) ON DELETE SET NULL,
                start_time TIMESTAMP NOT NULL,
                end_time TIMESTAMP,
                start_km DECIMAL(10, 2) NOT NULL,
                end_km DECIMAL(10, 2),
                total_km DECIMAL(10, 2),
                total_time INTERVAL,
                activity_log JSONB DEFAULT '[]'::jsonb,
                status VARCHAR(20) DEFAULT 'started' CHECK (status IN ('started', 'paused', 'completed', 'cancelled')),
                notes TEXT,
                device_id VARCHAR(255),
                client_id UUID,
                synced_at TIMESTAMP,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
            );
        `);
        logger.info('✓ Sessions table created');

        // 3. Create vehicle_logs table for odometer tracking
        await query(`
            CREATE TABLE IF NOT EXISTS vehicle_logs (
                id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
                vehicle_id UUID REFERENCES vehicles(id) ON DELETE CASCADE,
                instructor_id INTEGER REFERENCES instructors(instructor_id) ON DELETE SET NULL,
                session_id UUID REFERENCES sessions(id) ON DELETE SET NULL,
                timestamp TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
                odometer_reading DECIMAL(10, 2) NOT NULL,
                note TEXT,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
            );
        `);
        logger.info('✓ Vehicle logs table created');

        // 4. Create notifications table
        await query(`
            CREATE TABLE IF NOT EXISTS notifications (
                id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
                recipient_type VARCHAR(20) NOT NULL CHECK (recipient_type IN ('learner', 'instructor', 'admin')),
                recipient_id INTEGER NOT NULL,
                type VARCHAR(50) NOT NULL,
                title VARCHAR(255) NOT NULL,
                message TEXT NOT NULL,
                payload JSONB DEFAULT '{}'::jsonb,
                scheduled_at TIMESTAMP,
                sent_at TIMESTAMP,
                read_at TIMESTAMP,
                status VARCHAR(20) DEFAULT 'pending' CHECK (status IN ('pending', 'sent', 'failed', 'read')),
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
            );
        `);
        logger.info('✓ Notifications table created');

        // 5. Create audit_logs table
        await query(`
            CREATE TABLE IF NOT EXISTS audit_logs (
                id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
                user_id INTEGER,
                user_type VARCHAR(20) CHECK (user_type IN ('learner', 'instructor', 'admin')),
                action VARCHAR(100) NOT NULL,
                object_type VARCHAR(50),
                object_id VARCHAR(255),
                meta JSONB DEFAULT '{}'::jsonb,
                ip_address VARCHAR(45),
                user_agent TEXT,
                timestamp TIMESTAMP DEFAULT CURRENT_TIMESTAMP
            );
        `);
        logger.info('✓ Audit logs table created');

        // 6. Create devices table for push notifications
        await query(`
            CREATE TABLE IF NOT EXISTS devices (
                id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
                user_id INTEGER NOT NULL,
                user_type VARCHAR(20) NOT NULL CHECK (user_type IN ('learner', 'instructor', 'admin')),
                device_token VARCHAR(500) NOT NULL,
                device_type VARCHAR(20) CHECK (device_type IN ('ios', 'android', 'web')),
                device_name VARCHAR(255),
                app_version VARCHAR(50),
                os_version VARCHAR(50),
                is_active BOOLEAN DEFAULT true,
                last_active_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                UNIQUE(user_id, user_type, device_token)
            );
        `);
        logger.info('✓ Devices table created');

        // 7. Add QR code field to learners table
        await query(`
            ALTER TABLE learners 
            ADD COLUMN IF NOT EXISTS qr_code VARCHAR(500) UNIQUE,
            ADD COLUMN IF NOT EXISTS total_hours DECIMAL(10, 2) DEFAULT 0,
            ADD COLUMN IF NOT EXISTS total_km DECIMAL(10, 2) DEFAULT 0,
            ADD COLUMN IF NOT EXISTS is_active BOOLEAN DEFAULT true;
        `);
        logger.info('✓ Learners table updated with QR code and tracking fields');

        // 8. Update instructors table for mobile app authentication
        await query(`
            ALTER TABLE instructors 
            ADD COLUMN IF NOT EXISTS username VARCHAR(100) UNIQUE,
            ADD COLUMN IF NOT EXISTS password_hash VARCHAR(255),
            ADD COLUMN IF NOT EXISTS role VARCHAR(20) DEFAULT 'instructor',
            ADD COLUMN IF NOT EXISTS is_active BOOLEAN DEFAULT true,
            ADD COLUMN IF NOT EXISTS created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            ADD COLUMN IF NOT EXISTS updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP;
        `);
        logger.info('✓ Instructors table updated with authentication fields');

        // 9. Create indexes for better performance
        await query(`
            CREATE INDEX IF NOT EXISTS idx_sessions_learner ON sessions(learner_id);
            CREATE INDEX IF NOT EXISTS idx_sessions_instructor ON sessions(instructor_id);
            CREATE INDEX IF NOT EXISTS idx_sessions_vehicle ON sessions(vehicle_id);
            CREATE INDEX IF NOT EXISTS idx_sessions_status ON sessions(status);
            CREATE INDEX IF NOT EXISTS idx_sessions_created_at ON sessions(created_at);
            CREATE INDEX IF NOT EXISTS idx_vehicle_logs_vehicle ON vehicle_logs(vehicle_id);
            CREATE INDEX IF NOT EXISTS idx_vehicle_logs_instructor ON vehicle_logs(instructor_id);
            CREATE INDEX IF NOT EXISTS idx_notifications_recipient ON notifications(recipient_type, recipient_id);
            CREATE INDEX IF NOT EXISTS idx_notifications_status ON notifications(status);
            CREATE INDEX IF NOT EXISTS idx_audit_logs_user ON audit_logs(user_id, user_type);
            CREATE INDEX IF NOT EXISTS idx_audit_logs_timestamp ON audit_logs(timestamp);
            CREATE INDEX IF NOT EXISTS idx_devices_user ON devices(user_id, user_type);
            CREATE INDEX IF NOT EXISTS idx_learners_qr_code ON learners(qr_code);
        `);
        logger.info('✓ Indexes created for performance optimization');

        // 10. Create trigger to update updated_at timestamp
        await query(`
            CREATE OR REPLACE FUNCTION update_updated_at_column()
            RETURNS TRIGGER AS $$
            BEGIN
                NEW.updated_at = CURRENT_TIMESTAMP;
                RETURN NEW;
            END;
            $$ language 'plpgsql';
        `);

        await query(`
            DROP TRIGGER IF EXISTS update_vehicles_updated_at ON vehicles;
            CREATE TRIGGER update_vehicles_updated_at BEFORE UPDATE ON vehicles 
            FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
        `);

        await query(`
            DROP TRIGGER IF EXISTS update_sessions_updated_at ON sessions;
            CREATE TRIGGER update_sessions_updated_at BEFORE UPDATE ON sessions 
            FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
        `);

        await query(`
            DROP TRIGGER IF EXISTS update_devices_updated_at ON devices;
            CREATE TRIGGER update_devices_updated_at BEFORE UPDATE ON devices 
            FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
        `);

        await query(`
            DROP TRIGGER IF EXISTS update_instructors_updated_at ON instructors;
            CREATE TRIGGER update_instructors_updated_at BEFORE UPDATE ON instructors 
            FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
        `);

        logger.info('✓ Triggers created for automatic timestamp updates');

        logger.info('✅ Instructor app schema migration completed successfully!');
        return true;
    } catch (error) {
        logger.error('❌ Migration failed:', error);
        throw error;
    }
}

async function down() {
    try {
        logger.info('Rolling back instructor app schema migration...');

        await query('DROP TABLE IF EXISTS vehicle_logs CASCADE;');
        await query('DROP TABLE IF EXISTS sessions CASCADE;');
        await query('DROP TABLE IF EXISTS vehicles CASCADE;');
        await query('DROP TABLE IF EXISTS notifications CASCADE;');
        await query('DROP TABLE IF EXISTS audit_logs CASCADE;');
        await query('DROP TABLE IF EXISTS devices CASCADE;');
        
        await query(`
            ALTER TABLE learners 
            DROP COLUMN IF EXISTS qr_code,
            DROP COLUMN IF EXISTS total_hours,
            DROP COLUMN IF EXISTS total_km,
            DROP COLUMN IF EXISTS is_active;
        `);

        await query(`
            ALTER TABLE instructors 
            DROP COLUMN IF EXISTS username,
            DROP COLUMN IF EXISTS password_hash,
            DROP COLUMN IF EXISTS role,
            DROP COLUMN IF EXISTS is_active,
            DROP COLUMN IF EXISTS created_at,
            DROP COLUMN IF EXISTS updated_at;
        `);

        await query('DROP FUNCTION IF EXISTS update_updated_at_column() CASCADE;');

        logger.info('✅ Rollback completed successfully!');
        return true;
    } catch (error) {
        logger.error('❌ Rollback failed:', error);
        throw error;
    }
}

// If run directly, execute the migration
if (require.main === module) {
    const action = process.argv[2] || 'up';
    
    if (action === 'up') {
        up()
            .then(() => {
                console.log('Migration completed successfully');
                process.exit(0);
            })
            .catch((error) => {
                console.error('Migration failed:', error);
                process.exit(1);
            });
    } else if (action === 'down') {
        down()
            .then(() => {
                console.log('Rollback completed successfully');
                process.exit(0);
            })
            .catch((error) => {
                console.error('Rollback failed:', error);
                process.exit(1);
            });
    } else {
        console.error('Invalid action. Use "up" or "down"');
        process.exit(1);
    }
}

module.exports = { up, down };

