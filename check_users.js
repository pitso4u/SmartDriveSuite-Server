const { Pool } = require('pg');

const pool = new Pool({
    user: 'postgres',
    host: 'localhost',
    database: 'smartdrive_db',
    password: '123456',
    port: 5432,
});

async function checkUsers() {
    try {
        const result = await pool.query('SELECT learner_id, username, password, full_name FROM learners ORDER BY learner_id');
        
        console.log('Users in database:');
        console.log('==================');
        
        result.rows.forEach((user, index) => {
            console.log(`${index + 1}. ID: ${user.learner_id}, Username: ${user.username}, Name: ${user.full_name}`);
            console.log(`   Password hash: ${user.password.substring(0, 20)}...`);
            console.log('');
        });
        
        console.log(`Total users: ${result.rows.length}`);
        
    } catch (error) {
        console.error('Error checking users:', error);
    } finally {
        await pool.end();
    }
}

checkUsers(); 