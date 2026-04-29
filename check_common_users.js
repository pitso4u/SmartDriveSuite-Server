const db = require('./db');

db.query('SELECT username, full_name, email FROM learners WHERE username IN (\'mosa\', \'admin\', \'test\') ORDER BY username')
  .then(result => {
    console.log('Existing users:');
    if (result.rows.length === 0) {
      console.log('No common users found');
    } else {
      result.rows.forEach(row => {
        console.log(`Username: ${row.username}, Name: ${row.full_name}, Email: ${row.email}`);
      });
    }
    process.exit(0);
  })
  .catch(err => {
    console.error('Error:', err.message);
    process.exit(1);
  });
