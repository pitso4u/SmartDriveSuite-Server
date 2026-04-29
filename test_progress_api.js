const fetch = require('node-fetch');

async function testProgressTrackingAPI() {
    // Test with multiple learner IDs to find one with multiple tests
    const learnerIds = [1, 2, 3, 4, 5];
    
    for (const learnerId of learnerIds) {
        try {
            console.log(`\n🔎 Testing Progress Tracking API for learner ${learnerId}...`);
            console.log(`📡 Requesting: GET /api/progress-tracking/learner/${learnerId}`);
            
            const response = await fetch(`http://localhost:3003/api/progress-tracking/learner/${learnerId}`);
            
            console.log(`📊 Response Status: ${response.status}`);
            console.log(`📊 Response OK: ${response.ok}`);
            
            const data = await response.json();
            console.log(`📦 Response Structure: success=${data.success}, dataCount=${data.data ? data.data.length : 0}`);
            
            if (data.success && data.data) {
                console.log(`✅ Success! Found ${data.data.length} progress records for learner ${learnerId}`);
                if (data.data.length > 1) {
                    console.log(`🎯 Found learner with ${data.data.length} tests! This should fix the issue.`);
                    data.data.forEach((record, index) => {
                        console.log(`   Test ${index + 1}: score=${record.quiz_score}, timestamp=${record.timestamp}`);
                    });
                    break; // Found what we need
                } else if (data.data.length === 1) {
                    console.log(`   Single test: score=${data.data[0].quiz_score}, timestamp=${data.data[0].timestamp}`);
                }
            } else {
                console.log('❌ API response structure issue:', data);
            }
            
        } catch (error) {
            console.error(`❌ Error testing API for learner ${learnerId}:`, error.message);
        }
    }
}

testProgressTrackingAPI();
