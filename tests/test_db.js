// test_db.js
const { Client } = require('pg');
const client = new Client({
  user: 'postgres',
  host: 'localhost',
  database: 'smartdrive_db',
  password: 'postgres',
  port: 5432,
});
client.connect()
  .then(() => client.query('SELECT current_database(), current_schema();'))
  .then(res => {
    console.log('Connected to DB:', res.rows[0]);
    return client.end();
  });
