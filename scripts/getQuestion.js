const db = require('../db');
const id = process.argv[2] || 1;
(async ()=>{
  try{
    const r = await db.query('SELECT * FROM questions WHERE question_id = $1', [id]);
    if(r.rows.length===0){
      console.error('Not found'); process.exit(1);
    }
    console.log(JSON.stringify(r.rows[0], null, 2));
    process.exit(0);
  }catch(e){
    console.error('ERR', e.message); process.exit(2);
  }
})();
