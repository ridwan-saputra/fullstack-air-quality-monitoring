<h1 align="center">🌬️ Air Quality Monitor & Fan Controller</h1>

<p align="center">
  <strong>Sistem IoT full-stack untuk pemantauan kualitas udara secara real-time dengan kontrol kipas otomatis</strong>
</p>

<p align="center">
  <img src="https://img.shields.io/badge/ESP32-Firmware-blue?style=for-the-badge&logo=arduino&logoColor=white" alt="ESP32"/>
  <img src="https://img.shields.io/badge/Node.js-Backend-339933?style=for-the-badge&logo=node.js&logoColor=white" alt="Node.js"/>
  <img src="https://img.shields.io/badge/React-Frontend-61DAFB?style=for-the-badge&logo=react&logoColor=black" alt="React"/>
  <img src="https://img.shields.io/badge/MySQL-Database-4479A1?style=for-the-badge&logo=mysql&logoColor=white" alt="MySQL"/>
  <img src="https://img.shields.io/badge/MQTT-Protocol-660066?style=for-the-badge&logo=mqtt&logoColor=white" alt="MQTT"/>
</p>

<p align="center">
  <img src="https://img.shields.io/badge/Platform-ESP32-E7352C?style=flat-square&logo=espressif" alt="Platform"/>
  <img src="https://img.shields.io/badge/Framework-PlatformIO-FF6600?style=flat-square&logo=platformio" alt="PlatformIO"/>
  <img src="https://img.shields.io/badge/License-MIT-green?style=flat-square" alt="License"/>
</p>

---

## 📋 Daftar Isi

