SPESIFIKASI SISTEM PEMANTAU KUALITAS UDARA & PENGONTROL KIPAS (V2)
TECH STACK & HARDWARE
Hardware: ESP32, Sensor MQ-135 (Pin 34), Sensor DHT22 (Pin 23), Buzzer (Pin 17), Relay (Pin 16) ACTIVE HIGH, Motor DC 5V (Exhaust Fan).

Firmware: C++ (PlatformIO di VScode, Framework Arduino).

Komunikasi: MQTT (Mosquitto Broker) & WebSockets.

Backend: Node.js, Express.js, MQTT.js client.

Database: MySQL.

Frontend: React.js (Vite + Tailwind CSS + Recharts).

SPESIFIKASI PER MODUL

DI MASA DEPAN SAYA AKAN MENAMBAHKAN FITUR LOGIN DAN REGISTRASI JADI BUATKAN ARSITEKTUR YANG NANTINYA MUDAH DI KEMBABANGKAN.

1. ESP32 (Firmware)

Koneksi: Auto-reconnect WiFi & MQTT menggunakan logika non-blocking (millis()) setiap 10 detik jika terputus.

MQTT LWT (Last Will and Testament): Topic air-monitor/esp32-01/status dengan payload "offline" (retain: true). Saat terhubung, publish payload "online" (retain: true).

Validasi Sensor: * DHT22: Gunakan validasi isnan(). Jika NaN, abaikan logika kontrol AUTO untuk siklus tersebut dan jangan publish data.

MQ-135: Menggunakan pembacaan Raw ADC (0-4095) untuk iterasi awal, bukan PPM.
SIAPKAN TEMPAT UNTUK KALIBRASI SENSOR MQ135 JIKA SUATU SAAT DI BUTUHKAN.

Publish Data (JSON): Dikirim setiap 5 detik ke Topic air-monitor/esp32-01/data.

Format: { "deviceId": "esp32-01", "temperature": 29.5, "humidity": 75, "airQualityRaw": 450, "fanStatus": false, "mode": "MANUAL" }

Topic Subscribe: air-monitor/esp32-01/command (Payload: { "mode": "MANUAL"/"AUTO", "fan": "ON"/"OFF" }).

Logika Mode MANUAL: Relay hanya merespons perintah MQTT. Sensor tetap membaca dan mengirim data.

Logika Mode AUTO (Non-blocking millis()):

Kipas ON jika: (Suhu > 30°C) OR (MQ135_Raw > 800)

Kipas OFF jika: (Suhu < 28°C) AND (MQ135_Raw < 600)

Jika MQ135_Raw > 800, Buzzer berbunyi bip pendek setiap 2 detik.

2. Node.js Backend

MQTT Client: Subscribe ke air-monitor/+/data dan air-monitor/+/status.

Sinkronisasi State: Saat menerima payload "online" dari topik status, query database untuk state mode terakhir. Publish state tersebut ke topik command dengan opsi retain: true agar ESP32 langsung tersinkronisasi saat subscribe.

Database Worker (Data Aggregation Buffer): * Buat variabel array buffer di dalam memori Node.js.

Data masuk per 5 detik disiarkan ke WebSocket dan dimasukkan ke buffer.

Gunakan setInterval() setiap 60 detik untuk menghitung nilai rata-rata dari buffer, lakukan INSERT ke tabel telemetries, lalu kosongkan buffer.

Perubahan status kipas/mode langsung di-INSERT ke tabel activity_logs.

WebSocket Server: Broadcast data MQTT baru ke Frontend secara real-time.

REST API Endpoint:

GET /api/telemetry/latest -> Data terakhir untuk kartu informasi.

GET /api/telemetry/history?range=1h|24h|7d -> Data historis untuk chart.

GET /api/logs -> 20 log aktivitas terbaru.

POST /api/control -> Mengirim perintah ke ESP32.

3. MySQL Database Schema

Tabel devices: id VARCHAR, name VARCHAR, mode VARCHAR, status VARCHAR, updated_at TIMESTAMP.

Tabel telemetries: id INT AUTO_INCREMENT, device_id VARCHAR, temperature FLOAT, humidity FLOAT, air_quality_raw INT, fan_status BOOLEAN, created_at TIMESTAMP.

Catatan: Gunakan Composite Index pada kolom device_id dan created_at.

Tabel activity_logs: id INT AUTO_INCREMENT, device_id VARCHAR, message TEXT, created_at TIMESTAMP.

4. React.js Frontend

Tema UI: Tampilan default HARUS dalam Light Mode.

Judul: Dashboard Kualitas Udara dan Kontrol Fan.

Global Header: Menampilkan status koneksi (Online/Offline). Jika WebSocket terputus, munculkan banner error merah, ada button gear untuk pengaturan yang saat di klik ada pilihan untuk ubah tema jadi dark mode atau light mode, hapus data.

Telemetry Cards: Menampilkan Suhu, Kelembapan, dan nilai MQ-135 (dalam Raw ADC). Warna background card MQ-135 berubah menjadi merah jika nilai melebihi 800.

Control Center:

Dropdown/Toggle pemilih mode: MANUAL / AUTO (default: MANUAL).

Tombol Toggle Kipas: FAN ON / OFF (Otomatis disabled jika mode AUTO).

Analytics Section: Line Chart untuk tren suhu dan kualitas udara. Opsi filter waktu: 1 Jam, 24 Jam, 7 Hari.

Event Logs: Tabel berisi riwayat aktivitas dari activity_logs yang diperbarui secara real-time via WebSocket.
