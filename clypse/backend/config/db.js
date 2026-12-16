const mysql = require('mysql2/promise');
require('dotenv').config();

const pool = mysql.createPool({
  host: process.env.DB_HOST || 'localhost',
  port: process.env.DB_PORT || 3306,
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD || '',
  database: process.env.DB_NAME || 'clypse',
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0,
  dateStrings: true
});

// Verify the connection on boot so failures surface immediately and clearly
async function verifyConnection() {
  try {
    const conn = await pool.getConnection();
    await conn.ping();
    conn.release();
    console.log('[db] Connected to MySQL database "%s"', process.env.DB_NAME || 'clypse');
  } catch (err) {
    console.error('[db] Failed to connect to MySQL:', err.message);
    console.error('[db] Check your .env DB_HOST / DB_USER / DB_PASSWORD / DB_NAME values.');
  }
}

module.exports = { pool, verifyConnection };
