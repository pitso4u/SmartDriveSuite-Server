const db = require('./db');

// Create a test user if it doesn't exist
async function createTestUser() {
  try {
    // Check if user already exists
    const existingUser = await db.query('SELECT * FROM learners WHERE username = $1', ['testuser']);
    
    if (existingUser.rows.length === 0) {
      // Create new test user
      const result = await db.query(`
        INSERT INTO learners (username, password, full_name, email, id_number, package_type, status)
        VALUES ($1, $2, $3, $4, $5, $6, $7)
        RETURNING learner_id, username, full_name, email
      `, [
        'testuser',
        'testpass',
        'Test User',
        'test@example.com',
        '1234567890123',
        'basic',
        'active'
      ]);
      
      console.log('Test user created:', result.rows[0]);
    } else {
      console.log('Test user already exists:', existingUser.rows[0]);
    }
    
    // Test login
    const loginResult = await db.query('SELECT * FROM learners WHERE username = $1 AND password = $2', ['testuser', 'testpass']);
    
    if (loginResult.rows.length > 0) {
      console.log('Login test successful!');
      console.log('User data:', {
        learner_id: loginResult.rows[0].learner_id,
        username: loginResult.rows[0].username,
        full_name: loginResult.rows[0].full_name,
        email: loginResult.rows[0].email
      });
    } else {
      console.log('Login test failed');
    }
    
    process.exit(0);
  } catch (error) {
    console.error('Error:', error);
    process.exit(1);
  }
}

createTestUser();
