const db = require('../db');
(async ()=>{
  try{
    const r1 = await db.query(`SELECT COUNT(DISTINCT NULLIF(TRIM(question_text),''))::int as c FROM (
      SELECT question_text FROM signs
      UNION ALL
      SELECT question_text FROM rules
      UNION ALL
      SELECT question_text FROM controls
    ) s`);
    const distinct = r1.rows[0].c;
    const nulls = (await db.query(`SELECT SUM(cnt)::int as c FROM (
      SELECT COUNT(*) as cnt FROM signs WHERE TRIM(COALESCE(question_text,'')) = ''
      UNION ALL
      SELECT COUNT(*) as cnt FROM rules WHERE TRIM(COALESCE(question_text,'')) = ''
      UNION ALL
      SELECT COUNT(*) as cnt FROM controls WHERE TRIM(COALESCE(question_text,'')) = ''
    ) x`)).rows[0].c;
    console.log('distinct non-empty source question_text:', distinct);
    console.log('blank/null question_text across sources:', nulls);
    const qCount = (await db.query('SELECT COUNT(*)::int as c FROM questions')).rows[0].c;
    console.log('questions table count:', qCount);
    // compute how many source distinct are missing in questions
    const missing = (await db.query(`SELECT COUNT(*)::int as c FROM (
      SELECT DISTINCT NULLIF(TRIM(question_text),'') as tq FROM (
        SELECT question_text FROM signs
        UNION ALL
        SELECT question_text FROM rules
        UNION ALL
        SELECT question_text FROM controls
      ) s
    ) d WHERE NOT EXISTS (SELECT 1 FROM questions q WHERE NULLIF(TRIM(q.question_text),'') = d.tq)
    `)).rows[0].c;
    console.log('distinct source not present in questions:', missing);
    process.exit(0);
  }catch(e){
    console.error('ERR', e.message);
    process.exit(2);
  }
})();
