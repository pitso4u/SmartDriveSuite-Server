const db = require('./db');

async function main() {
  try {
    const res = await db.query('SELECT * FROM enrollments WHERE learner_id = 1');
    console.log('Enrollments for learner 1:', res.rows);
  } catch (e) {
    console.error(e);
  } finally {
    process.exit(0);
  }
}

main();
