const db = require('../db');
(async ()=>{
  try{
    const r = await db.query("SELECT count(*)::int as c FROM questions");
    console.log('COUNT', r.rows[0].c);
    process.exit(0);
  }catch(e){
    console.error('ERR', e.message);
    process.exit(2);
  }
})();
