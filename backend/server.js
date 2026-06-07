// =========================================
// server.js
// Entry Point — Air Quality Monitor Backend
//
// Boot sequence:
// 1. Load environment variables
// 2. Test DB connection
// 3. Start Express HTTP server
// 4. Attach WebSocket server ke HTTP server
// 5. Init MQTT client
// 6. Start buffer aggregation flusher
// =========================================
import 'dotenv/config';
import http from 'http';
import express from 'express';
import cors from 'cors';

import { testDbConnection } from './src/config/db.js';
import { initWebSocketServer } from './src/websocket/wsServer.js';
import { initMqttClient } from './src/mqtt/mqttClient.js';
import { startBufferFlusher } from './src/buffer/dataBuffer.js';
import errorHandler from './src/middleware/errorHandler.js';

// --- Route Imports ---
import telemetryRoutes from './src/routes/telemetry.js';
import logsRoutes      from './src/routes/logs.js';
import controlRoutes   from './src/routes/control.js';

// =========================================
// EXPRESS APP SETUP
// =========================================
const app = express();

// Middleware
app.use(cors({
  origin: process.env.CORS_ORIGIN || 'http://localhost:5173',
  methods: ['GET', 'POST'],
}));
app.use(express.json());

// Health Check Endpoint
app.get('/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// API Routes
app.use('/api/telemetry', telemetryRoutes);
app.use('/api/logs',      logsRoutes);
app.use('/api/control',   controlRoutes);

// 404 Handler untuk route yang tidak ditemukan
app.use((req, res) => {
  res.status(404).json({ success: false, message: `Route ${req.path} not found.` });
});

// Global Error Handler (harus dipasang terakhir)
app.use(errorHandler);

// =========================================
// HTTP SERVER (Express + WebSocket berbagi port)
// =========================================
const PORT       = parseInt(process.env.PORT || '3001');
const httpServer = http.createServer(app);

// =========================================
// BOOTSTRAP
// =========================================
const bootstrap = async () => {
  try {
    // 1. Test koneksi database
    await testDbConnection();

    // 2. Start HTTP server
    httpServer.listen(PORT, () => {
      console.log(`[SERVER] HTTP server running on http://localhost:${PORT}`);
    });

    // 3. Init WebSocket server (menempel pada HTTP server yang sama)
    initWebSocketServer(httpServer);

    // 4. Init MQTT client
    initMqttClient();

    // 5. Start buffer flusher (agregasi 60 detik)
    startBufferFlusher();

    console.log('[SERVER] All services started successfully.');
  } catch (err) {
    console.error('[SERVER] Fatal startup error:', err.message);
    process.exit(1); // Exit jika DB tidak bisa dikoneksi saat startup
  }
};

// Handle unhandled promise rejections agar server tidak crash diam-diam
process.on('unhandledRejection', (reason) => {
  console.error('[PROCESS] Unhandled Rejection:', reason);
});

process.on('uncaughtException', (err) => {
  console.error('[PROCESS] Uncaught Exception:', err.message);
  // Untuk production, pertimbangkan restart via PM2/supervisor
});

bootstrap();
