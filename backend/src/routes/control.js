// =========================================
// src/routes/control.js
// REST API: POST /api/control
// Mengirim perintah mode/fan ke ESP32 via MQTT
// =========================================
import { Router } from 'express';
import pool from '../config/db.js';
import { publishCommand } from '../mqtt/mqttClient.js';

const router = Router();

// Nilai yang diperbolehkan untuk validasi input
const VALID_MODES = ['MANUAL', 'AUTO'];
const VALID_FANS  = ['ON', 'OFF'];

/**
 * POST /api/control
 * Body: { "deviceId": "esp32-01", "mode": "MANUAL"|"AUTO", "fan": "ON"|"OFF" }
 *
 * Validasi → Publish MQTT → Update devices table → Return response
 */
router.post('/', async (req, res) => {
  try {
    const { deviceId = 'esp32-01', mode, fan } = req.body;

    // --- Validasi Input ---
    if (!mode && !fan) {
      return res.status(400).json({
        success: false,
        message: 'Request body must contain at least "mode" or "fan".',
      });
    }

    if (mode && !VALID_MODES.includes(mode)) {
      return res.status(400).json({
        success: false,
        message: `Invalid mode. Allowed values: ${VALID_MODES.join(', ')}.`,
      });
    }

    if (fan && !VALID_FANS.includes(fan)) {
      return res.status(400).json({
        success: false,
        message: `Invalid fan value. Allowed values: ${VALID_FANS.join(', ')}.`,
      });
    }

    // Jika mode AUTO dan ada perintah fan, tolak (fan dikontrol otomatis)
    if (mode === 'AUTO' && fan) {
      return res.status(400).json({
        success: false,
        message: 'Fan control is disabled in AUTO mode.',
      });
    }

    // --- Bangun payload command ---
    const command = {};
    if (mode) command.mode = mode;
    if (fan)  command.fan  = fan;

    // --- Publish ke MQTT ---
    await publishCommand(deviceId, command);

    // --- Update mode di tabel devices jika ada perubahan mode ---
    if (mode) {
      await pool.query(
        `INSERT INTO devices (id, name, mode)
         VALUES (?, ?, ?)
         ON DUPLICATE KEY UPDATE mode = VALUES(mode), updated_at = CURRENT_TIMESTAMP`,
        [deviceId, `ESP32 - ${deviceId}`, mode]
      );
    }

    res.json({
      success: true,
      message: 'Command sent successfully.',
      command,
    });
  } catch (err) {
    console.error('[API] POST /control error:', err.message);

    // Beri feedback yang lebih spesifik jika MQTT tidak terhubung
    if (err.message.includes('not connected')) {
      return res.status(503).json({
        success: false,
        message: 'MQTT broker is not connected. Please try again later.',
      });
    }

    res.status(500).json({ success: false, message: 'Internal server error.' });
  }
});

export default router;
