const db = require('../db');
(async ()=>{
  try{
    const categories = [
      {table:'signs', name:'signs', map: (r)=>({question_text:r.question_text, option1:r.option1||null, option2:r.option2||null, option3:r.option3||null, correct_option: String(r.correct_option||'1'), image_url:r.image_url||null})},
      {table:'controls', name:'controls', map: (r)=>({question_text:r.question_text, option1:r.option1||null, option2:r.option2||null, option3:r.option3||null, correct_option: String(r.correct_option||'1'), image_url:r.image_url||null})},
      {table:'rules', name:'rules', map: (r)=>({question_text:r.question_text, option1:r.option1||null, option2:r.option2||null, option3:r.option3||null, correct_option: String(r.correct_option||'1'), image_url:r.image_url||null})}
    ];

    let inserted = 0;
    for(const cat of categories){
      try{
        const rows = (await db.query(`SELECT * FROM ${cat.table}`)).rows;
        for(const row of rows){
          const data = cat.map(row);
          // skip if identical question_text exists
          const exists = (await db.query('SELECT 1 FROM questions WHERE question_text = $1 LIMIT 1',[data.question_text])).rowCount>0;
          if(exists) continue;
          await db.query(
            `INSERT INTO questions (category, question_text, image_url, has_image, option1, option2, option3, correct_option, audit_status)
             VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9)`,
            [cat.name, data.question_text, data.image_url, Boolean(data.image_url), data.option1, data.option2, data.option3, data.correct_option, 'needs_review']
          );
          inserted++;
        }
      }catch(e){
        // table might not exist — skip
        console.warn('Skipping', cat.table, e.message);
      }
    }
    console.log('Imported rows:', inserted);
    process.exit(0);
  }catch(e){
    console.error('Import failed:', e.message);
    process.exit(2);
  }
})();
