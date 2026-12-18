const db = require('./db');

async function main() {
  try {
    const res = await db.query(`
      SELECT column_name, data_type 
      FROM information_schema.columns 
      WHERE table_name = 'payments'
    `);
    console.log(res.rows.map(r => `${r.column_name} (${r.data_type})`).join('\n'));
  } catch (e) {
    console.error(e);
  } finally {
    process.exit(0);
  }
}

main();
