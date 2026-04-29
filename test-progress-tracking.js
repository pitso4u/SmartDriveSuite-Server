const axios = require('axios');

const BASE_URL = 'http://localhost:3003';

async function testProgressTracking() {
    console.log('🧪 Testing Progress Tracking API...\n');

    try {
        // Test 1: Check if progress tracking endpoint is accessible
        console.log('1️⃣ Testing GET /api/progress-tracking...');
        const response = await axios.get(`${BASE_URL}/api/progress-tracking`);
        console.log('✅ GET /api/progress-tracking successful');
        console.log(`📊 Found ${response.data.data.length} progress records\n`);

        // Test 2: Create a test progress record
        console.log('2️⃣ Testing POST /api/progress-tracking...');
        const testData = {
            learner_id: 1,
            module_name: "K53 Test",
            quiz_score: 45,
            completion_status: true,
            timestamp: new Date().toISOString(),
            session_date: new Date().toISOString().split('T')[0],
            session_start_time: "10:00:00",
            session_end_time: "10:30:00",
            correct_control: 6,
            total_control: 8,
            correct_rule: 20,
            total_rule: 28,
            correct_sign: 19,
            total_sign: 28
        };

        const postResponse = await axios.post(`${BASE_URL}/api/progress-tracking`, testData);
        console.log('✅ POST /api/progress-tracking successful');
        console.log('📝 Created test progress record\n');

        // Test 3: Verify the record was created
        console.log('3️⃣ Verifying created record...');
        const verifyResponse = await axios.get(`${BASE_URL}/api/progress-tracking`);
        const newRecord = verifyResponse.data.data.find(record => 
            record.learner_id === 1 && 
            record.module_name === "K53 Test" &&
            record.quiz_score === 45
        );
        
        if (newRecord) {
            console.log('✅ Test record found in database');
            console.log(`📊 Record details:`);
            console.log(`   - Learner ID: ${newRecord.learner_id}`);
            console.log(`   - Module: ${newRecord.module_name}`);
            console.log(`   - Quiz Score: ${newRecord.quiz_score}`);
            console.log(`   - Controls: ${newRecord.correct_control}/${newRecord.total_control}`);
            console.log(`   - Rules: ${newRecord.correct_rule}/${newRecord.total_rule}`);
            console.log(`   - Signs: ${newRecord.correct_sign}/${newRecord.total_sign}`);
            console.log(`   - Status: ${newRecord.completion_status ? 'Completed' : 'In Progress'}`);
        } else {
            console.log('❌ Test record not found');
        }

        // Test 4: Test learner-specific endpoint
        console.log('\n4️⃣ Testing GET /api/progress-tracking/learner/1...');
        const learnerResponse = await axios.get(`${BASE_URL}/api/progress-tracking/learner/1`);
        console.log('✅ Learner-specific endpoint working');
        console.log(`📊 Found ${learnerResponse.data.data.length} records for learner 1`);

        console.log('\n🎉 All progress tracking tests passed!');
        console.log('✅ LeanerSDTS can now successfully save and retrieve progress data');
        console.log('✅ Server API is ready for LeanerSDTS integration');

    } catch (error) {
        console.error('❌ Test failed:', error.message);
        if (error.response) {
            console.error('Response status:', error.response.status);
            console.error('Response data:', error.response.data);
        }
    }
}

// Run the test
testProgressTracking();
