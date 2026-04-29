const db = require('./db');

db.query('SELECT * FROM learners WHERE username = $1', ['testuser'])
  .then(result => {
    if (result.rows.length > 0) {
      console.log('Test user found:', result.rows[0]);
    } else {
      console.log('Test user not found');
    }
    process.exit(0);
  })
  .catch(err => {
    console.error('Error:', err.message);
    process.exit(1);
  });
