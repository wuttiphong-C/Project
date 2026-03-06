const mysql = require('mysql2/promise');
require('dotenv').config({ override: true });

const pool = mysql.createPool({
  host: process.env.DB_HOST || '127.0.0.1',
  port: process.env.DB_PORT ? Number(process.env.DB_PORT) : 3306,
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD || '',
  database: process.env.DB_NAME || 'rice_mill_db',
  charset: 'utf8mb4_unicode_ci',
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0,
  connectTimeout: 10000,
});

// Helpful config log (do not print password)
try {
  const pw = process.env.DB_PASSWORD || '';
  console.log(`🧩 DB config: host=${process.env.DB_HOST || '127.0.0.1'} port=${process.env.DB_PORT || 3306} user=${process.env.DB_USER || 'root'} db=${process.env.DB_NAME || 'rice_mill_db'} password_set=${pw.length > 0}`);
} catch {
  // ignore
}

// Best-effort connectivity check (don’t crash the process)
pool.getConnection()
  .then((conn) => {
    console.log('✅ MySQL connected');
    conn.release();
  })
  .catch((err) => {
    console.error('❌ MySQL connection failed:', err.message);
    console.error('   Check DB_HOST/DB_PORT/DB_USER/DB_PASSWORD/DB_NAME in .env');
  });

module.exports = pool;
