// =========================================
// src/routes/logs.js
// REST API: GET /api/logs
// =========================================
import { Router } from 'express';
import pool from '../config/db.js';

const router = Router();

/**
 * GET /api/logs?deviceId=esp32-01&limit=20
 * Mengembalikan riwayat aktivitas terbaru dari activity_logs.
 */
router.get('/', async (req, res) => {
  try {
    const deviceId = req.query.deviceId || 'esp32-01';
    const limit    = Math.min(parseInt(req.query.limit || '20'), 100); // Max 100

    const [rows] = await pool.query(
      `SELECT id, device_id, message, created_at
       FROM activity_logs
       WHERE device_id = ?
       ORDER BY created_at DESC
       LIMIT ?`,
      [deviceId, limit]
    );

    res.json({ success: true, count: rows.length, data: rows });
  } catch (err) {
    console.error('[API] GET /logs error:', err.message);
    res.status(500).json({ success: false, message: 'Internal server error.' });
  }
});

export default router;
