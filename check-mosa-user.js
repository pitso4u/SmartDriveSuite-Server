const { query } = require('./db');

async function checkMosaUser() {
    console.log('Checking mosa user details...\n');

    try {
        // Check if mosa user exists
        const result = await query('SELECT learner_id, username, full_name, email, password FROM learners WHERE username = $1', ['mosa']);
        
        if (result.rows.length > 0) {
            const user = result.rows[0];
            console.log('✅ Mosa user found:');
            console.log('Learner ID:', user.learner_id);
            console.log('Username:', user.username);
            console.log('Full Name:', user.full_name);
            console.log('Email:', user.email);
            console.log('Password Hash:', user.password.substring(0, 20) + '...');
            
            // Check if they have a package assigned (fixed query)
            const packageResult = await query(`
                SELECT p.package_name 
                FROM learner_packages lp 
                JOIN packages p ON lp.package_id = p.package_id 
                WHERE lp.learner_id = $1
            `, [user.learner_id]);
            
            if (packageResult.rows.length > 0) {
                console.log('Package:', packageResult.rows[0].package_name);
            } else {
                console.log('Package: None assigned');
            }
        } else {
            console.log('❌ Mosa user not found');
        }
    } catch (error) {
        console.log('❌ Error checking mosa user:', error.message);
    }
}

// Run the check
checkMosaUser().catch(console.error); 