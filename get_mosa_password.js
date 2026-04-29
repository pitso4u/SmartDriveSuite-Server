const db = require('./db');

db.query('SELECT username, password, full_name FROM learners WHERE username = $1', ['mosa'])
  .then(result => {
    if (result.rows.length > 0) {
      const user = result.rows[0];
      console.log('User found:');
      console.log(`Username: ${user.username}`);
      console.log(`Password: ${user.password}`);
      console.log(`Full Name: ${user.full_name}`);
      
      // Test authentication with exact stored password
      console.log('\nTesting authentication with stored password...');
      return db.query('SELECT * FROM learners WHERE username = $1 AND password = $2', [user.username, user.password]);
    } else {
      console.log('User not found');
      process.exit(1);
    }
  })
  .then(result => {
    if (result.rows.length > 0) {
      console.log('Authentication SUCCESS with stored password!');
      console.log('Use these credentials:');
      console.log(`Username: ${result.rows[0].username}`);
      console.log(`Password: ${result.rows[0].password}`);
    } else {
      console.log('Authentication FAILED even with stored password');
    }
    process.exit(0);
  })
  .catch(err => {
    console.error('Error:', err.message);
    process.exit(1);
  });
