const { Pool } = require('pg');
const bcrypt = require('bcrypt');

// Database configuration - you may need to adjust these values
const pool = new Pool({
    user: 'postgres',
    host: 'localhost',
    database: 'sdts_db',
    password: 'password', // Change this to your actual password
    port: 5432,
});

async function setupDatabase() {
    try {
        console.log('Setting up database...');
        
        // Create learners table
        const createTableQuery = `
            CREATE TABLE IF NOT EXISTS learners (
                learner_id SERIAL PRIMARY KEY,
                username VARCHAR(50) UNIQUE NOT NULL,
                password VARCHAR(255) NOT NULL,
                full_name VARCHAR(100) NOT NULL,
                date_of_birth DATE NOT NULL,
                email VARCHAR(100) UNIQUE NOT NULL,
                address TEXT,
                contact_number VARCHAR(20),
                active_package_id INTEGER,
                id_number VARCHAR(20),
                gender VARCHAR(10),
                emergency_contact VARCHAR(100),
                preferred_language VARCHAR(50),
                previous_experience BOOLEAN DEFAULT FALSE,
                package_type VARCHAR(50),
                notes TEXT,
                status VARCHAR(20) DEFAULT 'Active',
                profile_photo VARCHAR(255),
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
            );
        `;
        
        await pool.query(createTableQuery);
        console.log('Learners table created successfully');
        
        // Create packages table
        const createPackagesTableQuery = `
            CREATE TABLE IF NOT EXISTS packages (
                package_id SERIAL PRIMARY KEY,
                package_name VARCHAR(100) NOT NULL,
                description TEXT,
                price DECIMAL(10,2),
                duration_days INTEGER,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
            );
        `;
        
        await pool.query(createPackagesTableQuery);
        console.log('Packages table created successfully');
        
        // Create learner_packages junction table
        const createLearnerPackagesTableQuery = `
            CREATE TABLE IF NOT EXISTS learner_packages (
                learner_id INTEGER REFERENCES learners(learner_id),
                package_id INTEGER REFERENCES packages(package_id),
                assigned_date TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                PRIMARY KEY (learner_id, package_id)
            );
        `;
        
        await pool.query(createLearnerPackagesTableQuery);
        console.log('Learner packages table created successfully');
        
        // Create instructors table
        const createInstructorsTableQuery = `
            CREATE TABLE IF NOT EXISTS instructors (
                instructor_id SERIAL PRIMARY KEY,
                instructor_name VARCHAR(100) NOT NULL,
                email VARCHAR(100) UNIQUE NOT NULL,
                contact_number VARCHAR(20),
                hire_date DATE,
                specialization VARCHAR(100),
                experience_years INTEGER,
                status VARCHAR(20) DEFAULT 'Active',
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
            );
        `;
        
        await pool.query(createInstructorsTableQuery);
        console.log('Instructors table created successfully');
        
        // Create progress_tracking table
        const createProgressTrackingTableQuery = `
            CREATE TABLE IF NOT EXISTS progress_tracking (
                progress_id SERIAL PRIMARY KEY,
                learner_id INTEGER REFERENCES learners(learner_id),
                module_name VARCHAR(100),
                quiz_score INTEGER,
                completion_status BOOLEAN DEFAULT FALSE,
                session_date TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                timestamp TIMESTAMP DEFAULT CURRENT_TIMESTAMP
            );
        `;
        
        await pool.query(createProgressTrackingTableQuery);
        console.log('Progress tracking table created successfully');
        
        // Check if test user already exists
        const checkUserQuery = 'SELECT * FROM learners WHERE username = $1';
        const existingUser = await pool.query(checkUserQuery, ['testuser']);
        
        if (existingUser.rows.length === 0) {
            // Create a test user
            const hashedPassword = await bcrypt.hash('testpass', 10);
            const insertUserQuery = `
                INSERT INTO learners (username, password, full_name, date_of_birth, email)
                VALUES ($1, $2, $3, $4, $5)
            `;
            
            await pool.query(insertUserQuery, [
                'testuser',
                hashedPassword,
                'Test User',
                '1990-01-01',
                'test@example.com'
            ]);
            
            console.log('Test user created successfully');
            console.log('Username: testuser');
            console.log('Password: testpass');
        } else {
            console.log('Test user already exists');
        }
        
        // Check if test package exists
        const checkPackageQuery = 'SELECT * FROM packages WHERE package_name = $1';
        const existingPackage = await pool.query(checkPackageQuery, ['Basic Package']);
        
        if (existingPackage.rows.length === 0) {
            // Create a test package
            const insertPackageQuery = `
                INSERT INTO packages (package_name, description, price, duration_days)
                VALUES ($1, $2, $3, $4)
            `;
            
            await pool.query(insertPackageQuery, [
                'Basic Package',
                'Basic driving lessons package',
                500.00,
                30
            ]);
            
            console.log('Test package created successfully');
        } else {
            console.log('Test package already exists');
        }
        
        console.log('Database setup completed successfully!');
        
    } catch (error) {
        console.error('Error setting up database:', error);
    } finally {
        await pool.end();
    }
}

setupDatabase(); 