- [Tentang Proyek](#-tentang-proyek)
- [Arsitektur Sistem](#-arsitektur-sistem)
- [Fitur Utama](#-fitur-utama)
- [Tech Stack](#-tech-stack)
- [Hardware](#-hardware)
- [Struktur Proyek](#-struktur-proyek)
- [Cara Menjalankan](#-cara-menjalankan)
  - [1. Prasyarat](#1-prasyarat)
  - [2. Konfigurasi Firmware](#2-konfigurasi-firmware-esp32)
  - [3. Setup Backend](#3-setup-backend)
  - [4. Setup Frontend](#4-setup-frontend)
- [REST API Reference](#-rest-api-reference)
- [MQTT Topics](#-mqtt-topics)
- [Database Schema](#-database-schema)
- [Rencana Pengembangan](#-rencana-pengembangan)

---

## 🧐 Tentang Proyek

Proyek ini adalah sistem **pemantauan kualitas udara IoT yang lengkap (full-stack)** yang dibangun dari hardware hingga antarmuka web. Sistem ini membaca data suhu, kelembapan, dan kadar CO₂ dari sensor secara real-time, lalu menampilkannya di dashboard interaktif. Pengguna dapat mengontrol kipas exhaust secara **manual** melalui dashboard, atau mengaktifkan mode **otomatis** di mana ESP32 akan mengontrol kipas berdasarkan ambang batas sensor.

Proyek ini dirancang dengan arsitektur **modular dan scalable** — mulai dari komunikasi non-blocking di firmware, buffer agregasi data di backend, hingga update real-time via WebSocket di frontend.

---

## 🏗️ Arsitektur Sistem

```
┌───────────────────────────────────────────────────────────────┐
│                         HARDWARE LAYER                        │
│                                                               │
│  [MQ-135]──┐                                                  │
│  [DHT22]───┤──► ESP32 ──────────────────► [Relay → Fan DC]   │
│  [Buzzer]◄─┘                                                  │
│                                                               │
└──────────────────────────┬────────────────────────────────────┘
                           │ MQTT (WiFi)
                           ▼
┌──────────────────────────────────────────────────────────────-┐
│                      COMMUNICATION LAYER                      │
│                   Mosquitto MQTT Broker                       │
│                 Topics: data / status / command               │
└──────────────────────────┬────────────────────────────────────┘
                           │ MQTT Subscribe/Publish
                           ▼
┌──────────────────────────────────────────────────────────────-┐
│                        BACKEND LAYER                          │
│               Node.js + Express.js Server                     │
│                                                               │
│  ┌─────────────┐   ┌───────────────┐   ┌──────────────────┐  │
│  │ MQTT Client │──►│  Data Buffer  │──►│  MySQL Database  │  │
│  │  (mqtt.js)  │   │ (60s Aggreg.) │   │  (Telemetries)   │  │
│  └──────┬──────┘   └───────────────┘   └──────────────────┘  │
│         │                                                     │
│         ▼                                                     │
│  ┌────────────────┐     ┌─────────────────────────────────┐  │
│  │ WebSocket Srv. │     │         REST API                 │  │
│  │   (ws + HTTP)  │     │  GET /telemetry | POST /control  │  │
│  └────────┬───────┘     └──────────────┬──────────────────┘  │
│           │                            │                      │
└───────────┼────────────────────────────┼──────────────────────┘
            │ WebSocket (real-time)      │ HTTP/REST
            ▼                            ▼
┌──────────────────────────────────────────────────────────────-┐
│                       FRONTEND LAYER                          │
│              React.js + Vite + Tailwind CSS                   │
│                                                               │
│  ┌──────────────┐  ┌────────────────┐  ┌──────────────────┐  │
│  │  Telemetry   │  │ Control Center │  │ Analytics Charts │  │
│  │    Cards     │  │ (Mode/Fan Btn) │  │    (Recharts)    │  │
│  └──────────────┘  └────────────────┘  └──────────────────┘  │
│  ┌────────────────────────────────────────────────────────┐   │
│  │              Event Logs (Real-time via WS)             │   │
│  └────────────────────────────────────────────────────────┘   │
└───────────────────────────────────────────────────────────────┘
```

---

## ✨ Fitur Utama

### 🔌 Firmware (ESP32)
- **Non-blocking architecture** — semua operasi (WiFi, MQTT, sensor) menggunakan `millis()` scheduler, tidak ada `delay()` blocking
- **Auto-reconnect** WiFi & MQTT setiap 10 detik jika koneksi terputus
- **MQTT LWT (Last Will & Testament)** — ESP32 otomatis mengirim status `offline` jika koneksi tiba-tiba putus
- **Kalkulasi CO₂ PPM** menggunakan library `MQUnifiedsensor` dengan kalibrasi R0 otomatis saat boot
- **Mode MANUAL & AUTO** yang dapat diubah dari dashboard
- **Hysteresis control** pada mode AUTO untuk mencegah relay chattering
- **Buzzer alert** non-blocking (bip setiap 2 detik) jika kualitas udara melewati ambang batas

### ⚙️ Backend (Node.js)
- **MQTT Bridge** — subscribe ke semua data sensor dan meneruskannya ke frontend via WebSocket
- **Data Aggregation Buffer** — data sensor masuk setiap 5 detik di-buffer, lalu dirata-rata dan disimpan ke database setiap 60 detik (mengurangi beban tulis ke DB)
- **State Sync saat boot** — saat ESP32 online, backend langsung mengirim state mode terakhir agar ESP32 tersinkronisasi
- **REST API** untuk query data historis dan mengirim perintah kontrol
- **WebSocket Server** untuk push notifikasi real-time ke semua klien yang terhubung

### 🖥️ Frontend (React.js)
- **Real-time dashboard** diperbarui otomatis via WebSocket tanpa polling
- **Telemetry cards** dengan indikator warna (merah jika CO₂ > 800 ppm)
- **Control Center** dengan toggle mode MANUAL/AUTO dan tombol kontrol kipas
- **Analytics chart** dengan filter rentang waktu (1 Jam, 24 Jam, 7 Hari) menggunakan Recharts
- **Event Logs** untuk riwayat aktivitas sistem secara real-time
- **Dark/Light Mode** toggle
- **Connection status banner** — banner error merah muncul otomatis jika WebSocket terputus

---

## 🛠️ Tech Stack

| Layer | Teknologi |
|---|---|
| **Firmware** | C++ (Arduino Framework), PlatformIO |
| **Komunikasi** | MQTT (Mosquitto), WebSocket |
| **Backend** | Node.js, Express.js, mqtt.js, ws |
| **Database** | MySQL |
| **Frontend** | React 19, Vite, Tailwind CSS v3, Recharts |
| **Hardware** | ESP32, MQ-135, DHT22, Relay, Buzzer |

---

## 🔧 Hardware

| Komponen | Pin ESP32 | Fungsi |
|---|---|---|
| Sensor MQ-135 | GPIO 34 (ADC) | Membaca kadar gas & CO₂ |
| Sensor DHT22 | GPIO 23 | Membaca suhu & kelembapan |
| Buzzer | GPIO 17 | Alert kualitas udara buruk |
| Relay (Active HIGH) | GPIO 16 | Mengontrol Motor DC (Exhaust Fan) |
| Motor DC Fan 5V | via Relay | Kipas exhaust |

---

## 📁 Struktur Proyek

```
fullstack-air-quality-monitoring/
│
├── firmware/                    # ESP32 Firmware (PlatformIO)
│   ├── src/
│   │   └── main.cpp             # Logika utama firmware
│   ├── include/
│   │   ├── config.h             # Parameter sistem (threshold, interval, pin)
│   │   └── secrets.h            # Kredensial WiFi & MQTT (tidak di-commit)
│   └── platformio.ini           # Konfigurasi PlatformIO & dependencies
│
├── backend/                     # Node.js REST API + MQTT Bridge + WebSocket
│   ├── src/
│   │   ├── config/              # Konfigurasi DB & environment
│   │   ├── mqtt/                # MQTT client & message handler
│   │   ├── routes/              # Express API routes
│   │   ├── buffer/              # Data aggregation buffer
│   │   ├── websocket/           # WebSocket server & broadcaster
│   │   └── middleware/          # Express middleware
│   ├── schema.sql               # Skema database MySQL
│   ├── server.js                # Entry point server
│   ├── .env.example             # Template environment variables
│   └── package.json
│
├── frontend/                    # React.js Dashboard
│   ├── src/
│   │   ├── components/
│   │   │   ├── Header.jsx       # Status koneksi & pengaturan tema
│   │   │   ├── TelemetryCards.jsx # Kartu data sensor
│   │   │   ├── ControlCenter.jsx  # Tombol kontrol mode & kipas
│   │   │   ├── AnalyticsCharts.jsx # Grafik data historis
│   │   │   └── EventLogs.jsx    # Log aktivitas real-time
│   │   ├── hooks/               # Custom React hooks (useWebSocket, dll.)
│   │   ├── api/                 # Fungsi pemanggil REST API
│   │   └── App.jsx
│   ├── .env.example
│   └── package.json
│
├── RangkaianHardware.fzz        # Skema rangkaian Fritzing
├── PROJECT_SPEC.md              # Spesifikasi teknis proyek
└── .gitignore
```

---

## 🚀 Cara Menjalankan

### 1. Prasyarat

Pastikan sudah terinstal:
- [Node.js](https://nodejs.org/) v18+
- [MySQL](https://www.mysql.com/) Server
- [Mosquitto MQTT Broker](https://mosquitto.org/)
- [PlatformIO IDE](https://platformio.org/) (untuk upload firmware)

### 2. Konfigurasi Firmware (ESP32)

**a. Buat file `firmware/include/secrets.h`:**

```cpp
#pragma once

// Kredensial WiFi
#define WIFI_SSID     "NamaWiFiAnda"
#define WIFI_PASSWORD "PasswordWiFiAnda"

// Kredensial MQTT Broker
#define MQTT_BROKER   "192.168.x.x"  // IP PC/server Anda
#define MQTT_PORT     1883
#define MQTT_USER     ""              // Kosongkan jika tidak ada autentikasi
#define MQTT_PASSWORD ""
```

> ⚠️ **File `secrets.h` sudah masuk `.gitignore`. Jangan pernah commit file ini ke repositori publik.**

**b. Upload Firmware:**

```bash
# Build dan upload menggunakan PlatformIO CLI
cd firmware
pio run --target upload

# Monitor serial output
pio device monitor
```

### 3. Setup Backend

```bash
cd backend

# Install dependencies
npm install

# Salin dan isi file environment
cp .env.example .env
nano .env  # Isi DB_PASSWORD, MQTT_BROKER_URL, dll.

# Inisialisasi database (jalankan sekali)
mysql -u root -p < schema.sql

# Jalankan server (development mode)
npm run dev
```

**Isi `.env` dengan nilai yang sesuai:**

```env
PORT=3001
DB_HOST=localhost
DB_PORT=3306
DB_USER=root
DB_PASSWORD=password_mysql_anda
DB_NAME=air_quality_db
MQTT_BROKER_URL=mqtt://localhost:1883
CORS_ORIGIN=http://localhost:5173
```

### 4. Setup Frontend

```bash
cd frontend

# Install dependencies
npm install

# Salin dan isi file environment
cp .env.example .env

# Jalankan development server
npm run dev
```

**Isi `frontend/.env`:**

```env
VITE_API_URL=http://localhost:3001
VITE_WS_URL=ws://localhost:3001
```

Dashboard akan berjalan di **http://localhost:5173** 🎉

---

## 📡 REST API Reference

Base URL: `http://localhost:3001`

| Method | Endpoint | Deskripsi |
|--------|----------|-----------|
| `GET` | `/api/telemetry/latest` | Ambil data sensor terbaru untuk kartu info |
| `GET` | `/api/telemetry/history?range=1h\|24h\|7d` | Ambil data historis untuk chart |
| `GET` | `/api/logs` | Ambil 20 log aktivitas terbaru |
| `POST` | `/api/control` | Kirim perintah ke ESP32 |

**Contoh Request - Kirim Perintah:**

```bash
# Ganti mode ke AUTO
curl -X POST http://localhost:3001/api/control \
  -H "Content-Type: application/json" \
  -d '{"deviceId": "esp32-01", "mode": "AUTO"}'

# Nyalakan kipas (mode MANUAL)
curl -X POST http://localhost:3001/api/control \
  -H "Content-Type: application/json" \
  -d '{"deviceId": "esp32-01", "mode": "MANUAL", "fan": "ON"}'
```

---

## 📨 MQTT Topics

| Topic | Direction | Payload | Keterangan |
|-------|-----------|---------|------------|
| `air-monitor/esp32-01/data` | ESP32 → Backend | `{"deviceId","temperature","humidity","co2Ppm","fanStatus","mode"}` | Data sensor, dikirim tiap 5 detik |
| `air-monitor/esp32-01/status` | ESP32 → Backend | `"online"` / `"offline"` | Status koneksi perangkat (retained) |
| `air-monitor/esp32-01/command` | Backend → ESP32 | `{"mode":"MANUAL"/"AUTO","fan":"ON"/"OFF"}` | Perintah kontrol dari dashboard |

---

## 🗄️ Database Schema

```sql
-- Menyimpan state & metadata perangkat
CREATE TABLE devices (
  id         VARCHAR(50)  PRIMARY KEY,
  name       VARCHAR(100) NOT NULL DEFAULT 'ESP32 Air Monitor',
  mode       VARCHAR(10)  NOT NULL DEFAULT 'MANUAL',
  status     VARCHAR(10)  NOT NULL DEFAULT 'offline',
  updated_at TIMESTAMP    ON UPDATE CURRENT_TIMESTAMP
);

-- Menyimpan data sensor rata-rata per menit
CREATE TABLE telemetries (
  id          INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  device_id   VARCHAR(50) NOT NULL,
  temperature FLOAT       NOT NULL,
  humidity    FLOAT       NOT NULL,
  co2_ppm     FLOAT       NOT NULL,
  fan_status  BOOLEAN     NOT NULL DEFAULT FALSE,
  created_at  TIMESTAMP   NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_device_time (device_id, created_at)  -- Composite index untuk query cepat
);

-- Menyimpan log setiap perubahan status kipas/mode
CREATE TABLE activity_logs (
  id         INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  device_id  VARCHAR(50) NOT NULL,
  message    TEXT        NOT NULL,
  created_at TIMESTAMP   NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_device_time (device_id, created_at)
);
```

---

## 🗺️ Rencana Pengembangan

- [ ] **Sistem Autentikasi** — Implementasi login & registrasi pengguna (JWT)
- [ ] **Multi-Device Support** — Dashboard yang mendukung lebih dari satu ESP32
- [ ] **Notifikasi Push** — Kirim alert ke browser/email jika kualitas udara berbahaya
- [ ] **Ekspor Data** — Fitur unduh data historis dalam format CSV/Excel
- [ ] **Mobile App** — Antarmuka React Native untuk monitoring dari smartphone

---

## 📄 Lisensi

Proyek ini dilisensikan di bawah [MIT License](LICENSE).

---

<p align="center">
  Dibuat dengan ❤️ oleh <a href="https://github.com/ridwan-saputra">Ridwan Saputra</a>
</p>
