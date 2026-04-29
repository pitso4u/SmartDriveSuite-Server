const axios = require('axios');

const BASE_URL = 'http://localhost:3003';

async function testLearnerConnection() {
    console.log('🔗 Testing LeanerSDTS Server Connection...\n');

    try {
        // Test 1: Check server health
        console.log('1️⃣ Testing server health...');
        const healthResponse = await axios.get(`${BASE_URL}/api/progress-tracking`);
        console.log('✅ Server is accessible');
        console.log(`📊 Current progress records: ${healthResponse.data.data.length}\n`);

        // Test 2: Test authentication endpoint (what LeanerSDTS would use for login)
        console.log('2️⃣ Testing authentication endpoint...');
        try {
            const authResponse = await axios.post(`${BASE_URL}/api/auth/authenticate`, {
                username: 'test',
                password: 'test'
            });
            console.log('✅ Auth endpoint accessible');
        } catch (authError) {
            if (authError.response && authError.response.status === 401) {
                console.log('✅ Auth endpoint working (returned 401 for invalid credentials)');
            } else {
                console.log('⚠️ Auth endpoint issue:', authError.message);
            }
        }

        // Test 3: Test questions endpoint (what LeanerSDTS would use for quiz questions)
        console.log('\n3️⃣ Testing questions endpoints...');
        try {
            const rulesResponse = await axios.get(`${BASE_URL}/api/questions/rules?count=5`);
            console.log('✅ Rules questions endpoint working');
            console.log(`📚 Available rules questions: ${rulesResponse.data.length}`);
        } catch (questionError) {
            console.log('⚠️ Questions endpoint issue:', questionError.message);
        }

        // Test 4: Monitor for incoming connections
        console.log('\n4️⃣ Server is ready for LeanerSDTS connections!');
        console.log('🎯 LeanerSDTS should be able to:');
        console.log('   - Authenticate learners');
        console.log('   - Fetch quiz questions');
        console.log('   - Save progress tracking data');
        console.log('   - Retrieve learner history');
        
        console.log('\n📱 To test the integration:');
        console.log('   1. Open LeanerSDTS application');
        console.log('   2. Login with valid credentials');
        console.log('   3. Take a quiz');
        console.log('   4. Check admin panel for progress data');

    } catch (error) {
        console.error('❌ Connection test failed:', error.message);
        if (error.response) {
            console.error('Response status:', error.response.status);
            console.error('Response data:', error.response.data);
        }
    }
}

// Run the test
testLearnerConnection();
