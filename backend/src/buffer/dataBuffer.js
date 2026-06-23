// =========================================
// src/buffer/dataBuffer.js
// Agregasi Data Buffer — In-Memory
//
// Alur:
// 1. Setiap data MQTT masuk (5 detik) → push ke buffer
// 2. Setiap 60 detik → hitung rata-rata → INSERT ke MySQL → kosongkan buffer
// =========================================
import pool from '../config/db.js';

// Buffer array di memori untuk akumulasi data per menit
let buffer = [];

/**
 * Tambahkan satu data pembacaan sensor ke buffer.
 * @param {object} data - Payload sensor dari MQTT
 */
export const pushToBuffer = (data) => {
  buffer.push({
    device_id:   data.deviceId,
    temperature: parseFloat(data.temperature),
    humidity:    parseFloat(data.humidity),
    co2_ppm:     parseFloat(data.co2Ppm),
    fan_status:  data.fanStatus ? 1 : 0,
  });
};

/**
 * Hitung nilai rata-rata dari buffer, INSERT ke database, lalu kosongkan buffer.
 * Dipanggil oleh setInterval() setiap 60 detik.
 */
export const flushBufferToDb = async () => {
  if (buffer.length === 0) {
    console.log('[BUFFER] Buffer kosong, tidak ada data untuk di-flush.');
    return;
  }

  const count = buffer.length;

  // --- Hitung rata-rata per device_id ---
  // Group buffer berdasarkan device_id (untuk mendukung multi-device di masa depan)
  const groupedByDevice = buffer.reduce((acc, entry) => {
    if (!acc[entry.device_id]) acc[entry.device_id] = [];
    acc[entry.device_id].push(entry);
    return acc;
  }, {});

  // Kosongkan buffer segera sebelum async operation (mencegah race condition)
  buffer = [];

  const conn = await pool.getConnection();
  try {
    for (const [deviceId, entries] of Object.entries(groupedByDevice)) {
      const avgTemp   = entries.reduce((s, e) => s + e.temperature, 0) / entries.length;
      const avgHum    = entries.reduce((s, e) => s + e.humidity, 0)    / entries.length;
      const avgCo2    = entries.reduce((s, e) => s + e.co2_ppm, 0)     / entries.length;
      // fan_status: ambil nilai terakhir (lebih merepresentasikan state akhir)
      const lastFan   = entries[entries.length - 1].fan_status;

      await conn.query(
        `INSERT INTO telemetries (device_id, temperature, humidity, co2_ppm, fan_status)
         VALUES (?, ?, ?, ?, ?)`,
        [deviceId, avgTemp.toFixed(2), avgHum.toFixed(2), avgCo2.toFixed(1), lastFan]
      );

      console.log(
        `[BUFFER] Flushed ${entries.length} readings for device "${deviceId}". ` +
        `Avg: Temp=${avgTemp.toFixed(1)}°C, Hum=${avgHum.toFixed(1)}%, CO2=${avgCo2.toFixed(1)} PPM`
      );
    }
  } catch (err) {
    console.error('[BUFFER] Failed to flush buffer to DB:', err.message);
    // Tidak re-throw agar interval tetap berjalan di siklus berikutnya
  } finally {
    conn.release();
  }
};

/**
 * Mulai interval agregasi buffer (60 detik).
 * Dipanggil sekali saat startup server.
 */
export const startBufferFlusher = () => {
  // [MODIFIED FOR DEMO]: Dipercepat dari 60 detik menjadi 5 detik. 
  // Agar grafik riwayat di UI (yang mengambil dari DB) dapat ter-update dengan cepat saat demonstrasi.
  const FLUSH_INTERVAL_MS = 5 * 1000; // 5 detik (sebelumnya 60 detik)
  setInterval(flushBufferToDb, FLUSH_INTERVAL_MS);
  console.log(`[BUFFER] Aggregation flusher started (interval: ${FLUSH_INTERVAL_MS / 1000}s).`);
};
