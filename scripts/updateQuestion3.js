#!/usr/bin/env node
// Small helper to update wording for question_id 3 (Option A)
const { query } = require('../db');

async function run() {
    const newA = 'Only proceed when the signal turns green and the intersection is clear.';
    try {
        const res = await query('SELECT question_id, option1 FROM questions WHERE question_id = $1', [3]);
        if (res.rows.length === 0) {
            console.error('Question id 3 not found');
            process.exit(2);
        }
        console.log('Before:', res.rows[0]);
        const upd = await query('UPDATE questions SET option1 = $1, audited_at = CURRENT_TIMESTAMP WHERE question_id = $2 RETURNING *', [newA, 3]);
        console.log('Updated:', upd.rows[0]);
        process.exit(0);
    } catch (err) {
        console.error('Error updating question 3', err);
        process.exit(1);
    }
}

run();
