// =========================================
// main.cpp
// Air Quality Monitor & Fan Controller
// Hardware: ESP32 + MQ-135 + DHT22 + Relay + Buzzer
// Protocol: MQTT (PubSubClient) + ArduinoJson
// =========================================
#include <Arduino.h>
#include <WiFi.h>
#include <PubSubClient.h>
#include <DHT.h>
#include <ArduinoJson.h>
#include <MQUnifiedsensor.h>

// Kredensial (TIDAK di-commit ke git)
#include "secrets.h"
// Parameter dinamis sistem
#include "config.h"

// =========================================
// STATE GLOBAL
// =========================================

// --- Mode Operasi ---
enum OperationMode { MODE_MANUAL, MODE_AUTO };
OperationMode currentMode = MODE_MANUAL;

// --- Status Kipas ---
bool fanOn = false;

// --- Data Sensor Terakhir ---
float lastTemperature = 0.0f;
float lastHumidity    = 0.0f;
float lastCo2Ppm      = 0.0f;  // Estimasi CO2 dalam PPM
bool  sensorDataValid = false;  // Flag validitas pembacaan DHT

// =========================================
// TIMER millis() - Non-blocking scheduling
// =========================================
unsigned long lastSensorReadTime  = 0;
unsigned long lastReconnectTime   = 0;
unsigned long lastBuzzerBeepTime  = 0;
bool          buzzerBeepState     = false; // Tracking state buzzer ON/OFF untuk bip

// =========================================
// OBJEK LIBRARY
// =========================================
MQUnifiedsensor MQ135(MQ135_BOARD, MQ135_VOLTAGE_RES, MQ135_ADC_BITS, PIN_MQ135, "MQ-135");
WiFiClient   wifiClient;
PubSubClient mqttClient(wifiClient);
DHT          dht(PIN_DHT22, DHT_TYPE);

// =========================================
// DEKLARASI FUNGSI
// =========================================
void setupWiFi();
void ensureConnected();
void connectWiFi();
void connectMQTT();
void mqttCallback(char* topic, byte* payload, unsigned int length);
void publishSensorData();
void handleAutoMode();
void handleBuzzer();
void setFan(bool state);
void publishStatus(const char* status);

// =========================================
// SETUP
// =========================================
void setup() {
    Serial.begin(115200);
    Serial.println(F("\n[BOOT] Air Quality Monitor Starting..."));

    // Inisialisasi pin hardware
    pinMode(PIN_RELAY,  OUTPUT);
    pinMode(PIN_BUZZER, OUTPUT);
    digitalWrite(PIN_RELAY,  LOW);  // Pastikan relay OFF saat boot
    digitalWrite(PIN_BUZZER, LOW);  // Pastikan buzzer mati saat boot

    // Inisialisasi sensor DHT22
    dht.begin();

    // -----------------------------------------------
    // Inisialisasi & Kalibrasi MQ-135 (MQUnifiedsensor)
    // -----------------------------------------------
    MQ135.setRegressionMethod(1); // PPM = A * (Rs/R0)^B
    MQ135.setA(MQ135_A);
    MQ135.setB(MQ135_B);
    MQ135.setRL(MQ135_RLOAD);
    MQ135.init();

    Serial.print(F("[MQ135] Kalibrasi dimulai"));
    float calcR0 = 0;
    for (int i = 1; i <= 10; i++) {
        MQ135.update();
        calcR0 += MQ135.calibrate(MQ135_RATIO_CLEAN_AIR);
        Serial.print(".");
        delay(200);
    }
    MQ135.setR0(calcR0 / 10);
    Serial.println(F(" Selesai!"));

    if (isinf(calcR0)) {
        Serial.println(F("[MQ135] PERINGATAN: R0 tak terhingga! Cek koneksi (Open Circuit).")); 
        while (1);
    }
    if (calcR0 == 0) {
        Serial.println(F("[MQ135] PERINGATAN: R0 nol! Cek koneksi (Short Circuit)."));
        while (1);
    }
    Serial.printf("[MQ135] R0 = %.2f\n", calcR0 / 10);

    // Setup WiFi & MQTT
    mqttClient.setServer(MQTT_BROKER, MQTT_PORT);
    mqttClient.setCallback(mqttCallback);
    mqttClient.setBufferSize(512); // Buffer untuk JSON payload

    setupWiFi();
    Serial.println(F("[BOOT] Setup complete."));
}

