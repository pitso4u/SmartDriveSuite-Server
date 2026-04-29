const db = require('../models');
const Learner = db.Learner;

/**
 * Insert or update learner record.
 * @param {Object} learner - learner payload from request
 * @returns {Promise<Object>} - result message and learner data
 */
async function insertOrUpdateLearner(learner) {
    try {
        // Find learner by email
        const existingLearner = await Learner.findOne({
            where: { email: learner.email }
        });

        if (existingLearner) {
            // Update
            await existingLearner.update({
                username: learner.username,
                password: learner.password,
                full_name: learner.full_name,
                date_of_birth: learner.date_of_birth,
                address: learner.address || null,
                contact_number: learner.contact_number || null,
                active_package_id: learner.active_package_id || null,
                id_number: learner.id_number || null,
                gender: learner.gender || null,
                emergency_contact: learner.emergency_contact || null,
                preferred_language: learner.preferred_language || null,
                previous_experience: learner.previous_experience || false,
                package_type: learner.package_type || null,
                notes: learner.notes || null,
                status: learner.status || 'Active',
                profile_photo: learner.profile_photo || null,
            });

            return {
                success: true,
                message: 'Learner updated successfully',
                data: existingLearner
            };
        } else {
            // Insert
            const newLearner = await Learner.create({
                username: learner.username,
                password: learner.password,
                full_name: learner.full_name,
                email: learner.email,
                date_of_birth: learner.date_of_birth,
                address: learner.address || null,
                contact_number: learner.contact_number || null,
                active_package_id: learner.active_package_id || null,
                id_number: learner.id_number || null,
                gender: learner.gender || null,
                emergency_contact: learner.emergency_contact || null,
                preferred_language: learner.preferred_language || null,
                previous_experience: learner.previous_experience || false,
                package_type: learner.package_type || null,
                notes: learner.notes || null,
                status: learner.status || 'Active',
                profile_photo: learner.profile_photo || null,
            });

            return {
                success: true,
                message: 'Learner inserted successfully',
                data: newLearner
            };
        }

    } catch (err) {
        console.error('Error in insertOrUpdateLearner:', err);
        throw new Error('Database operation failed');
    }
}

module.exports = {
    insertOrUpdateLearner
};
