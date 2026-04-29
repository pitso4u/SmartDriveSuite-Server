const packageExpiry = require('./utils/packageExpiry');

// Test with the actual package types we saw in the logs
const testLearners = [
    {
        learner_id: 1,
        username: 'learner1',
        full_name: 'Test Learner 1',
        status: 'Active',
        registration_date: new Date(Date.now() - 20 * 24 * 60 * 60 * 1000).toISOString(), // 20 days ago
        package_type: 'Standard' // This should be 10 days + 10 bonus = 20 days total
    },
    {
        learner_id: 2,
        username: 'learner2',
        full_name: 'Test Learner 2',
        status: 'Active',
        registration_date: new Date(Date.now() - 10 * 24 * 60 * 60 * 1000).toISOString(), // 10 days ago
        package_type: 'Premium' // This should be 5 days + 10 bonus = 15 days total
    },
    {
        learner_id: 3,
        username: 'learner3',
        full_name: 'Test Learner 3',
        status: 'Active',
        registration_date: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000).toISOString(), // 5 days ago
        package_type: 'Basic' // This should be 5 days + 10 bonus = 15 days total
    }
];

console.log('🧪 Testing Package Expiry Logic with Actual Package Types:');
console.log('========================================================\n');

testLearners.forEach(learner => {
    try {
        console.log(`👤 Learner: ${learner.full_name}`);
        console.log(`   Package Type: ${learner.package_type}`);
        console.log(`   Registration Date: ${learner.registration_date}`);
        
        const expiryInfo = packageExpiry.getPackageExpiryInfo(learner);
        const updatedStatus = packageExpiry.getUpdatedLearnerStatus(learner);
        
        console.log(`   📅 Expiry Date: ${expiryInfo.expiryDate}`);
        console.log(`   ⏰ Days Remaining: ${expiryInfo.daysRemaining}`);
        console.log(`   📊 Is Expired: ${expiryInfo.isExpired}`);
        console.log(`   🏷️  Status: ${updatedStatus}`);
        console.log('');
        
    } catch (error) {
        console.error(`❌ Error processing learner ${learner.learner_id}:`, error.message);
        console.log('');
    }
});

// Count expired learners
const expiredCount = testLearners.filter(learner => {
    try {
        return packageExpiry.getUpdatedLearnerStatus(learner) === 'Expired';
    } catch (error) {
        return false;
    }
}).length;

const activeCount = testLearners.length - expiredCount;

console.log('📊 Summary:');
console.log(`   Total Learners: ${testLearners.length}`);
console.log(`   Active Learners: ${activeCount}`);
console.log(`   Expired Learners: ${expiredCount}`);
console.log('');

if (expiredCount > 0) {
    console.log('✅ SUCCESS: Found expired learners!');
} else {
    console.log('⚠️  WARNING: No expired learners found. Check the logic.');
}
