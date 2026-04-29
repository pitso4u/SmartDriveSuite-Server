const express = require('express');
const cors = require('cors');

const app = express();
const PORT = 5001; // Use different port to avoid conflicts

// Middleware
app.use(cors());
app.use(express.json());

// Import the package expiry utility
const packageExpiry = require('./utils/packageExpiry');

// Test data with different expiry scenarios
const testLearners = [
    {
        learner_id: 1,
        username: 'expired_learner',
        password: 'password123',
        full_name: 'John Expired',
        email: 'john.expired@example.com',
        address: '123 Expired Street',
        contact_number: '1234567890',
        id_number: '1234567890123',
        package_type: '5 days',
        status: 'Active',
        registration_date: new Date(Date.now() - 20 * 24 * 60 * 60 * 1000).toISOString() // 20 days ago
    },
    {
        learner_id: 2,
        username: 'active_learner',
        password: 'password123',
        full_name: 'Jane Active',
        email: 'jane.active@example.com',
        address: '456 Active Street',
        contact_number: '0987654321',
        id_number: '9876543210987',
        package_type: '20 days',
        status: 'Active',
        registration_date: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000).toISOString() // 5 days ago
    },
    {
        learner_id: 3,
        username: 'about_to_expire',
        password: 'password123',
        full_name: 'Bob AboutToExpire',
        email: 'bob.abouttoexpire@example.com',
        address: '789 AboutToExpire Street',
        contact_number: '1122334455',
        id_number: '1122334455667',
        package_type: '10 days',
        status: 'Active',
        registration_date: new Date(Date.now() - 15 * 24 * 60 * 60 * 1000).toISOString() // 15 days ago
    }
];

// Process learners to add expiry info
function processLearners(learners) {
    return learners.map(learner => {
        try {
            const expiryInfo = packageExpiry.getPackageExpiryInfo(learner);
            const updatedStatus = packageExpiry.getUpdatedLearnerStatus(learner);
            
            return {
                ...learner,
                expiry_info: expiryInfo,
                updated_status: updatedStatus
            };
        } catch (error) {
            console.error(`Error processing learner ${learner.learner_id}:`, error.message);
            return {
                ...learner,
                expiry_info: {
                    hasValidPackage: false,
                    expiryDate: null,
                    daysRemaining: 0,
                    isExpired: false,
                    status: 'Error Processing'
                },
                updated_status: learner.status
            };
        }
    });
}

// API Routes
app.get('/api/learners', (req, res) => {
    console.log('📡 GET /api/learners - Fetching learners...');
    
    try {
        const processedLearners = processLearners(testLearners);
        
        // Count expired learners
        const expiredCount = processedLearners.filter(l => l.updated_status === 'Expired').length;
        const activeCount = processedLearners.filter(l => l.updated_status === 'Active').length;
        
        console.log(`📊 Found ${processedLearners.length} learners:`);
        console.log(`   - Active: ${activeCount}`);
        console.log(`   - Expired: ${expiredCount}`);
        
        res.status(200).json({
            message: 'Learners fetched successfully',
            data: processedLearners,
            count: processedLearners.length,
            filters: {
                status: req.query.status || 'All',
                search: req.query.search || ''
            },
            expired_updated: 0
        });
    } catch (error) {
        console.error('❌ Error fetching learners:', error);
        res.status(500).json({ message: 'Internal server error' });
    }
});

app.post('/api/learners/check-expiry', (req, res) => {
    console.log('📡 POST /api/learners/check-expiry - Checking expiry...');
    
    try {
        const processedLearners = processLearners(testLearners);
        const expiredLearners = processedLearners.filter(l => l.updated_status === 'Expired');
        
        console.log(`📊 Expiry check complete:`);
        console.log(`   - Total learners: ${processedLearners.length}`);
        console.log(`   - Expired learners: ${expiredLearners.length}`);
        
        res.status(200).json({
            success: true,
            message: `Checked ${processedLearners.length} learners`,
            expired_count: expiredLearners.length,
            expired_learner_ids: expiredLearners.map(l => l.learner_id)
        });
    } catch (error) {
        console.error('❌ Error checking expiry:', error);
        res.status(500).json({
            success: false,
            message: 'Error checking expiry',
            error: error.message
        });
    }
});

// Start server
app.listen(PORT, () => {
    console.log(`🚀 Test server running on http://localhost:${PORT}`);
    console.log('📡 Available endpoints:');
    console.log('   - GET /api/learners');
    console.log('   - POST /api/learners/check-expiry');
    console.log('');
    console.log('🧪 Test data includes:');
    console.log('   - 1 expired learner (registered 20 days ago, 5-day package)');
    console.log('   - 1 active learner (registered 5 days ago, 20-day package)');
    console.log('   - 1 about-to-expire learner (registered 15 days ago, 10-day package)');
});
