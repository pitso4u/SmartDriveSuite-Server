const db = require('../db');
(async ()=>{
  try{
    const r = await db.query("SELECT column_name, data_type FROM information_schema.columns WHERE table_name='questions' ORDER BY ordinal_position");
    console.log('COLUMNS:');
    r.rows.forEach(row=>console.log(row.column_name, row.data_type));
    process.exit(0);
  }catch(e){
    console.error('ERR', e.message);
    process.exit(2);
  }
})();
