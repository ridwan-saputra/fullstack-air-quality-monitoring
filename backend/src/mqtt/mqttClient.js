// =========================================
// src/mqtt/mqttClient.js
// MQTT Client — Subscribe, Proses, dan Publish
//
// Subscribe:
//   - air-monitor/+/data   → data sensor (setiap 5 detik)
//   - air-monitor/+/status → status online/offline ESP32
//
// Publish:
//   - air-monitor/<deviceId>/command → perintah mode/fan ke ESP32
// =========================================
import mqtt from 'mqtt';
import 'dotenv/config';

import pool from '../config/db.js';
import { broadcastToClients } from '../websocket/wsServer.js';
import { pushToBuffer } from '../buffer/dataBuffer.js';

let mqttClient = null;

// Simpan state sensor terakhir di memori untuk endpoint /api/telemetry/latest
// (Menghindari query DB untuk data real-time)
const latestSensorData = {};

/**
 * Getter untuk data sensor terbaru di memori.
 * @param {string} deviceId
 */
export const getLatestData = (deviceId) => latestSensorData[deviceId] || null;

/**
 * Inisialisasi dan connect ke MQTT Broker.
 * Dipanggil sekali saat server startup.
 */
export const initMqttClient = () => {
  const brokerUrl  = process.env.MQTT_BROKER_URL || 'mqtt://localhost:1883';
  const mqttUser   = process.env.MQTT_USERNAME || undefined;
  const mqttPass   = process.env.MQTT_PASSWORD || undefined;

  mqttClient = mqtt.connect(brokerUrl, {
    clientId:      `backend-server-${Date.now()}`,
    username:      mqttUser,
    password:      mqttPass,
    clean:         true,
    reconnectPeriod: 5000, // Auto-reconnect setiap 5 detik
  });

  // --- Event: Connect ---
  mqttClient.on('connect', () => {
    console.log(`[MQTT] Connected to broker: ${brokerUrl}`);

    // Subscribe ke wildcard topic untuk semua device
    mqttClient.subscribe('air-monitor/+/data',   { qos: 1 });
    mqttClient.subscribe('air-monitor/+/status', { qos: 1 });
    console.log('[MQTT] Subscribed to: air-monitor/+/data, air-monitor/+/status');
  });

  // --- Event: Message Received ---
  mqttClient.on('message', (topic, messageBuffer) => {
    const message = messageBuffer.toString();
    handleMqttMessage(topic, message);
  });

  // --- Event: Error ---
  mqttClient.on('error', (err) => {
    console.error('[MQTT] Connection error:', err.message);
  });

  // --- Event: Reconnect ---
  mqttClient.on('reconnect', () => {
    console.warn('[MQTT] Attempting to reconnect...');
  });

  // --- Event: Offline ---
  mqttClient.on('offline', () => {
    console.warn('[MQTT] Client went offline.');
  });
};

// =========================================
// HANDLER PESAN MQTT
// =========================================

/**
 * Routing handler berdasarkan pola topik MQTT.
 * @param {string} topic
 * @param {string} message
 */
const handleMqttMessage = (topic, message) => {
  // Ekstrak segmen topik: ['air-monitor', '<deviceId>', '<type>']
  const parts = topic.split('/');
  if (parts.length < 3) return;

  const deviceId   = parts[1];
  const topicType  = parts[2];

  if (topicType === 'data') {
    handleSensorData(deviceId, message);
  } else if (topicType === 'status') {
    handleDeviceStatus(deviceId, message);
  }
};

/**
 * Proses data sensor dari ESP32.
 * 1. Parse JSON
 * 2. Update state memori
 * 3. Broadcast ke WebSocket
 * 4. Push ke buffer agregasi
 */
const handleSensorData = async (deviceId, message) => {
  let data;
  try {
    data = JSON.parse(message);
  } catch {
    console.error(`[MQTT] Invalid JSON on data topic from ${deviceId}:`, message);
    return;
  }

  // Simpan state terbaru di memori
  latestSensorData[deviceId] = { ...data, receivedAt: new Date().toISOString() };

  // Broadcast ke semua client WebSocket (real-time update ke frontend)
  broadcastToClients({ type: 'sensor_data', payload: latestSensorData[deviceId] });

  // Push ke buffer untuk agregasi 60 detik
  // Pastikan co2Ppm valid sebelum push
  if (data.co2Ppm !== undefined && !isNaN(parseFloat(data.co2Ppm))) {
    pushToBuffer(data);
  } else {
    console.warn(`[MQTT] co2Ppm missing or invalid from device "${deviceId}", skipping buffer push.`);
  }

  // Deteksi perubahan mode/fan dan catat ke activity_logs
  await detectAndLogChanges(deviceId, data);
};

// State sebelumnya untuk deteksi perubahan
const previousState = {};

/**
 * Bandingkan data baru dengan sebelumnya.
 * Jika ada perubahan fan/mode, INSERT ke activity_logs.
 */
