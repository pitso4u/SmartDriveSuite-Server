#!/usr/bin/env node
const { query } = require('../db');

async function run() {
    try {
        const res = await query("SELECT column_name FROM information_schema.columns WHERE table_name = 'questions' ORDER BY ordinal_position");
        console.log('Columns for questions:');
        res.rows.forEach(r => console.log('-', r.column_name));
        process.exit(0);
    } catch (err) {
        console.error('Error listing columns', err);
        process.exit(1);
    }
}

run();
