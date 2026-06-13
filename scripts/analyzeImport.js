const db = require('../db');
(async ()=>{
  try{
    const tables = ['signs','rules','controls'];
    let totalSource = 0;
    for(const t of tables){
      try{
        const r = await db.query(`SELECT COUNT(*)::int as c FROM ${t}`);
        const c = r.rows[0].c;
        totalSource += c;
        const newRows = await db.query(`SELECT COUNT(*)::int as c FROM ${t} s WHERE NOT EXISTS (SELECT 1 FROM questions q WHERE q.question_text = s.question_text)`);
        console.log(`${t}: total=${c}, would_insert=${newRows.rows[0].c}`);
      }catch(e){
        console.log(`${t}: error (${e.message})`);
      }
    }
    const qCount = (await db.query(`SELECT COUNT(*)::int as c FROM questions`)).rows[0].c;
    console.log('questions table count:', qCount);
    console.log('sum of source tables rows:', totalSource);
    process.exit(0);
  }catch(e){
    console.error('ERR', e.message);
    process.exit(2);
  }
})();
