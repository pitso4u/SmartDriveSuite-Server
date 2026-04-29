const { Pool } = require('pg');
require('dotenv').config();

const pool = new Pool({
    user: process.env.DB_USER,
    host: process.env.DB_HOST,
    database: process.env.DB_DATABASE,
    password: process.env.DB_PASSWORD ? String(process.env.DB_PASSWORD) : undefined,
    port: process.env.DB_PORT ? parseInt(process.env.DB_PORT, 10) : 5433, // Default to 5433 for PostgreSQL 16
    connectionTimeoutMillis: 5000, // 5 second timeout
    idleTimeoutMillis: 30000, // 30 seconds before idle clients are closed
    max: 20, // Maximum number of clients in the pool
    retryDelay: 1000, // 1 second delay between retries
    maxRetries: 3 // Maximum number of connection retries
});

pool.on('error', (err, client) => {
    console.error('Unexpected error on idle client', err);
});

const query = (text, params) => pool.query(text, params);

const testDbConnection = async () => {
    try {
        const res = await query('SELECT NOW()');
        console.log('Database connected:', res.rows[0].now);
        return true;
    } catch (error) {
        console.error('Error connecting to database:', error);
        return false;
    }
};

module.exports = { query, testDbConnection, pool };