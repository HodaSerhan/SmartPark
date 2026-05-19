-- ============================================================
-- SmartPark - מערכת ניהול חניה חכמה בעיר
-- לואי אסעד | מכללת עתיד ירכא | 2025-2026
-- ============================================================

CREATE DATABASE IF NOT EXISTS smart_parking CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE smart_parking;

-- ============================================================
-- 1. משתמשים (Users) - נהגים / מנהלים / רשות עירונית
-- ============================================================
CREATE TABLE IF NOT EXISTS users (
    id          INT AUTO_INCREMENT PRIMARY KEY,
    full_name   VARCHAR(100) NOT NULL,
    email       VARCHAR(100) NOT NULL UNIQUE,
    password    VARCHAR(255) NOT NULL,          -- bcrypt hash
    role        ENUM('driver','admin','city')   NOT NULL DEFAULT 'driver',
    phone       VARCHAR(20),
    is_active   BOOLEAN DEFAULT TRUE,
    created_at  TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at  TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

-- ============================================================
-- 2. אזורי חניה (Parking Zones)
-- ============================================================
CREATE TABLE IF NOT EXISTS parking_zones (
    id           INT AUTO_INCREMENT PRIMARY KEY,
    zone_name    VARCHAR(100) NOT NULL,
    zone_code    VARCHAR(10)  NOT NULL UNIQUE,
    location_lat DECIMAL(10,8),
    location_lng DECIMAL(11,8),
    zone_type    ENUM('standard','premium','disabled','electric') DEFAULT 'standard',
    hourly_rate  DECIMAL(8,2) DEFAULT 5.00,
    is_active    BOOLEAN DEFAULT TRUE,
    created_at   TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- ============================================================
-- 3. מקומות חניה (Parking Spots)
-- ============================================================
CREATE TABLE IF NOT EXISTS parking_spots (
    id           INT AUTO_INCREMENT PRIMARY KEY,
    zone_id      INT NOT NULL,
    spot_number  VARCHAR(20) NOT NULL,
    spot_type    ENUM('standard','premium','disabled','electric') DEFAULT 'standard',
    status       ENUM('available','occupied','reserved','maintenance') DEFAULT 'available',
    floor_level  INT DEFAULT 1,
    sensor_id    VARCHAR(50),
    location_lat DECIMAL(10,8),
    location_lng DECIMAL(11,8),
    last_updated TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (zone_id) REFERENCES parking_zones(id) ON DELETE CASCADE,
    UNIQUE KEY uq_spot (zone_id, spot_number)
);

-- ============================================================
-- 4. רכבים (Vehicles)
-- ============================================================
CREATE TABLE IF NOT EXISTS vehicles (
    id                INT AUTO_INCREMENT PRIMARY KEY,
    user_id           INT,
    license_plate     VARCHAR(20) NOT NULL UNIQUE,
    vehicle_type      ENUM('car','motorcycle','truck','electric') DEFAULT 'car',
    owner_name        VARCHAR(100),
    owner_phone       VARCHAR(20),
    owner_email       VARCHAR(100),
    is_registered     BOOLEAN DEFAULT FALSE,
    subscription_type ENUM('none','monthly','annual') DEFAULT 'none',
    subscription_expiry DATE,
    created_at        TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL
);

-- ============================================================
-- 5. פגישות חניה (Parking Sessions)
-- ============================================================
CREATE TABLE IF NOT EXISTS parking_sessions (
    id              INT AUTO_INCREMENT PRIMARY KEY,
    spot_id         INT NOT NULL,
    vehicle_id      INT,
    user_id         INT,
    license_plate   VARCHAR(20) NOT NULL,
    entry_time      TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    exit_time       TIMESTAMP NULL,
    reserved_until  TIMESTAMP NULL,           -- לשריון
    duration_minutes INT,
    amount_charged  DECIMAL(8,2) DEFAULT 0.00,
    payment_status  ENUM('pending','paid','waived') DEFAULT 'pending',
    payment_method  ENUM('cash','credit','app','subscription') DEFAULT 'cash',
    ticket_number   VARCHAR(50) UNIQUE,
    matched_by_algo BOOLEAN DEFAULT FALSE,    -- האם שובץ ע"י האלגוריתם
    algo_cost       DECIMAL(10,4),            -- עלות האלגוריתם
    FOREIGN KEY (spot_id)    REFERENCES parking_spots(id),
    FOREIGN KEY (vehicle_id) REFERENCES vehicles(id),
    FOREIGN KEY (user_id)    REFERENCES users(id)
);

-- ============================================================
-- 6. בקשות חניה (Parking Requests) - לאלגוריתם
-- ============================================================
CREATE TABLE IF NOT EXISTS parking_requests (
    id              INT AUTO_INCREMENT PRIMARY KEY,
    user_id         INT,
    license_plate   VARCHAR(20) NOT NULL,
    vehicle_type    ENUM('car','motorcycle','truck','electric') DEFAULT 'car',
    origin_lat      DECIMAL(10,8),
    origin_lng      DECIMAL(11,8),
    dest_lat        DECIMAL(10,8),
    dest_lng        DECIMAL(11,8),
    max_distance_m  INT DEFAULT 500,
    max_price       DECIMAL(8,2) DEFAULT 999,
    priority_alpha  DECIMAL(4,2) DEFAULT 0.5,   -- מרחק נסיעה
    priority_beta   DECIMAL(4,2) DEFAULT 0.3,   -- מחיר
    priority_gamma  DECIMAL(4,2) DEFAULT 0.2,   -- זמן הליכה
    status          ENUM('pending','matched','expired','cancelled') DEFAULT 'pending',
    assigned_spot_id INT,
    algo_cost       DECIMAL(10,4),
    created_at      TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id)          REFERENCES users(id),
    FOREIGN KEY (assigned_spot_id) REFERENCES parking_spots(id)
);

-- ============================================================
-- 7. הכנסות (Revenue)
-- ============================================================
CREATE TABLE IF NOT EXISTS revenue_records (
    id               INT AUTO_INCREMENT PRIMARY KEY,
    session_id       INT,
    zone_id          INT,
    amount           DECIMAL(8,2) NOT NULL,
    transaction_date DATE NOT NULL,
    transaction_time TIME NOT NULL,
    payment_method   ENUM('cash','credit','app','subscription') DEFAULT 'cash',
    FOREIGN KEY (session_id) REFERENCES parking_sessions(id),
    FOREIGN KEY (zone_id)    REFERENCES parking_zones(id)
);

-- ============================================================
-- 8. התראות (Alerts)
-- ============================================================
CREATE TABLE IF NOT EXISTS alerts (
    id           INT AUTO_INCREMENT PRIMARY KEY,
    alert_type   ENUM('overstay','sensor_error','full_zone','violation','maintenance') NOT NULL,
    spot_id      INT,
    zone_id      INT,
    message      TEXT,
    severity     ENUM('low','medium','high','critical') DEFAULT 'medium',
    is_resolved  BOOLEAN DEFAULT FALSE,
    created_at   TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    resolved_at  TIMESTAMP NULL,
    FOREIGN KEY (spot_id) REFERENCES parking_spots(id),
    FOREIGN KEY (zone_id) REFERENCES parking_zones(id)
);

-- ============================================================
-- TRIGGERS
-- ============================================================

DELIMITER $$

-- כשחניה מסתיימת — פנה את המקום אוטומטית
CREATE TRIGGER trg_free_spot_on_exit
AFTER UPDATE ON parking_sessions
FOR EACH ROW
BEGIN
    IF NEW.exit_time IS NOT NULL AND OLD.exit_time IS NULL THEN
        UPDATE parking_spots SET status = 'available' WHERE id = NEW.spot_id;
    END IF;
END$$

-- כשחניה נוצרת — סמן מקום כתפוס
CREATE TRIGGER trg_occupy_spot_on_entry
AFTER INSERT ON parking_sessions
FOR EACH ROW
BEGIN
    UPDATE parking_spots SET status = 'occupied' WHERE id = NEW.spot_id;
END$$

DELIMITER ;

-- ============================================================
-- נתוני דוגמה (Seed Data)
-- ============================================================

-- משתמשים (סיסמה: 123456 -> bcrypt hash)
INSERT INTO users (full_name, email, password, role, phone) VALUES
('לואי אסעד',      'admin@smartpark.com',  '$2b$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', 'admin',  '050-1111111'),
('דוד לוי',        'david@smartpark.com',  '$2b$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', 'driver', '050-2222222'),
('שרה כהן',        'sara@smartpark.com',   '$2b$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', 'driver', '050-3333333'),
('עיריית תל אביב', 'city@smartpark.com',   '$2b$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', 'city',   '03-9999999'),
('מוחמד עלי',      'mo@smartpark.com',     '$2b$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', 'driver', '050-4444444'),
('נועה שמיר',      'noa@smartpark.com',    '$2b$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', 'driver', '050-5555555');

-- אזורי חניה
INSERT INTO parking_zones (zone_name, zone_code, location_lat, location_lng, zone_type, hourly_rate) VALUES
('מגדלי עזריאלי',      'AZR', 32.0741, 34.7922, 'standard', 8.00),
('מרכז העיר',          'CTR', 32.0853, 34.7818, 'premium',  12.00),
('אזור נכים',          'DIS', 32.0800, 34.7850, 'disabled',  0.00),
('עמדות טעינה חשמלית', 'ELC', 32.0780, 34.7870, 'electric',  6.00),
('קניון רמת אביב',     'RAM', 32.1133, 34.8045, 'standard',  5.00);

-- מקומות חניה
INSERT INTO parking_spots (zone_id, spot_number, spot_type, status, floor_level, sensor_id, location_lat, location_lng) VALUES
(1,'A01','standard','occupied',   1,'SNS-A01',32.07410,34.79220),
(1,'A02','standard','available',  1,'SNS-A02',32.07415,34.79225),
(1,'A03','standard','occupied',   1,'SNS-A03',32.07420,34.79230),
(1,'A04','standard','available',  1,'SNS-A04',32.07425,34.79235),
(1,'A05','standard','reserved',   1,'SNS-A05',32.07430,34.79240),
(1,'A06','standard','occupied',   1,'SNS-A06',32.07435,34.79245),
(1,'A07','standard','available',  1,'SNS-A07',32.07440,34.79250),
(1,'A08','standard','available',  2,'SNS-A08',32.07445,34.79255),
(1,'B01','standard','occupied',   2,'SNS-B01',32.07450,34.79260),
(1,'B02','standard','available',  2,'SNS-B02',32.07455,34.79265),
(1,'B03','standard','maintenance',2,'SNS-B03',32.07460,34.79270),
(1,'B04','standard','available',  2,'SNS-B04',32.07465,34.79275),
(2,'P01','premium', 'occupied',   1,'SNS-P01',32.08530,34.78180),
(2,'P02','premium', 'occupied',   1,'SNS-P02',32.08535,34.78185),
(2,'P03','premium', 'available',  1,'SNS-P03',32.08540,34.78190),
(2,'P04','premium', 'reserved',   1,'SNS-P04',32.08545,34.78195),
(2,'P05','premium', 'available',  1,'SNS-P05',32.08550,34.78200),
(3,'D01','disabled','available',  1,'SNS-D01',32.08000,34.78500),
(3,'D02','disabled','occupied',   1,'SNS-D02',32.08005,34.78505),
(3,'D03','disabled','available',  1,'SNS-D03',32.08010,34.78510),
(4,'E01','electric','occupied',   1,'SNS-E01',32.07800,34.78700),
(4,'E02','electric','available',  1,'SNS-E02',32.07805,34.78705),
(4,'E03','electric','available',  1,'SNS-E03',32.07810,34.78710),
(5,'K01','standard','occupied',   1,'SNS-K01',32.11330,34.80450),
(5,'K02','standard','available',  1,'SNS-K02',32.11335,34.80455),
(5,'K03','standard','available',  1,'SNS-K03',32.11340,34.80460),
(5,'K04','standard','occupied',   1,'SNS-K04',32.11345,34.80465),
(5,'K05','standard','available',  2,'SNS-K05',32.11350,34.80470),
(5,'K06','standard','available',  2,'SNS-K06',32.11355,34.80475);

-- רכבים
INSERT INTO vehicles (user_id, license_plate, vehicle_type, owner_name, owner_phone, is_registered, subscription_type) VALUES
(2,'123-45-678','car',        'דוד לוי',    '050-2222222',TRUE, 'monthly'),
(3,'234-56-789','electric',   'שרה כהן',    '050-3333333',TRUE, 'annual'),
(5,'345-67-890','car',        'מוחמד עלי',  '050-4444444',TRUE, 'none'),
(6,'456-78-901','motorcycle', 'נועה שמיר',  '050-5555555',FALSE,'none'),
(NULL,'567-89-012','car',     'אורח',       NULL,          FALSE,'none');

-- פגישות פעילות
INSERT INTO parking_sessions (spot_id,vehicle_id,user_id,license_plate,entry_time,amount_charged,payment_status,ticket_number,matched_by_algo)
VALUES
(1, 1,2,'123-45-678',DATE_SUB(NOW(),INTERVAL 2 HOUR),  16.00,'pending','TKT-001',TRUE),
(3, 2,3,'234-56-789',DATE_SUB(NOW(),INTERVAL 1 HOUR),   8.00,'pending','TKT-002',TRUE),
(13,3,5,'345-67-890',DATE_SUB(NOW(),INTERVAL 3 HOUR),  36.00,'pending','TKT-003',FALSE);

-- פגישות שהסתיימו
INSERT INTO parking_sessions (spot_id,vehicle_id,user_id,license_plate,entry_time,exit_time,duration_minutes,amount_charged,payment_status,payment_method,ticket_number,matched_by_algo)
VALUES
(2, 4,6,'456-78-901',DATE_SUB(NOW(),INTERVAL 5 HOUR),DATE_SUB(NOW(),INTERVAL 3 HOUR),120,24.00,'paid','credit','TKT-004',TRUE),
(15,5,NULL,'567-89-012',DATE_SUB(NOW(),INTERVAL 4 HOUR),DATE_SUB(NOW(),INTERVAL 2 HOUR),120,24.00,'paid','cash','TKT-005',FALSE);

-- הכנסות
INSERT INTO revenue_records (session_id,zone_id,amount,transaction_date,transaction_time,payment_method) VALUES
(4,1,24.00,CURDATE(),'10:30:00','credit'),
(5,2,24.00,CURDATE(),'12:00:00','cash');

-- התראות
INSERT INTO alerts (alert_type,spot_id,zone_id,message,severity,is_resolved) VALUES
('overstay',  1, 1,'רכב חנה מעל 3 שעות',      'medium',FALSE),
('sensor_error',11,1,'חיישן לא מגיב — B03',    'high',  FALSE),
('full_zone', NULL,2,'אזור פרימיום מלא ב-80%', 'low',   FALSE),
('maintenance',21,4,'עמדת טעינה E01 בתחזוקה',  'medium',FALSE);
