/**
 * Script to create instructor accounts with hashed passwords
 * Usage: node scripts/create-instructor.js <username> <password> <name> <email>
 * Example: node scripts/create-instructor.js mo mo123 "Mo Instructor" "mo@smartdrive.com"
 */

const bcrypt = require('bcrypt');
const { query } = require('../db');
const logger = require('../logger');

async function createInstructor(username, password, name, email, contactNumber = null, idNumber = null, licenseNumber = null) {
    try {
        logger.info(`Creating instructor account for: ${username}`);

        // Hash the password
        const hashedPassword = await bcrypt.hash(password, 10);
        logger.info('Password hashed successfully');

        // Check if instructor already exists by username
        const checkQuery = 'SELECT instructor_id, username FROM instructors WHERE username = $1';
        const existing = await query(checkQuery, [username]);

        if (existing.rows && existing.rows.length > 0) {
            logger.warn(`Instructor with username '${username}' already exists. Updating password...`);
            
            // Update existing instructor
            const updateQuery = `
                UPDATE instructors 
                SET password = $1,
                    name = COALESCE($2, name),
                    email = COALESCE($3, email),
                    contact_number = COALESCE($4, contact_number),
                    id_number = COALESCE($5, id_number),
                    license_number = COALESCE($6, license_number),
                    is_active = true
                WHERE username = $7
                RETURNING instructor_id, username, name, email
            `;
            
            const result = await query(updateQuery, [
                hashedPassword,
                name,
                email,
                contactNumber,
                idNumber,
                licenseNumber,
                username
            ]);

            logger.info('✅ Instructor updated successfully!');
            console.log('\nInstructor Details:');
            console.log('-------------------');
            console.log('ID:', result.rows[0].instructor_id);
            console.log('Username:', result.rows[0].username);
            console.log('Name:', result.rows[0].name);
            console.log('Email:', result.rows[0].email);
            console.log('Password: (hashed)');
            
            return result.rows[0];
        }

        // Insert new instructor
        const insertQuery = `
            INSERT INTO instructors (
                username, 
                password, 
                name, 
                email, 
                contact_number, 
                id_number, 
                license_number, 
                is_active
            ) VALUES ($1, $2, $3, $4, $5, $6, $7, true)
            RETURNING instructor_id, username, name, email
        `;

        const result = await query(insertQuery, [
            username,
            hashedPassword,
            name,
            email,
            contactNumber,
            idNumber,
            licenseNumber
        ]);

        logger.info('✅ Instructor created successfully!');
        console.log('\nInstructor Details:');
        console.log('-------------------');
        console.log('ID:', result.rows[0].instructor_id);
        console.log('Username:', result.rows[0].username);
        console.log('Name:', result.rows[0].name);
        console.log('Email:', result.rows[0].email);
        console.log('Password: (hashed)');

        return result.rows[0];

    } catch (error) {
        logger.error('❌ Failed to create instructor:', error);
        throw error;
    }
}

// Run if called directly
if (require.main === module) {
    const args = process.argv.slice(2);
    
    if (args.length < 4) {
        console.error('Usage: node scripts/create-instructor.js <username> <password> <name> <email> [contactNumber] [idNumber] [licenseNumber]');
        console.error('Example: node scripts/create-instructor.js mo mo123 "Mo Instructor" "mo@smartdrive.com"');
        process.exit(1);
    }

    const [username, password, name, email, contactNumber, idNumber, licenseNumber] = args;

    createInstructor(username, password, name, email, contactNumber, idNumber, licenseNumber)
        .then(() => {
            console.log('\n✅ Done!');
            process.exit(0);
        })
        .catch((error) => {
            console.error('\n❌ Error:', error.message);
            process.exit(1);
        });
}

module.exports = { createInstructor };


