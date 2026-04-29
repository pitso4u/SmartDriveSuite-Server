const db = require('./db');

async function testAuth() {
  try {
    console.log('Testing authentication for testuser...');
    
    // Test the exact query the server uses
    const queryText = 'SELECT * FROM learners WHERE username = $1 AND password = $2';
    const result = await db.query(queryText, ['testuser', 'testpass']);
    
    console.log('Query executed:', queryText);
    console.log('Parameters:', ['testuser', 'testpass']);
    console.log('Result count:', result.rows.length);
    
    if (result.rows.length > 0) {
      console.log('Authentication SUCCESS!');
      console.log('User data:', {
        learner_id: result.rows[0].learner_id,
        username: result.rows[0].username,
        full_name: result.rows[0].full_name,
        email: result.rows[0].email
      });
      
      // Test the response format the server should send
      const response = {
        success: true,
        message: 'Login successful',
        authenticated: true,
        data: {
          learner_id: result.rows[0].learner_id,
          username: result.rows[0].username,
          full_name: result.rows[0].full_name,
          email: result.rows[0].email,
          id_number: result.rows[0].id_number,
          package_type: result.rows[0].package_type,
          status: result.rows[0].status
        }
      };
      
      console.log('Server response should be:', JSON.stringify(response, null, 2));
    } else {
      console.log('Authentication FAILED - no rows returned');
      
      // Check if user exists with wrong password
      const userExists = await db.query('SELECT * FROM learners WHERE username = $1', ['testuser']);
      console.log('User exists check:', userExists.rows.length > 0 ? 'YES' : 'NO');
      
      if (userExists.rows.length > 0) {
        console.log('User found but password mismatch');
        console.log('Stored password:', userExists.rows[0].password);
        console.log('Provided password: testpass');
      }
    }
    
    process.exit(0);
  } catch (error) {
    console.error('Error during auth test:', error);
    process.exit(1);
  }
}

testAuth();
