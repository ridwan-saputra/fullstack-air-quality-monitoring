// =========================================
// src/websocket/wsServer.js
// WebSocket Server untuk broadcast data real-time ke Frontend
// =========================================
import { WebSocketServer } from 'ws';

let wss = null;

/**
 * Inisialisasi WebSocket Server yang menempel pada HTTP server Express.
 * @param {import('http').Server} httpServer - Instance HTTP server
 */
export const initWebSocketServer = (httpServer) => {
  wss = new WebSocketServer({ server: httpServer });

  wss.on('connection', (ws, req) => {
    const clientIp = req.socket.remoteAddress;
    console.log(`[WS] Client connected: ${clientIp}`);

    // Kirim pesan selamat datang untuk konfirmasi koneksi
    ws.send(JSON.stringify({ type: 'connected', message: 'WebSocket connected' }));

    ws.on('close', () => {
      console.log(`[WS] Client disconnected: ${clientIp}`);
    });

    ws.on('error', (err) => {
      console.error('[WS] Client error:', err.message);
    });
  });

  console.log('[WS] WebSocket server initialized.');
};

/**
 * Broadcast pesan ke semua client WebSocket yang terhubung.
 * @param {object} data - Data yang akan dikirim (akan di-serialize ke JSON)
 */
export const broadcastToClients = (data) => {
  if (!wss) return;

  const payload = JSON.stringify(data);
  let activeClients = 0;

  wss.clients.forEach((client) => {
    // Hanya kirim ke client yang masih terbuka (readyState === OPEN)
    if (client.readyState === 1) {
      client.send(payload);
      activeClients++;
    }
  });

  // Uncomment untuk debug
  // console.log(`[WS] Broadcast to ${activeClients} client(s).`);
};
