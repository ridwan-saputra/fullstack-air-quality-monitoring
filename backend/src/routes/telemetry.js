// =========================================
// src/routes/telemetry.js
// REST API: GET /api/telemetry/latest
//           GET /api/telemetry/history?range=1h|24h|7d
// =========================================
import { Router } from 'express';
import pool from '../config/db.js';
import { getLatestData } from '../mqtt/mqttClient.js';

const router = Router();

// --- Peta range parameter ke interval MySQL ---
const RANGE_MAP = {
  '1h':  'INTERVAL 1 HOUR',
  '24h': 'INTERVAL 24 HOUR',
  '7d':  'INTERVAL 7 DAY',
};

/**
 * GET /api/telemetry/latest
 * Mengembalikan data sensor terbaru untuk semua device (dari memori).
 * Fallback ke database jika memori kosong (misalnya setelah server restart).
 */
router.get('/latest', async (req, res) => {
  try {
    const deviceId = req.query.deviceId || 'esp32-01';

    // Coba ambil dari memori terlebih dahulu (paling fresh)
    const inMemory = getLatestData(deviceId);

    // Ambil status device dari database
    const [deviceRows] = await pool.query(
      'SELECT status, mode FROM devices WHERE id = ?',
      [deviceId]
    );
    const deviceInfo = deviceRows.length > 0 ? deviceRows[0] : { status: 'offline', mode: 'MANUAL' };

    if (inMemory) {
      return res.json({
        success: true,
        source: 'memory',
        data: { ...inMemory, deviceStatus: deviceInfo.status, mode: deviceInfo.mode },
      });
    }

    // Fallback: ambil dari tabel telemetries (data rata-rata 60 detik)
    const [rows] = await pool.query(
      `SELECT id, device_id, temperature, humidity, co2_ppm, fan_status, created_at
       FROM telemetries
       WHERE device_id = ?
       ORDER BY created_at DESC
       LIMIT 1`,
      [deviceId]
    );

    if (rows.length === 0) {
      // Device ada di DB tapi belum ada data telemetri
      return res.json({
        success: true,
        source: 'none',
        data: { deviceStatus: deviceInfo.status, mode: deviceInfo.mode },
      });
    }

    res.json({
      success: true,
      source: 'database',
      data: { ...rows[0], deviceStatus: deviceInfo.status, mode: deviceInfo.mode },
    });
  } catch (err) {
    console.error('[API] GET /telemetry/latest error:', err.message);
    res.status(500).json({ success: false, message: 'Internal server error.' });
  }
});

/**
 * GET /api/telemetry/history?range=1h|24h|7d&deviceId=esp32-01
 * Mengembalikan data historis untuk chart analytics.
 * Data diambil dari tabel telemetries (data rata-rata per menit).
 */
router.get('/history', async (req, res) => {
  try {
    const { range = '1h', deviceId = 'esp32-01' } = req.query;

    // Validasi range parameter
    const interval = RANGE_MAP[range];
    if (!interval) {
      return res.status(400).json({
        success: false,
        message: `Invalid range. Allowed values: ${Object.keys(RANGE_MAP).join(', ')}.`,
      });
    }

    // Query data historis dalam rentang waktu yang diminta
    const [rows] = await pool.query(
      `SELECT id, device_id, temperature, humidity, co2_ppm, fan_status, created_at
       FROM telemetries
       WHERE device_id = ?
         AND created_at >= NOW() - ${interval}
       ORDER BY created_at ASC`,
      [deviceId]
    );

    res.json({ success: true, range, count: rows.length, data: rows });
  } catch (err) {
    console.error('[API] GET /telemetry/history error:', err.message);
    res.status(500).json({ success: false, message: 'Internal server error.' });
  }
});

export default router;
