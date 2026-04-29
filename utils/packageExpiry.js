/**
 * Package Expiry Utility Functions
 * 
 * Logic:
 * - 5 days package → 15 total days (5 + 10 bonus)
 * - 10 days package → 20 total days (10 + 10 bonus)
 * - 20 days package → 30 total days (20 + 10 bonus)
 */

/**
 * Calculate expiry date based on registration date and package duration
 * @param {Date} registrationDate - When the learner was registered
 * @param {string} packageType - Package type (e.g., "5 days", "10 days", "20 days")
 * @returns {Date} Expiry date
 */
function calculateExpiryDate(registrationDate, packageType) {
    const regDate = new Date(registrationDate);
    
    let packageDuration;
    
    // Handle different package type formats
    if (typeof packageType === 'string') {
        // Try to extract duration from package type (e.g., "5 days" -> 5)
        const durationMatch = packageType.match(/(\d+)/);
        if (durationMatch) {
            packageDuration = parseInt(durationMatch[1]);
        } else {
            // Handle named package types
            const packageTypeLower = packageType.toLowerCase();
            switch (packageTypeLower) {
                case 'basic':
                case 'premium':
                    packageDuration = 5; // 5 days
                    break;
                case 'standard':
                    packageDuration = 10; // 10 days
                    break;
                case 'advanced':
                case 'custom':
                    packageDuration = 20; // 20 days
                    break;
                default:
                    // Default to 5 days for unknown package types
                    packageDuration = 5;
                    break;
            }
        }
    } else {
        // Default to 5 days if package type is not a string
        packageDuration = 5;
    }
    
    const bonusDays = 10;
    const totalDays = packageDuration + bonusDays;
    
    // Add total days to registration date
    const expiryDate = new Date(regDate);
    expiryDate.setDate(regDate.getDate() + totalDays);
    
    return expiryDate;
}

/**
 * Check if a learner's package has expired
 * @param {Date} registrationDate - When the learner was registered
 * @param {string} packageType - Package type
 * @param {Date} currentDate - Current date (defaults to now)
 * @returns {boolean} True if expired, false if still active
 */
function isPackageExpired(registrationDate, packageType, currentDate = new Date()) {
    const expiryDate = calculateExpiryDate(registrationDate, packageType);
    return currentDate > expiryDate;
}

/**
 * Get days remaining until expiry
 * @param {Date} registrationDate - When the learner was registered
 * @param {string} packageType - Package type
 * @param {Date} currentDate - Current date (defaults to now)
 * @returns {number} Days remaining (negative if expired)
 */
function getDaysRemaining(registrationDate, packageType, currentDate = new Date()) {
    const expiryDate = calculateExpiryDate(registrationDate, packageType);
    const timeDiff = expiryDate.getTime() - currentDate.getTime();
    const daysDiff = Math.ceil(timeDiff / (1000 * 3600 * 24));
    return daysDiff;
}

/**
 * Get package expiry info for a learner
 * @param {Object} learner - Learner object with registration_date and package_type
 * @returns {Object} Expiry information
 */
function getPackageExpiryInfo(learner) {
    if (!learner.registration_date || !learner.package_type) {
        return {
            hasValidPackage: false,
            expiryDate: null,
            daysRemaining: 0,
            isExpired: false,
            status: 'No Package'
        };
    }
    
    try {
        const expiryDate = calculateExpiryDate(learner.registration_date, learner.package_type);
        const daysRemaining = getDaysRemaining(learner.registration_date, learner.package_type);
        const isExpired = daysRemaining < 0;
        
        return {
            hasValidPackage: true,
            expiryDate,
            daysRemaining,
            isExpired,
            status: isExpired ? 'Expired' : 'Active'
        };
    } catch (error) {
        console.error(`Error calculating expiry for learner ${learner.learner_id}:`, error.message);
        return {
            hasValidPackage: false,
            expiryDate: null,
            daysRemaining: 0,
            isExpired: false,
            status: 'Invalid Package Format'
        };
    }
}

/**
 * Update learner status based on package expiry
 * @param {Object} learner - Learner object
 * @returns {string} Updated status
 */
function getUpdatedLearnerStatus(learner) {
    const expiryInfo = getPackageExpiryInfo(learner);
    
    if (!expiryInfo.hasValidPackage) {
        return 'Expired';
    }
    
    return expiryInfo.isExpired ? 'Expired' : 'Active';
}

module.exports = {
    calculateExpiryDate,
    isPackageExpired,
    getDaysRemaining,
    getPackageExpiryInfo,
    getUpdatedLearnerStatus
};