// =========================================
// LOOP UTAMA
// =========================================
void loop() {
    // Pastikan koneksi WiFi & MQTT selalu terjaga (non-blocking)
    ensureConnected();

    // Proses pesan MQTT yang masuk
    if (mqttClient.connected()) {
        mqttClient.loop();
    }

    unsigned long now = millis();

    // --- Task: Baca Sensor & Publish Data (setiap INTERVAL_SENSOR_READ) ---
    if (now - lastSensorReadTime >= INTERVAL_SENSOR_READ) {
        lastSensorReadTime = now;

        // Baca DHT22
        float temp = dht.readTemperature();
        float hum  = dht.readHumidity();

        // Validasi data DHT22
        if (isnan(temp) || isnan(hum)) {
            Serial.println(F("[SENSOR] WARNING: DHT22 read failed (NaN). Skipping publish & AUTO logic."));
            sensorDataValid = false;
        } else {
            lastTemperature = temp;
            lastHumidity    = hum;

            // Baca & hitung PPM CO2 dari MQ-135
            MQ135.update();
            float rawPpm   = MQ135.readSensor(); // PPM relatif
            lastCo2Ppm     = rawPpm + MQ135_CO2_OFFSET; // Tambah baseline ~400 PPM

            sensorDataValid = true;

            Serial.printf("[SENSOR] Temp: %.1f°C | Hum: %.1f%% | CO2: %.1f PPM | Fan: %s | Mode: %s\n",
                lastTemperature, lastHumidity, lastCo2Ppm,
                fanOn ? "ON" : "OFF",
                currentMode == MODE_AUTO ? "AUTO" : "MANUAL"
            );

            // Jalankan logika AUTO hanya jika data valid
            if (currentMode == MODE_AUTO) {
                handleAutoMode();
            }

            // Publish data ke MQTT
            publishSensorData();
        }
    }

    // --- Task: Handle Buzzer (bip setiap INTERVAL_BUZZER_BEEP jika AQI buruk) ---
    handleBuzzer();
}

// =========================================
// KONEKSI WIFI
// =========================================

/**
 * Setup awal WiFi saat boot.
 * Tidak menggunakan while loop blocking.
 */
void setupWiFi() {
    Serial.printf("[WiFi] Connecting to SSID: %s\n", WIFI_SSID);
    WiFi.mode(WIFI_STA);
    WiFi.begin(WIFI_SSID, WIFI_PASSWORD);
}

/**
 * Coba reconnect WiFi (non-blocking).
 * Dipanggil dari ensureConnected().
 */
void connectWiFi() {
    if (WiFi.status() == WL_CONNECTED) return;

    Serial.println(F("[WiFi] Attempting reconnect..."));
    WiFi.disconnect();
    WiFi.begin(WIFI_SSID, WIFI_PASSWORD);
    // Tidak menunggu; hasil diperiksa di iterasi loop berikutnya
}

// =========================================
// KONEKSI MQTT
// =========================================

/**
 * Coba koneksi ke MQTT broker dengan LWT.
 * Dipanggil dari ensureConnected().
 */
void connectMQTT() {
    if (mqttClient.connected()) return;

    Serial.printf("[MQTT] Connecting to broker %s:%d ...\n", MQTT_BROKER, MQTT_PORT);

    // Konfigurasi Last Will and Testament (LWT)
    bool connected = mqttClient.connect(
        DEVICE_ID,
        (strlen(MQTT_USER) > 0)     ? MQTT_USER     : nullptr,
        (strlen(MQTT_PASSWORD) > 0) ? MQTT_PASSWORD : nullptr,
        TOPIC_STATUS,   // LWT topic
        1,              // LWT QoS
        true,           // LWT retain
        "offline"       // LWT payload
    );

    if (connected) {
        Serial.println(F("[MQTT] Connected!"));

        // Publish status "online" dengan retain
        publishStatus("online");

        // Subscribe ke topik command
        mqttClient.subscribe(TOPIC_COMMAND);
        Serial.printf("[MQTT] Subscribed to: %s\n", TOPIC_COMMAND);
    } else {
        Serial.printf("[MQTT] Connection failed, rc=%d. Will retry in %d ms.\n",
            mqttClient.state(), INTERVAL_RECONNECT);
    }
}

/**
 * Menjaga koneksi WiFi & MQTT tetap aktif.
 * Dipanggil setiap loop, non-blocking dengan millis().
 */
void ensureConnected() {
    unsigned long now = millis();

    // Periksa apakah sudah waktunya mencoba reconnect
    if (now - lastReconnectTime < INTERVAL_RECONNECT) {
        // Jika WiFi & MQTT sudah terhubung, tidak perlu menunggu interval
        if (WiFi.status() == WL_CONNECTED && mqttClient.connected()) return;
        // Jika belum terhubung tapi belum waktunya, skip
        if (!(WiFi.status() == WL_CONNECTED && !mqttClient.connected())) return;
    }

    lastReconnectTime = now;

    if (WiFi.status() != WL_CONNECTED) {
        connectWiFi();
        return; // Tunggu siklus berikutnya untuk cek hasil
    }

    if (!mqttClient.connected()) {
        connectMQTT();
    }
}

// =========================================
// CALLBACK MQTT (Perintah dari Backend)
// =========================================

/**
 * Handler pesan MQTT masuk.
 * Topic: air-monitor/esp32-01/command
 * Payload: { "mode": "MANUAL"/"AUTO", "fan": "ON"/"OFF" }
 */
