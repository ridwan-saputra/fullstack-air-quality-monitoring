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
// [MODIFIED FOR DEMO]: Dipercepat agar UI dan aktuator ESP32 dapat bereaksi super cepat.
#define INTERVAL_SENSOR_READ   500    // Baca & publish sensor setiap 0.5 detik (sebelumnya 5 detik)
#define INTERVAL_RECONNECT     10000  // Coba reconnect WiFi/MQTT setiap 10 detik
// [MODIFIED FOR DEMO]: Interval peringatan bunyi bip buzzer dipercepat.
#define INTERVAL_BUZZER_BEEP   500    // Interval bip buzzer saat kualitas buruk (sebelumnya 2 detik)

// --- Threshold AUTO Mode ---
#define TEMP_FAN_ON            30.0f   // Kipas ON jika suhu > nilai ini (°C)
#define TEMP_FAN_OFF           28.0f   // Kipas OFF jika suhu < nilai ini (°C) [Hysteresis]
#define AQI_FAN_ON             1000.0f // Kipas ON jika CO2 > nilai ini (PPM)
#define AQI_FAN_OFF            800.0f  // Kipas OFF jika CO2 < nilai ini (PPM) [Hysteresis]
#define AQI_BUZZER_THRESHOLD   1000.0f // Buzzer aktif jika CO2 > nilai ini (PPM)

// =========================================
// [KALIBRASI MQ-135 — MQUnifiedsensor]
// Parameter dari proses kalibrasi aktual.
// Referensi: datasheet MQ-135 & library
// =========================================
#define MQ135_BOARD           "ESP-32"
#define MQ135_VOLTAGE_RES     4.95f   // Tegangan resolusi (hasil kompensasi voltage divider)
#define MQ135_ADC_BITS        12      // ADC ESP32 12-bit
#define MQ135_RLOAD           1.0f    // RL = 1.0 kOhm (resistor SMD '102')
#define MQ135_RATIO_CLEAN_AIR 3.6f   // Rs/R0 di udara bersih untuk MQ-135
// Koefisien regresi eksponensial CO2: PPM = A * (Rs/R0)^B
#define MQ135_A               110.47f
#define MQ135_B               -2.862f
// Offset standar CO2 atmosfer (~400 PPM) karena MQ-135 bukan sensor NDIR
#define MQ135_CO2_OFFSET      400.0f
