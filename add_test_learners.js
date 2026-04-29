const { Pool } = require('pg');

// Database connection
const pool = new Pool({
    user: 'postgres',
    host: 'localhost',
    database: 'smartdrive',
    password: 'password',
    port: 5432,
});

async function addTestLearners() {
    try {
        console.log('Adding test learners with expiry scenarios...');
        
        // Test learner 1: Expired (registered 20 days ago with 5-day package)
        const expiredDate = new Date();
        expiredDate.setDate(expiredDate.getDate() - 20); // 20 days ago
        
        const expiredLearner = {
            username: 'expired_learner',
            password: 'password123',
            full_name: 'John Expired',
            email: 'john.expired@example.com',
            address: '123 Expired Street',
            contact_number: '1234567890',
            id_number: '1234567890123',
            package_type: '5 days',
            status: 'Active',
            registration_date: expiredDate.toISOString()
        };
        
        // Test learner 2: Active (registered 5 days ago with 20-day package)
        const activeDate = new Date();
        activeDate.setDate(activeDate.getDate() - 5); // 5 days ago
        
        const activeLearner = {
            username: 'active_learner',
            password: 'password123',
            full_name: 'Jane Active',
            email: 'jane.active@example.com',
            address: '456 Active Street',
            contact_number: '0987654321',
            id_number: '9876543210987',
            package_type: '20 days',
            status: 'Active',
            registration_date: activeDate.toISOString()
        };
        
        // Test learner 3: About to expire (registered 10 days ago with 10-day package)
        const aboutToExpireDate = new Date();
        aboutToExpireDate.setDate(aboutToExpireDate.getDate() - 10); // 10 days ago
        
        const aboutToExpireLearner = {
            username: 'about_to_expire',
            password: 'password123',
            full_name: 'Bob AboutToExpire',
            email: 'bob.abouttoexpire@example.com',
            address: '789 AboutToExpire Street',
            contact_number: '1122334455',
            id_number: '1122334455667',
            package_type: '10 days',
            status: 'Active',
            registration_date: aboutToExpireDate.toISOString()
        };
        
        // Insert test learners
        const insertQuery = `
            INSERT INTO learners (username, password, full_name, email, address, contact_number, id_number, package_type, status, registration_date)
            VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
            ON CONFLICT (username) DO UPDATE SET
                password = EXCLUDED.password,
                full_name = EXCLUDED.full_name,
                email = EXCLUDED.email,
                address = EXCLUDED.address,
                contact_number = EXCLUDED.contact_number,
                id_number = EXCLUDED.id_number,
                package_type = EXCLUDED.package_type,
                status = EXCLUDED.status,
                registration_date = EXCLUDED.registration_date
        `;
        
        await pool.query(insertQuery, [
            expiredLearner.username, expiredLearner.password, expiredLearner.full_name,
            expiredLearner.email, expiredLearner.address, expiredLearner.contact_number,
            expiredLearner.id_number, expiredLearner.package_type, expiredLearner.status,
            expiredLearner.registration_date
        ]);
        console.log('✅ Added expired learner (should be expired)');
        
        await pool.query(insertQuery, [
            activeLearner.username, activeLearner.password, activeLearner.full_name,
            activeLearner.email, activeLearner.address, activeLearner.contact_number,
            activeLearner.id_number, activeLearner.package_type, activeLearner.status,
            activeLearner.registration_date
        ]);
        console.log('✅ Added active learner (should be active)');
        
        await pool.query(insertQuery, [
            aboutToExpireLearner.username, aboutToExpireLearner.password, aboutToExpireLearner.full_name,
            aboutToExpireLearner.email, aboutToExpireLearner.address, aboutToExpireLearner.contact_number,
            aboutToExpireLearner.id_number, aboutToExpireLearner.package_type, aboutToExpireLearner.status,
            aboutToExpireLearner.registration_date
        ]);
        console.log('✅ Added about-to-expire learner (should be active but close to expiry)');
        
        // Check the results
        console.log('\n📊 Current learner statuses:');
        const result = await pool.query(`
            SELECT full_name, status, registration_date, package_type,
                   (registration_date + INTERVAL '1 day' * (
                       CASE 
                           WHEN package_type LIKE '%5%' THEN 15
                           WHEN package_type LIKE '%10%' THEN 20
                           WHEN package_type LIKE '%20%' THEN 30
                           ELSE 15
                       END
                   )) as calculated_expiry
            FROM learners 
            WHERE username IN ('expired_learner', 'active_learner', 'about_to_expire')
            ORDER BY registration_date
        `);
        console.table(result.rows);
        
        await pool.end();
        console.log('\n✅ Test learners added successfully');
        
    } catch (error) {
        console.error('❌ Error:', error.message);
        await pool.end();
    }
}

addTestLearners();
