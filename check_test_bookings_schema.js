const db = require('./db');

async function main() {
  try {
    const res = await db.query(`
      SELECT column_name, data_type, is_nullable
      FROM information_schema.columns
      WHERE table_name = 'test_bookings' AND column_name = 'enrollment_id'
    `);
    console.log('Schema:', res.rows);
    
    // Let's also check if ANY learner has an enrollment
    const res2 = await db.query('SELECT learner_id, enrollment_id FROM enrollments LIMIT 5');
    console.log('Some enrollments:', res2.rows);
  } catch (e) {
    console.error(e);
  } finally {
    process.exit(0);
  }
}

main();
