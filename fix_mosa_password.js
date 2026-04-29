const { Pool } = require('pg');
const bcrypt = require('bcrypt');

const pool = new Pool({
    user: 'postgres',
    host: 'localhost',
    database: 'smartdrive_db',
    password: 'postgres',
    port: 5432,
});

async function fixMosaPassword() {
    try {
        // Hash the password 'mosa'
        const hashedPassword = await bcrypt.hash('mosa', 10);
        
        // Update the mosa user's password
        const result = await pool.query(
            'UPDATE learners SET password = $1 WHERE username = $2 RETURNING learner_id, username',
            [hashedPassword, 'mosa']
        );
        
        if (result.rows.length > 0) {
            console.log('✅ Successfully updated mosa user password');
            console.log(`Updated user: ${result.rows[0].username} (ID: ${result.rows[0].learner_id})`);
        } else {
            console.log('❌ No user found with username "mosa"');
        }
        
    } catch (error) {
        console.error('Error fixing mosa password:', error);
    } finally {
        await pool.end();
    }
}

fixMosaPassword(); 