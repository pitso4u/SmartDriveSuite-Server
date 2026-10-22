/**
 * Helpers for keeping sensitive columns out of API responses.
 *
 * The `learners` table stores the learner's password and their profile photo
 * (a `bytea`). A `SELECT *` therefore puts both into every list response,
 * where they are then sent to every browser on the network.
 *
 * These helpers remove the sensitive fields from a row before it leaves the
 * server. They are deliberately explicit about which fields are removed, so
 * that adding a new sensitive column later does not silently leak.
 */

/**
 * Learner columns that must never appear in a general API response.
 */
const SENSITIVE_LEARNER_FIELDS = [
    'password',
    'profile_photo'
];

/**
 * Remove the sensitive fields from a learner row.
 *
 * The input row is not modified; a copy is returned.
 */
const sanitiseLearner = (learner) => {
    if (!learner || typeof learner !== 'object') {
        return learner;
    }

    const sanitised = { ...learner };

    SENSITIVE_LEARNER_FIELDS.forEach((field) => {
        delete sanitised[field];
    });

    return sanitised;
};

/**
 * Remove the sensitive fields from every learner in a list.
 */
const sanitiseLearners = (learners) => {
    if (!Array.isArray(learners)) {
        return [];
    }

    return learners.map(sanitiseLearner);
};

/**
 * The learner columns that are safe to return in a general response.
 *
 * Used where a route wants an explicit column list rather than a `SELECT *`
 * followed by a strip.
 */
const PUBLIC_LEARNER_COLUMNS = `
    learner_id,
    username,
    full_name,
    email,
    address,
    contact_number,
    id_number,
    active_package_id,
    package_type,
    status,
    registration_date,
    gender,
    emergency_contact,
    emergency_contact_relationship,
    alternative_contact,
    preferred_language,
    previous_experience,
    learner_type,
    license_type,
    skill_level,
    learning_preference,
    special_requirements,
    medical_conditions,
    preferred_instructor_id,
    previous_attempts,
    last_test_date,
    theory_progress,
    practical_progress,
    learners_license_number,
    learners_license_expiry,
    notes,
    updated_at
`;

module.exports = {
    SENSITIVE_LEARNER_FIELDS,
    PUBLIC_LEARNER_COLUMNS,
    sanitiseLearner,
    sanitiseLearners
};
