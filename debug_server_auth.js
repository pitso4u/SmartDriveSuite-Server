const express = require('express');
const db = require('./db');

// Test the exact same query the server uses
async function testServerAuth() {
  try {
    console.log('Testing server authentication query...');
    
    // This is the exact query from learnersRoutes.js line 22
    const queryText = 'SELECT * FROM learners WHERE username = $1 AND password = $2';
    const result = await db.query(queryText, ['mosa', 'mosa']);
    
    console.log('Query:', queryText);
    console.log('Parameters: [\'mosa\', \'mosa\']');
    console.log('Result count:', result.rows.length);
    
    if (result.rows.length > 0) {
      console.log('SUCCESS: User found');
      console.log('User data:', {
        learner_id: result.rows[0].learner_id,
        username: result.rows[0].username,
        full_name: result.rows[0].full_name,
        email: result.rows[0].email
      });
    } else {
      console.log('FAILED: No user found');
      
      // Check if user exists at all
      const userCheck = await db.query('SELECT * FROM learners WHERE username = $1', ['mosa']);
      console.log('User exists in database:', userCheck.rows.length > 0 ? 'YES' : 'NO');
      
      if (userCheck.rows.length > 0) {
        console.log('User details:', {
          username: userCheck.rows[0].username,
          password: userCheck.rows[0].password,
          stored_password: `'${userCheck.rows[0].password}'`,
          provided_password: `'mosa'`
        });
      }
    }
    
    process.exit(0);
  } catch (error) {
    console.error('Error:', error.message);
    process.exit(1);
  }
}

testServerAuth();