void mqttCallback(char* topic, byte* payload, unsigned int length) {
    Serial.printf("[MQTT] Message received on topic: %s\n", topic);

    // Parse JSON payload
    JsonDocument doc;
    DeserializationError error = deserializeJson(doc, payload, length);

    if (error) {
        Serial.printf("[MQTT] JSON parse error: %s\n", error.c_str());
        return;
    }

    // --- Proses perubahan Mode ---
    if (doc["mode"].is<const char*>()) {
        const char* modeStr = doc["mode"];
        if (strcmp(modeStr, "AUTO") == 0) {
            currentMode = MODE_AUTO;
            Serial.println(F("[CTRL] Mode changed to: AUTO"));
        } else if (strcmp(modeStr, "MANUAL") == 0) {
            currentMode = MODE_MANUAL;
            Serial.println(F("[CTRL] Mode changed to: MANUAL"));
        }
    }

    // --- Proses perintah Fan (hanya berlaku di MANUAL mode) ---
    if (currentMode == MODE_MANUAL && doc["fan"].is<const char*>()) {
        const char* fanStr = doc["fan"];
        if (strcmp(fanStr, "ON") == 0) {
            setFan(true);
        } else if (strcmp(fanStr, "OFF") == 0) {
            setFan(false);
        }
    }
}

// =========================================
// LOGIKA AUTO MODE
// =========================================

/**
 * Kontrol relay berdasarkan data sensor dengan Hysteresis.
 * Hysteresis mencegah relay chattering (switching cepat berulang).
 *
 * Fan ON  jika: Suhu > TEMP_FAN_ON  OR  CO2 PPM > AQI_FAN_ON
 * Fan OFF jika: Suhu < TEMP_FAN_OFF AND  CO2 PPM < AQI_FAN_OFF
 */
void handleAutoMode() {
    bool shouldTurnOn  = (lastTemperature > TEMP_FAN_ON)  || (lastCo2Ppm > AQI_FAN_ON);
    bool shouldTurnOff = (lastTemperature < TEMP_FAN_OFF) && (lastCo2Ppm < AQI_FAN_OFF);

    if (!fanOn && shouldTurnOn) {
        setFan(true);
        Serial.println(F("[AUTO] Threshold exceeded -> Fan ON"));
    } else if (fanOn && shouldTurnOff) {
        setFan(false);
        Serial.println(F("[AUTO] Back to safe range -> Fan OFF"));
    }
}

// =========================================
// KONTROL HARDWARE
// =========================================

/**
 * Set status relay kipas.
 * @param state true = ON, false = OFF
 */
void setFan(bool state) {
    fanOn = state;
    digitalWrite(PIN_RELAY, state ? HIGH : LOW);
    Serial.printf("[RELAY] Fan set to: %s\n", state ? "ON" : "OFF");
}

/**
 * Handle buzzer dengan pola bip non-blocking.
 * Buzzer aktif (bip) jika CO2 PPM melebihi threshold.
 */
void handleBuzzer() {
    bool aqiBad = sensorDataValid && (lastCo2Ppm > AQI_BUZZER_THRESHOLD);

    if (!aqiBad) {
        // AQI aman, pastikan buzzer mati
        if (buzzerBeepState) {
            digitalWrite(PIN_BUZZER, LOW);
            buzzerBeepState = false;
        }
        return;
    }

    // AQI buruk, buat pola bip setiap INTERVAL_BUZZER_BEEP
    unsigned long now = millis();
    if (now - lastBuzzerBeepTime >= INTERVAL_BUZZER_BEEP) {
        lastBuzzerBeepTime = now;
        buzzerBeepState    = !buzzerBeepState; // Toggle
        digitalWrite(PIN_BUZZER, buzzerBeepState ? HIGH : LOW);
    }
}

// =========================================
// PUBLISH DATA
// =========================================

/**
 * Publish data sensor ke MQTT dalam format JSON.
 * Topic: air-monitor/esp32-01/data
 */
void publishSensorData() {
    if (!mqttClient.connected()) {
        Serial.println(F("[MQTT] Not connected, skipping publish."));
        return;
    }

    // Buat JSON dokumen
    JsonDocument doc;
    doc["deviceId"]    = DEVICE_ID;
    doc["temperature"] = serialized(String(lastTemperature, 1));
    doc["humidity"]    = serialized(String(lastHumidity, 1));
    doc["co2Ppm"]      = serialized(String(lastCo2Ppm, 1)); // PPM terkalkulasi (bukan raw ADC)
    doc["fanStatus"]   = fanOn;
    doc["mode"]        = (currentMode == MODE_AUTO) ? "AUTO" : "MANUAL";

    // Serialize ke buffer
    char buffer[256];
    size_t len = serializeJson(doc, buffer, sizeof(buffer));

    bool success = mqttClient.publish(TOPIC_DATA, buffer, false);
    if (!success) {
        Serial.println(F("[MQTT] Publish failed!"));
    }
}

/**
 * Publish status perangkat ke MQTT (retained).
 * @param status "online" atau "offline"
 */
void publishStatus(const char* status) {
    mqttClient.publish(TOPIC_STATUS, status, true); // retain = true
    Serial.printf("[MQTT] Status published: %s\n", status);
}
