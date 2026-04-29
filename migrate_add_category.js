/**
 * Migration script to add category column to rules, signs, and controls tables
 * Run this script: node migrate_add_category.js
 */

const { query } = require('./db');
const fs = require('fs');
const path = require('path');

async function addCategoryColumn() {
    console.log('\n============================================================');
    console.log('Adding category column to rules, signs, and controls tables');
    console.log('============================================================\n');

    const tables = [
        { name: 'rules', defaultCategory: 'rules' },
        { name: 'signs', defaultCategory: 'signs' },
        { name: 'controls', defaultCategory: 'controls' }
    ];

    for (const table of tables) {
        try {
            // Check if column exists (table name must be in WHERE clause, not parameterized)
            const checkResult = await query(`
                SELECT column_name 
                FROM information_schema.columns 
                WHERE table_name = '${table.name}' AND column_name = 'category'
            `);

            if (checkResult.rows.length > 0) {
                console.log(`✓ Category column already exists in ${table.name} table`);
            } else {
                // Add category column (use string interpolation for both table name and default value)
                await query(`
                    ALTER TABLE ${table.name} 
                    ADD COLUMN category VARCHAR(50) DEFAULT '${table.defaultCategory}'
                `);

                // Update existing rows (if any)
                await query(`
                    UPDATE ${table.name} 
                    SET category = '${table.defaultCategory}' 
                    WHERE category IS NULL
                `);

                // Make it NOT NULL
                await query(`
                    ALTER TABLE ${table.name} 
                    ALTER COLUMN category SET NOT NULL
                `);

                console.log(`✓ Added category column to ${table.name} table`);
            }
        } catch (error) {
            console.error(`✗ Error adding category column to ${table.name}:`, error.message);
        }
    }

    // Verify the columns
    console.log('\nVerifying columns...');
    try {
        const verifyResult = await query(`
            SELECT 
                table_name,
                column_name,
                data_type,
                column_default,
                is_nullable
            FROM information_schema.columns
            WHERE table_name IN ('rules', 'signs', 'controls')
                AND column_name = 'category'
            ORDER BY table_name
        `);

        if (verifyResult.rows.length > 0) {
            console.log('\nCategory columns:');
            verifyResult.rows.forEach(row => {
                console.log(`  - ${row.table_name}: ${row.column_name} (${row.data_type}, default: ${row.column_default})`);
            });
        } else {
            console.log('  No category columns found');
        }
    } catch (error) {
        console.error('Error verifying columns:', error.message);
    }

    console.log('\n============================================================');
    console.log('Migration complete!');
    console.log('============================================================\n');
}

// Run migration
if (require.main === module) {
    addCategoryColumn()
        .then(() => {
            console.log('Done!');
            process.exit(0);
        })
        .catch((err) => {
            console.error('Migration failed:', err);
            process.exit(1);
        });
}

module.exports = { addCategoryColumn };

