-- =========================================
-- schema.sql
-- Skema Database MySQL untuk Air Quality Monitor
-- Jalankan sekali untuk inisialisasi database
-- =========================================

CREATE DATABASE IF NOT EXISTS air_quality_db
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE air_quality_db;

-- -------------------------
-- Tabel: devices
-- Menyimpan state & metadata setiap perangkat ESP32
-- -------------------------
CREATE TABLE IF NOT EXISTS devices (
  id         VARCHAR(50)  NOT NULL,
  name       VARCHAR(100) NOT NULL DEFAULT 'ESP32 Air Monitor',
  mode       VARCHAR(10)  NOT NULL DEFAULT 'MANUAL',   -- 'MANUAL' | 'AUTO'
  status     VARCHAR(10)  NOT NULL DEFAULT 'offline',  -- 'online' | 'offline'
  updated_at TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id)
) ENGINE=InnoDB;

-- -------------------------
-- Tabel: telemetries
-- Menyimpan data sensor rata-rata per menit (dari buffer agregasi)
-- -------------------------
CREATE TABLE IF NOT EXISTS telemetries (
  id              INT UNSIGNED AUTO_INCREMENT,
  device_id       VARCHAR(50) NOT NULL,
  temperature     FLOAT       NOT NULL,
  humidity        FLOAT       NOT NULL,
  air_quality_raw INT         NOT NULL,
  fan_status      BOOLEAN     NOT NULL DEFAULT FALSE,
  created_at      TIMESTAMP   NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  -- Composite Index untuk query berbasis device & rentang waktu
  INDEX idx_device_time (device_id, created_at)
) ENGINE=InnoDB;

-- -------------------------
-- Tabel: activity_logs
-- Menyimpan setiap perubahan status kipas/mode secara real-time
-- -------------------------
CREATE TABLE IF NOT EXISTS activity_logs (
  id         INT UNSIGNED AUTO_INCREMENT,
  device_id  VARCHAR(50) NOT NULL,
  message    TEXT        NOT NULL,
  created_at TIMESTAMP   NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  INDEX idx_device_time (device_id, created_at)
) ENGINE=InnoDB;
