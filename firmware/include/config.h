// =========================================
// config.h
// Parameter dinamis sistem - edit di sini
// tanpa menyentuh logika utama
// =========================================
#pragma once

// --- Identitas Perangkat ---
#define DEVICE_ID     "esp32-01"

// --- Pin Mapping ---
#define PIN_MQ135     34   // ADC input (GPIO34)
#define PIN_DHT22     23   // DHT22 data pin
#define PIN_RELAY     16   // Relay ACTIVE HIGH
#define PIN_BUZZER    17   // Buzzer aktif

// --- Tipe Sensor DHT ---
#define DHT_TYPE      DHT22

// --- MQTT Topics ---
#define TOPIC_DATA    "air-monitor/" DEVICE_ID "/data"
#define TOPIC_STATUS  "air-monitor/" DEVICE_ID "/status"
#define TOPIC_COMMAND "air-monitor/" DEVICE_ID "/command"

// --- Interval Waktu (ms) ---
#define INTERVAL_SENSOR_READ   5000   // Baca & publish sensor setiap 5 detik
#define INTERVAL_RECONNECT     10000  // Coba reconnect WiFi/MQTT setiap 10 detik
#define INTERVAL_BUZZER_BEEP   2000   // Interval bip buzzer saat kualitas buruk

// --- Threshold AUTO Mode ---
#define TEMP_FAN_ON            30.0f  // Kipas ON jika suhu > nilai ini (°C)
#define TEMP_FAN_OFF           28.0f  // Kipas OFF jika suhu < nilai ini (°C) [Hysteresis]
#define AQI_FAN_ON             800    // Kipas ON jika MQ135 Raw > nilai ini
#define AQI_FAN_OFF            600    // Kipas OFF jika MQ135 Raw < nilai ini [Hysteresis]
#define AQI_BUZZER_THRESHOLD   800    // Buzzer aktif jika MQ135 Raw > nilai ini

// =========================================
// [KALIBRASI MQ-135]
// Aktifkan bagian ini jika ingin konversi
// Raw ADC ke PPM di masa mendatang.
// Referensi: datasheet MQ-135 & library
// =========================================
// #define MQ135_CALIBRATION_ENABLED
// #define MQ135_RZERO           76.63f  // Nilai R0 setelah kalibrasi
// #define MQ135_RLOAD           10.0f   // Nilai RL pada rangkaian (kOhm)
