const db = require('./db');

async function main() {
  try {
    console.log('Adding license_code to instructors table...');
    await db.query(`ALTER TABLE instructors ADD COLUMN IF NOT EXISTS license_code VARCHAR(50);`);
    console.log('Adding specializations to instructors table...');
    await db.query(`ALTER TABLE instructors ADD COLUMN IF NOT EXISTS specializations JSONB DEFAULT '[]'::jsonb;`);
    console.log('Columns added successfully.');
  } catch (e) {
    console.error('Error modifying table:', e);
  } finally {
    process.exit(0);
  }
}

main();