const detectAndLogChanges = async (deviceId, data) => {
  const prev = previousState[deviceId];

  const changes = [];

  if (prev) {
    if (prev.fanStatus !== data.fanStatus) {
      changes.push(`Fan turned ${data.fanStatus ? 'ON' : 'OFF'}`);
    }
    if (prev.mode !== data.mode) {
      changes.push(`Mode changed to ${data.mode}`);
    }
  }

  // Simpan state saat ini sebagai previous untuk siklus berikutnya
  previousState[deviceId] = { fanStatus: data.fanStatus, mode: data.mode };

  // INSERT setiap perubahan ke activity_logs
  if (changes.length > 0) {
    for (const message of changes) {
      await insertActivityLog(deviceId, message);
    }
  }
};

/**
 * Proses pesan status online/offline dari ESP32.
 * Jika "online": query mode terakhir dari DB dan publish ke command topic (sinkronisasi state).
 */
const handleDeviceStatus = async (deviceId, status) => {
  console.log(`[MQTT] Device "${deviceId}" status: ${status}`);

  // Update status di tabel devices
  await upsertDeviceStatus(deviceId, status);

  // Broadcast status update ke WebSocket
  broadcastToClients({ type: 'device_status', payload: { deviceId, status } });

  // --- Sinkronisasi State saat ESP32 kembali Online ---
  if (status === 'online') {
    await syncDeviceState(deviceId);
    await insertActivityLog(deviceId, 'Device came online');
  } else if (status === 'offline') {
    await insertActivityLog(deviceId, 'Device went offline');
  }
};

/**
 * Query mode terakhir dari database dan publish ke command topic.
 * Ini memastikan ESP32 mendapatkan state yang benar setelah reconnect.
 */
const syncDeviceState = async (deviceId) => {
  try {
    const [rows] = await pool.query(
      'SELECT mode FROM devices WHERE id = ?',
      [deviceId]
    );

    if (rows.length === 0) {
      console.log(`[MQTT] No state found for device "${deviceId}", using default MANUAL.`);
      return;
    }

    const { mode } = rows[0];
    const commandTopic = `air-monitor/${deviceId}/command`;
    const commandPayload = JSON.stringify({ mode, fan: 'OFF' });

    // Publish dengan retain: true agar ESP32 langsung terima saat subscribe
    mqttClient.publish(commandTopic, commandPayload, { retain: true, qos: 1 });
    console.log(`[MQTT] State sync published to "${commandTopic}": ${commandPayload}`);
  } catch (err) {
    console.error(`[MQTT] Failed to sync state for device "${deviceId}":`, err.message);
  }
};

// =========================================
// DATABASE HELPERS
// =========================================

/**
 * INSERT atau UPDATE device di tabel devices.
 * Menggunakan ON DUPLICATE KEY UPDATE untuk upsert.
 */
const upsertDeviceStatus = async (deviceId, status) => {
  try {
    await pool.query(
      `INSERT INTO devices (id, name, status)
       VALUES (?, ?, ?)
       ON DUPLICATE KEY UPDATE status = VALUES(status), updated_at = CURRENT_TIMESTAMP`,
      [deviceId, `ESP32 - ${deviceId}`, status]
    );
  } catch (err) {
    console.error('[DB] Failed to upsert device status:', err.message);
  }
};

/**
 * INSERT satu baris ke activity_logs.
 * Juga broadcast log baru ke WebSocket untuk update real-time.
 */
const insertActivityLog = async (deviceId, message) => {
  try {
    const [result] = await pool.query(
      'INSERT INTO activity_logs (device_id, message) VALUES (?, ?)',
      [deviceId, message]
    );

    // Broadcast log baru ke frontend secara real-time
    broadcastToClients({
      type: 'activity_log',
      payload: {
        id:         result.insertId,
        device_id:  deviceId,
        message,
        created_at: new Date().toISOString(),
      },
    });

    console.log(`[LOG] Activity logged for "${deviceId}": ${message}`);
  } catch (err) {
    console.error('[DB] Failed to insert activity log:', err.message);
  }
};

// =========================================
// PUBLISH COMMAND (Digunakan oleh REST API)
// =========================================

/**
 * Publish perintah mode/fan ke ESP32 via MQTT.
 * Digunakan oleh POST /api/control.
 * @param {string} deviceId
 * @param {object} command - { mode, fan }
 */
export const publishCommand = async (deviceId, command) => {
  if (!mqttClient || !mqttClient.connected) {
    throw new Error('MQTT client is not connected');
  }

  const topic   = `air-monitor/${deviceId}/command`;
  const payload = JSON.stringify(command);

  return new Promise((resolve, reject) => {
    mqttClient.publish(topic, payload, { retain: true, qos: 1 }, (err) => {
      if (err) {
        reject(err);
      } else {
        console.log(`[MQTT] Command published to "${topic}": ${payload}`);
        resolve();
      }
    });
  });
};
