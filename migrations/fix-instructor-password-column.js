/**
 * Migration to ensure instructors table has password column (not password_hash)
 * For consistency with learners table
 */

const { query } = require('../db');
const logger = require('../logger');

async function up() {
    try {
        logger.info('Fixing instructor password column...');

        // Check if password_hash exists and rename to password
        await query(`
            DO $$ 
            BEGIN
                -- If password_hash exists but password doesn't, rename it
                IF EXISTS (
                    SELECT 1 FROM information_schema.columns 
                    WHERE table_name = 'instructors' AND column_name = 'password_hash'
                ) AND NOT EXISTS (
                    SELECT 1 FROM information_schema.columns 
                    WHERE table_name = 'instructors' AND column_name = 'password'
                ) THEN
                    ALTER TABLE instructors RENAME COLUMN password_hash TO password;
                    RAISE NOTICE 'Renamed password_hash to password';
                END IF;

                -- If neither exists, add password column
                IF NOT EXISTS (
                    SELECT 1 FROM information_schema.columns 
                    WHERE table_name = 'instructors' AND column_name = 'password'
                ) THEN
                    ALTER TABLE instructors ADD COLUMN password VARCHAR(255);
                    RAISE NOTICE 'Added password column';
                END IF;

                -- Ensure username column exists
                IF NOT EXISTS (
                    SELECT 1 FROM information_schema.columns 
                    WHERE table_name = 'instructors' AND column_name = 'username'
                ) THEN
                    ALTER TABLE instructors ADD COLUMN username VARCHAR(100) UNIQUE;
                    RAISE NOTICE 'Added username column';
                END IF;

                -- Ensure is_active column exists
                IF NOT EXISTS (
                    SELECT 1 FROM information_schema.columns 
                    WHERE table_name = 'instructors' AND column_name = 'is_active'
                ) THEN
                    ALTER TABLE instructors ADD COLUMN is_active BOOLEAN DEFAULT true;
                    RAISE NOTICE 'Added is_active column';
                END IF;
            END $$;
        `);

        logger.info('✓ Instructor password column fixed');
        logger.info('✅ Migration completed successfully!');
        return true;
    } catch (error) {
        logger.error('❌ Migration failed:', error);
        throw error;
    }
}

async function down() {
    try {
        logger.info('Rolling back instructor password column fix...');
        
        // Rename back to password_hash if needed
        await query(`
            DO $$ 
            BEGIN
                IF EXISTS (
                    SELECT 1 FROM information_schema.columns 
                    WHERE table_name = 'instructors' AND column_name = 'password'
                ) THEN
                    ALTER TABLE instructors RENAME COLUMN password TO password_hash;
                END IF;
            END $$;
        `);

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


