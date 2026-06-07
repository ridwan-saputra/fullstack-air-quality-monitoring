// =========================================
// src/config/db.js
// MySQL Connection Pool menggunakan mysql2/promise
// =========================================
import mysql from 'mysql2/promise';
import 'dotenv/config';

// Buat pool koneksi (lebih efisien dari single connection)
const pool = mysql.createPool({
  host:               process.env.DB_HOST     || 'localhost',
  port:               parseInt(process.env.DB_PORT || '3306'),
  user:               process.env.DB_USER     || 'root',
  password:           process.env.DB_PASSWORD || '',
  database:           process.env.DB_NAME     || 'air_quality_db',
  waitForConnections: true,
  connectionLimit:    10,
  queueLimit:         0,
  // Kembalikan hasil sebagai objek biasa
  namedPlaceholders:  true,
});

/**
 * Uji koneksi database saat startup.
 * Melempar error jika koneksi gagal.
 */
export const testDbConnection = async () => {
  const conn = await pool.getConnection();
  console.log('[DB] MySQL connected successfully.');
  conn.release();
};

export default pool;
