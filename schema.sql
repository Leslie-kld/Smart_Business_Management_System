-- ============================================================
--  SmartMIS  –  Database Setup
--  Run this in phpMyAdmin or via: mysql -u root < schema.sql
-- ============================================================

CREATE DATABASE IF NOT EXISTS smartmis;
USE smartmis;

-- ── Employees ──────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS employees (
  id     INT AUTO_INCREMENT PRIMARY KEY,
  name   VARCHAR(100) NOT NULL,
  role   VARCHAR(100) NOT NULL,
  dept   VARCHAR(100) NOT NULL,
  status VARCHAR(50)  NOT NULL DEFAULT 'Active'
);

INSERT IGNORE INTO employees (id, name, role, dept, status) VALUES
(1, 'Alice Dlamini',  'Developer',  'Engineering', 'Active'),
(2, 'Bob Nkosi',      'Designer',   'Creative',    'Active'),
(3, 'Carol Mokoena',  'HR Manager', 'HR',          'On Leave'),
(4, 'David Sithole',  'Analyst',    'Finance',     'Active');

-- ── Products ───────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS products (
  id    INT AUTO_INCREMENT PRIMARY KEY,
  name  VARCHAR(150) NOT NULL,
  price DECIMAL(10,2) NOT NULL,
  stock INT NOT NULL DEFAULT 0
);

INSERT IGNORE INTO products (id, name, price, stock) VALUES
(1, 'Laptop Pro 15',     12999.00, 24),
(2, 'Wireless Mouse',      349.00, 87),
(3, 'USB-C Hub',           599.00,  6),
(4, 'Mechanical Keyboard', 999.00, 15),
(5, 'Monitor 27"',        4999.00,  3);

-- ── Orders ─────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS orders (
  id         INT AUTO_INCREMENT PRIMARY KEY,
  customer   VARCHAR(150) NOT NULL,
  total      DECIMAL(10,2) NOT NULL,
  status     VARCHAR(50)  NOT NULL DEFAULT 'Pending',
  created_at TIMESTAMP    DEFAULT CURRENT_TIMESTAMP
);

INSERT IGNORE INTO orders (id, customer, total, status) VALUES
(1, 'Thabo Enterprises',  24500.00, 'Completed'),
(2, 'Sipho & Co.',         8799.00, 'Processing'),
(3, 'Lerato Solutions',    3299.00, 'Pending'),
(4, 'Mandla Traders',     15000.00, 'Completed'),
(5, 'Zanele Imports',      5100.00, 'Cancelled');
