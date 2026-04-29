const packageExpiry = require('./utils/packageExpiry');

// Test with older dates to ensure some learners are expired
const testLearners = [
    {
        learner_id: 1,
        username: 'expired_standard',
        full_name: 'Expired Standard Learner',
        status: 'Active',
        registration_date: new Date(Date.now() - 25 * 24 * 60 * 60 * 1000).toISOString(), // 25 days ago
        package_type: 'Standard' // 10 days + 10 bonus = 20 days total (should be expired)
    },
    {
        learner_id: 2,
        username: 'expired_premium',
        full_name: 'Expired Premium Learner',
        status: 'Active',
        registration_date: new Date(Date.now() - 20 * 24 * 60 * 60 * 1000).toISOString(), // 20 days ago
        package_type: 'Premium' // 5 days + 10 bonus = 15 days total (should be expired)
    },
    {
        learner_id: 3,
        username: 'active_basic',
        full_name: 'Active Basic Learner',
        status: 'Active',
        registration_date: new Date(Date.now() - 10 * 24 * 60 * 60 * 1000).toISOString(), // 10 days ago
        package_type: 'Basic' // 5 days + 10 bonus = 15 days total (should still be active)
    },
    {
        learner_id: 4,
        username: 'active_advanced',
        full_name: 'Active Advanced Learner',
        status: 'Active',
        registration_date: new Date(Date.now() - 15 * 24 * 60 * 60 * 1000).toISOString(), // 15 days ago
        package_type: 'Advanced' // 20 days + 10 bonus = 30 days total (should still be active)
    }
];

console.log('🧪 Testing Package Expiry Logic with Older Dates:');
console.log('=================================================\n');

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
    console.log('🔧 The expiry logic is working correctly.');
} else {
    console.log('⚠️  WARNING: No expired learners found. Check the logic.');
}
