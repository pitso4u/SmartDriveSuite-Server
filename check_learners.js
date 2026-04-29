const express = require('express');
const cors = require('cors');

const app = express();
const PORT = 5005;

// Middleware
app.use(cors());
app.use(express.json());

// Import the database connection
const { query } = require('./db');

// Check learners endpoint
app.get('/api/check-learners', async (req, res) => {
    try {
        console.log('🔍 Checking all learners in database...');
        
        // Get all learners with their credentials
        const result = await query(`
            SELECT learner_id, username, password, full_name, status, package_type, registration_date
            FROM learners 
            ORDER BY learner_id
        `);
        
        console.log('Found learners:', result.rows.length);
        result.rows.forEach((learner, index) => {
            console.log(`${index + 1}. ID: ${learner.learner_id}, Username: "${learner.username}", Password: "${learner.password}", Name: "${learner.full_name}", Status: ${learner.status}`);
        });
        
        res.status(200).json({
            success: true,
            count: result.rows.length,
            learners: result.rows.map(learner => ({
                id: learner.learner_id,
                username: learner.username,
                password: learner.password,
                fullName: learner.full_name,
                status: learner.status,
                packageType: learner.package_type,
                registrationDate: learner.registration_date
            }))
        });
        
    } catch (error) {
        console.error('❌ Error checking learners:', error);
        res.status(500).json({
            success: false,
            message: 'Error checking learners',
            error: error.message
        });
    }
});

// Test login endpoint
app.post('/api/test-login', async (req, res) => {
    try {
        const { username, password } = req.body;
        
        console.log(`🔐 Testing login for username: "${username}", password: "${password}"`);
        
        const result = await query(
            'SELECT * FROM learners WHERE username = $1 AND password = $2',
            [username, password]
        );
        
        if (result.rows.length > 0) {
            const learner = result.rows[0];
            console.log(`✅ Login successful for ${learner.full_name}`);
            res.status(200).json({
                success: true,
                message: 'Login successful',
                learner: {
                    id: learner.learner_id,
                    username: learner.username,
                    fullName: learner.full_name,
                    status: learner.status,
                    packageType: learner.package_type
                }
            });
        } else {
            console.log(`❌ Login failed - user not found or incorrect credentials`);
            res.status(401).json({
                success: false,
                message: 'Invalid username or password'
            });
        }
        
    } catch (error) {
        console.error('❌ Error testing login:', error);
        res.status(500).json({
            success: false,
            message: 'Error testing login',
            error: error.message
        });
    }
});

// Start server
app.listen(PORT, () => {
    console.log(`🚀 Learner check server running on http://localhost:${PORT}`);
    console.log('📡 Available endpoints:');
    console.log('   - GET /api/check-learners (to see all learners)');
    console.log('   - POST /api/test-login (to test login credentials)');
});
