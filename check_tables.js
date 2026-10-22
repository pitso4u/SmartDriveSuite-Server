const db = require('./db');

async function main() {
  try {
    const res = await db.query(`
      SELECT tablename 
      FROM pg_tables 
      WHERE schemaname = 'public'
    `);
    console.log('Tables:', res.rows.map(r => r.tablename).join(', '));
  } catch (e) {
    console.error(e);
  } finally {
    process.exit(0);
  }
}

main();
