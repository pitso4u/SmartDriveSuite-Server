const db = require('../db');
const logger = require('../logger');

async function createDailyCashupTable() {
    try {
        console.log('Creating daily_cashup table...');
        
        await db.query(`
            CREATE TABLE IF NOT EXISTS daily_cashup (
                cashup_id SERIAL PRIMARY KEY,
                cashup_date DATE NOT NULL UNIQUE,
                opening_balance DECIMAL(10, 2) DEFAULT 0,
                total_cash_received DECIMAL(10, 2) DEFAULT 0,
                total_eft_received DECIMAL(10, 2) DEFAULT 0,
                total_card_received DECIMAL(10, 2) DEFAULT 0,
                total_expenses DECIMAL(10, 2) DEFAULT 0,
                closing_balance DECIMAL(10, 2) DEFAULT 0,
                variance DECIMAL(10, 2) DEFAULT 0,
                notes TEXT,
                reconciled BOOLEAN DEFAULT false,
                reconciled_by VARCHAR(100),
                reconciled_at TIMESTAMP,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
            );
        `);
        
        console.log('✓ daily_cashup table created successfully');
        
        // Create index on cashup_date for faster queries
        await db.query(`
            CREATE INDEX IF NOT EXISTS idx_daily_cashup_date ON daily_cashup(cashup_date);
        `);
        
        console.log('✓ Index created successfully');
        process.exit(0);
    } catch (error) {
        console.error('Error creating daily_cashup table:', error);
        logger.error('Error creating daily_cashup table:', error);
        process.exit(1);
    }
}

createDailyCashupTable();
