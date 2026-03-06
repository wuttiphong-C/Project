-- Rice Mill DB (MAMP/MySQL)
-- Use UTF-8 for Thai

CREATE DATABASE IF NOT EXISTS rice_mill_db
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE rice_mill_db;

CREATE TABLE IF NOT EXISTS mills (
  mill_id INT PRIMARY KEY AUTO_INCREMENT,
  mill_name VARCHAR(120) NOT NULL,
  mill_name_th VARCHAR(120) NOT NULL,
  location VARCHAR(255) NOT NULL DEFAULT '',
  location_th VARCHAR(255) NOT NULL DEFAULT '',
  phone VARCHAR(30) NOT NULL DEFAULT '',
  email VARCHAR(120) NULL,
  latitude DECIMAL(10, 8) NULL,
  longitude DECIMAL(11, 8) NULL,
  operating_hours_start TIME NULL,
  operating_hours_end TIME NULL,
  capacity_per_day INT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  is_active BOOLEAN DEFAULT TRUE,
  INDEX idx_location (location),
  INDEX idx_phone (phone)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS owners (
  owner_id INT PRIMARY KEY AUTO_INCREMENT,
  owner_name VARCHAR(120) NOT NULL,
  mill_name VARCHAR(120) NOT NULL,
  mill_id INT NULL,
  password_hash VARCHAR(255) NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  UNIQUE KEY uq_owner_name (owner_name),
  INDEX idx_mill_id (mill_id),
  CONSTRAINT fk_owners_mill_id FOREIGN KEY (mill_id) REFERENCES mills(mill_id)
    ON DELETE SET NULL
    ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS milling_requests (
  request_id INT PRIMARY KEY AUTO_INCREMENT,
  mill_id INT NULL,
  rice_type ENUM('white_rice', 'brown_rice', 'sticky_rice') NOT NULL,
  customer_name VARCHAR(120) NOT NULL,
  phone VARCHAR(30) NOT NULL,
  address VARCHAR(500) NOT NULL DEFAULT '',
  sacks INT NOT NULL,
  weight_kg DECIMAL(10, 2) NULL,
  dropoff_date DATE NOT NULL,
  expected_return_date DATE NULL,
  status ENUM('pending', 'in_progress', 'completed', 'cancelled') DEFAULT 'pending',
  review_status ENUM('pending_review', 'reviewed') DEFAULT 'pending_review',
  notes TEXT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_status (status),
  INDEX idx_customer (customer_name),
  INDEX idx_date (dropoff_date),
  CONSTRAINT fk_milling_requests_mill_id FOREIGN KEY (mill_id) REFERENCES mills(mill_id)
    ON DELETE SET NULL
    ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS inquiries (
  inquiry_id INT PRIMARY KEY AUTO_INCREMENT,
  subject VARCHAR(200) NOT NULL,
  message TEXT NOT NULL,
  customer_name VARCHAR(120) NOT NULL,
  phone VARCHAR(30) NOT NULL,
  email VARCHAR(120) NULL,
  status ENUM('new', 'read', 'replied', 'closed') DEFAULT 'new',
  reply_message TEXT NULL,
  replied_at TIMESTAMP NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_status (status),
  INDEX idx_customer (customer_name),
  INDEX idx_date (created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS contacts (
  contact_id INT PRIMARY KEY AUTO_INCREMENT,
  name VARCHAR(120) NOT NULL,
  email VARCHAR(120) NOT NULL,
  phone VARCHAR(30) NULL,
  message TEXT NOT NULL,
  subject VARCHAR(200) NULL,
  status ENUM('new', 'read', 'replied', 'spam') DEFAULT 'new',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_status (status),
  INDEX idx_email (email),
  INDEX idx_date (created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Seed mills if empty
INSERT INTO mills (mill_id, mill_name, mill_name_th, location, location_th, phone, email, capacity_per_day, operating_hours_start, operating_hours_end)
SELECT * FROM (
  SELECT 1 AS mill_id, 'Central Mill' AS mill_name, 'โรงสีจังหวัลอยกลาง' AS mill_name_th,
         '123 Thep Satit Rd., Udon Thani' AS location, '123 ถนนเทพสถิต จังหวัดอุดรธานี' AS location_th,
         '081-234-5678' AS phone, 'central@ricemillsite.com' AS email, 500 AS capacity_per_day,
         '06:00:00' AS operating_hours_start, '20:00:00' AS operating_hours_end
  UNION ALL
  SELECT 2, 'Northern Mill', 'โรงสีเหนือวิลเลจ',
         '456 Mittraphap Rd., Nakhon Ratchasima', '456 ถนนมิตรภาพ จังหวัดนครราชสีมา',
         '089-345-6789', 'north@ricemillsite.com', 400, '07:00:00', '18:00:00'
  UNION ALL
  SELECT 3, 'Southern Mill', 'โรงสีใต้ พรีเมี่ยม',
         '789 Petchkasem Rd., Songkhla', '789 ถนนเพชรเกษม จังหวัดสงขลา',
         '086-456-7890', 'south@ricemillsite.com', 450, '06:00:00', '19:00:00'
) AS seed
WHERE NOT EXISTS (SELECT 1 FROM mills);
