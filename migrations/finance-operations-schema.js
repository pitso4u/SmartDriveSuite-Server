/**
 * Database Migration for Finance & Operations Features
 * Version: 1.0
 * Date: 2025-10-12
 * 
 * This migration creates all necessary tables for:
 * - Transactions (payments, refunds)
 * - Receipts (auto-numbered PDFs)
 * - Contracts
 * - Schedules (with QR codes)
 * - Lessons (linked to schedules)
 * - Vehicle logs (checkout/checkin with odometer)
 * - Expenses
 * - Payslips
 */

const { query } = require('../db');
const logger = require('../logger');

async function up() {
    try {
        logger.info('Starting finance & operations schema migration...');

        // 1. Update instructors table for payroll
        await query(`
            ALTER TABLE instructors 
            ADD COLUMN IF NOT EXISTS hourly_rate DECIMAL(10, 2) DEFAULT 0,
            ADD COLUMN IF NOT EXISTS bank_details JSONB DEFAULT '{}'::jsonb,
            ADD COLUMN IF NOT EXISTS created_by INTEGER,
            ADD COLUMN IF NOT EXISTS updated_by INTEGER;
        `);
        logger.info('✓ Instructors table updated with payroll fields');

        // 2. Update vehicles table for operations
        await query(`
            ALTER TABLE vehicles 
            ADD COLUMN IF NOT EXISTS make VARCHAR(100),
            ADD COLUMN IF NOT EXISTS model VARCHAR(100),
            ADD COLUMN IF NOT EXISTS vehicle_type VARCHAR(50),
            ADD COLUMN IF NOT EXISTS status VARCHAR(20) DEFAULT 'available' 
                CHECK (status IN ('available', 'in_use', 'maintenance'));
        `);
        logger.info('✓ Vehicles table updated');

        // 4. Create transactions table
        await query(`
            CREATE TABLE IF NOT EXISTS transactions (
                id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
                learner_id INTEGER REFERENCES learners(learner_id) ON DELETE CASCADE,
                type VARCHAR(20) NOT NULL CHECK (type IN ('payment', 'refund')),
                amount DECIMAL(10, 2) NOT NULL,
                method VARCHAR(20) NOT NULL CHECK (method IN ('cash', 'card', 'eft', 'other')),
                reference VARCHAR(100),
                status VARCHAR(20) DEFAULT 'completed' CHECK (status IN ('pending', 'completed', 'cancelled')),
                description TEXT,
                created_by INTEGER,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                updated_by INTEGER,
                updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
            );
            
            CREATE INDEX IF NOT EXISTS idx_transactions_learner ON transactions(learner_id);
            CREATE INDEX IF NOT EXISTS idx_transactions_type ON transactions(type);
            CREATE INDEX IF NOT EXISTS idx_transactions_created_at ON transactions(created_at);
        `);
        logger.info('✓ Transactions table created');

        // 5. Create receipts table
        await query(`
            CREATE TABLE IF NOT EXISTS receipts (
                id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
                transaction_id UUID REFERENCES transactions(id) ON DELETE CASCADE,
                receipt_number VARCHAR(50) UNIQUE NOT NULL,
                pdf_path VARCHAR(500),
                issued_by INTEGER,
                issued_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
            );
            
            CREATE INDEX IF NOT EXISTS idx_receipts_transaction ON receipts(transaction_id);
            CREATE INDEX IF NOT EXISTS idx_receipts_number ON receipts(receipt_number);
        `);
        logger.info('✓ Receipts table created');

        // 6. Create contracts table
        await query(`
            CREATE TABLE IF NOT EXISTS contracts (
                id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
                learner_id INTEGER REFERENCES learners(learner_id) ON DELETE CASCADE,
                contract_number VARCHAR(50) UNIQUE NOT NULL,
                pdf_path VARCHAR(500),
                signed_by VARCHAR(255),
                signed_at TIMESTAMP,
                status VARCHAR(20) DEFAULT 'pending' CHECK (status IN ('pending', 'signed', 'cancelled')),
                created_by INTEGER,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
            );
            
            CREATE INDEX IF NOT EXISTS idx_contracts_learner ON contracts(learner_id);
            CREATE INDEX IF NOT EXISTS idx_contracts_number ON contracts(contract_number);
        `);
        logger.info('✓ Contracts table created');

        // 7. Create schedules table
        await query(`
            CREATE TABLE IF NOT EXISTS schedules (
                id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
                learner_id INTEGER REFERENCES learners(learner_id) ON DELETE CASCADE,
                instructor_id INTEGER REFERENCES instructors(instructor_id) ON DELETE SET NULL,
                vehicle_id UUID REFERENCES vehicles(id) ON DELETE SET NULL,
                code_type VARCHAR(50),
                start_datetime TIMESTAMP NOT NULL,
                end_datetime TIMESTAMP NOT NULL,
                duration_minutes INTEGER NOT NULL,
                qr_code_data TEXT,
                qr_signature VARCHAR(255),
                printed BOOLEAN DEFAULT false,
                status VARCHAR(20) DEFAULT 'scheduled' 
                    CHECK (status IN ('scheduled', 'in_progress', 'completed', 'cancelled')),
                notes TEXT,
                created_by INTEGER,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                updated_by INTEGER,
                updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
            );
            
            CREATE INDEX IF NOT EXISTS idx_schedules_learner ON schedules(learner_id);
            CREATE INDEX IF NOT EXISTS idx_schedules_instructor ON schedules(instructor_id);
            CREATE INDEX IF NOT EXISTS idx_schedules_datetime ON schedules(start_datetime);
            CREATE INDEX IF NOT EXISTS idx_schedules_status ON schedules(status);
        `);
        logger.info('✓ Schedules table created');

        // 8. Update existing vehicle_logs table with new columns
        await query(`
            ALTER TABLE vehicle_logs 
            ADD COLUMN IF NOT EXISTS start_time TIMESTAMP,
            ADD COLUMN IF NOT EXISTS end_time TIMESTAMP,
            ADD COLUMN IF NOT EXISTS odometer_start DECIMAL(10, 2),
            ADD COLUMN IF NOT EXISTS odometer_end DECIMAL(10, 2),
            ADD COLUMN IF NOT EXISTS distance_km DECIMAL(10, 2),
            ADD COLUMN IF NOT EXISTS notes TEXT,
            ADD COLUMN IF NOT EXISTS updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP;
            
            CREATE INDEX IF NOT EXISTS idx_vehicle_logs_start_time ON vehicle_logs(start_time);
        `);
        logger.info('✓ Vehicle logs table updated');

        // 9. Create lessons table (new table for finance system)
        await query(`
            CREATE TABLE IF NOT EXISTS lessons (
                id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
                schedule_id UUID REFERENCES schedules(id) ON DELETE CASCADE,
                learner_id INTEGER REFERENCES learners(learner_id) ON DELETE CASCADE,
                instructor_id INTEGER REFERENCES instructors(instructor_id) ON DELETE SET NULL,
                vehicle_log_id UUID REFERENCES vehicle_logs(id) ON DELETE SET NULL,
                start_time TIMESTAMP,
                end_time TIMESTAMP,
                duration_minutes INTEGER,
                odometer_start DECIMAL(10, 2),
                odometer_end DECIMAL(10, 2),
                distance_km DECIMAL(10, 2),
                notes TEXT,
                status VARCHAR(20) DEFAULT 'pending' 
                    CHECK (status IN ('pending', 'in_progress', 'completed', 'cancelled', 'pending_validation')),
                synced BOOLEAN DEFAULT false,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
            );
            
            CREATE INDEX IF NOT EXISTS idx_lessons_schedule ON lessons(schedule_id);
            CREATE INDEX IF NOT EXISTS idx_lessons_learner ON lessons(learner_id);
            CREATE INDEX IF NOT EXISTS idx_lessons_instructor ON lessons(instructor_id);
            CREATE INDEX IF NOT EXISTS idx_lessons_status ON lessons(status);
            CREATE INDEX IF NOT EXISTS idx_lessons_synced ON lessons(synced);
        `);
        logger.info('✓ Lessons table created');

        // 10. Create expenses table (new table for finance system)
        await query(`
            CREATE TABLE IF NOT EXISTS expenses (
                id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
                date DATE NOT NULL,
                category VARCHAR(100) NOT NULL,
                vendor VARCHAR(255),
                amount DECIMAL(10, 2) NOT NULL,
                reference VARCHAR(100),
                receipt_path VARCHAR(500),
                description TEXT,
                periodicity VARCHAR(20) CHECK (periodicity IN ('one_time', 'daily', 'weekly', 'monthly')),
                approved_by INTEGER,
                approved_at TIMESTAMP,
                created_by INTEGER,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                updated_by INTEGER,
                updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
            );
            
            CREATE INDEX IF NOT EXISTS idx_expenses_date ON expenses(date);
            CREATE INDEX IF NOT EXISTS idx_expenses_category ON expenses(category);
            CREATE INDEX IF NOT EXISTS idx_expenses_created_at ON expenses(created_at);
        `);
        logger.info('✓ Expenses table created');

        // 11. Create payslips table
        await query(`
            CREATE TABLE IF NOT EXISTS payslips (
                id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
                instructor_id INTEGER REFERENCES instructors(instructor_id) ON DELETE CASCADE,
                period_start DATE NOT NULL,
                period_end DATE NOT NULL,
                gross_pay DECIMAL(10, 2) NOT NULL,
                deductions DECIMAL(10, 2) DEFAULT 0,
                net_pay DECIMAL(10, 2) NOT NULL,
                hours_worked DECIMAL(10, 2),
                lessons_completed INTEGER,
                pdf_path VARCHAR(500),
                notes TEXT,
                created_by INTEGER,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
            );
            
            CREATE INDEX IF NOT EXISTS idx_payslips_instructor ON payslips(instructor_id);
            CREATE INDEX IF NOT EXISTS idx_payslips_period ON payslips(period_start, period_end);
        `);
        logger.info('✓ Payslips table created');

        // 12. Create triggers for updated_at
        await query(`
            CREATE OR REPLACE FUNCTION update_updated_at_column()
            RETURNS TRIGGER AS $$
            BEGIN
                NEW.updated_at = CURRENT_TIMESTAMP;
                RETURN NEW;
            END;
            $$ language 'plpgsql';
        `);

        const tables = ['transactions', 'contracts', 'schedules', 'vehicle_logs', 'lessons', 'expenses'];
        for (const table of tables) {
            await query(`
                DROP TRIGGER IF EXISTS update_${table}_updated_at ON ${table};
                CREATE TRIGGER update_${table}_updated_at 
                BEFORE UPDATE ON ${table} 
                FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
            `);
        }
        logger.info('✓ Triggers created for automatic timestamp updates');

        // 13. Create sequence for receipt numbers
        await query(`
            CREATE SEQUENCE IF NOT EXISTS receipt_number_seq START 1;
        `);
        logger.info('✓ Receipt number sequence created');

        // 14. Create sequence for contract numbers
        await query(`
            CREATE SEQUENCE IF NOT EXISTS contract_number_seq START 1;
        `);
        logger.info('✓ Contract number sequence created');

        logger.info('✅ Finance & operations schema migration completed successfully!');
        return true;
    } catch (error) {
        logger.error('❌ Migration failed:', error);
        throw error;
    }
}

async function down() {
    try {
        logger.info('Rolling back finance & operations schema migration...');

        const tables = [
            'payslips',
            'expenses',
            'lessons',
            'vehicle_logs',
            'schedules',
            'contracts',
            'receipts',
            'transactions'
        ];

        for (const table of tables) {
            await query(`DROP TABLE IF EXISTS ${table} CASCADE;`);
        }

        await query('DROP SEQUENCE IF EXISTS receipt_number_seq;');
        await query('DROP SEQUENCE IF EXISTS contract_number_seq;');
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

