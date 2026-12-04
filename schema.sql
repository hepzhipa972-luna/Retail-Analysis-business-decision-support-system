CREATE DATABASE IF NOT EXISTS retail_analysis;
USE retail_analysis;

DROP TABLE IF EXISTS inventory_logs;
DROP TABLE IF EXISTS sales;
DROP TABLE IF EXISTS products;
DROP TABLE IF EXISTS users;

CREATE TABLE users (
  id INT AUTO_INCREMENT PRIMARY KEY,
  username VARCHAR(50) UNIQUE NOT NULL,
  password VARCHAR(255) NOT NULL,
  role VARCHAR(20) DEFAULT 'admin',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE products (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(255) NOT NULL,
  brand VARCHAR(100) DEFAULT '',
  category VARCHAR(100) DEFAULT 'General',
  purchase_price DECIMAL(10,2) DEFAULT 0,
  selling_price DECIMAL(10,2) DEFAULT 0,
  stock INT DEFAULT 0,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE sales (
  id INT AUTO_INCREMENT PRIMARY KEY,
  product_id INT NOT NULL,
  brand VARCHAR(100) DEFAULT '',
  quantity INT NOT NULL,
  sale_price DECIMAL(10,2) NOT NULL,
  total DECIMAL(10,2) NOT NULL,
  sale_date DATE DEFAULT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE inventory_logs (
  id INT AUTO_INCREMENT PRIMARY KEY,
  product_id INT NOT NULL,
  change_type VARCHAR(20) NOT NULL,
  quantity INT NOT NULL,
  notes TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS invoices (
  invoice_id INT AUTO_INCREMENT PRIMARY KEY,
  order_id VARCHAR(100),
  gst_tax DECIMAL(10,2) DEFAULT 0,
  total_amount DECIMAL(10,2) DEFAULT 0,
  invoice_no VARCHAR(100) NOT NULL,
  invoice_date DATE NOT NULL,
  supplier VARCHAR(100) NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS invoice_items (
  item_id INT AUTO_INCREMENT PRIMARY KEY,
  invoice_id INT NOT NULL,
  product_name VARCHAR(150) NOT NULL,
  quantity INT NOT NULL,
  purchase_price DECIMAL(10,2) DEFAULT 0,
  selling_price DECIMAL(10,2) DEFAULT 0,
  total_amount DECIMAL(10,2) DEFAULT 0,
  FOREIGN KEY (invoice_id) REFERENCES invoices(invoice_id)
);

CREATE TABLE IF NOT EXISTS customers (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(120) NOT NULL,
  brand VARCHAR(100) DEFAULT '',
  phone VARCHAR(20),
  email VARCHAR(120),
  total_spent DECIMAL(10,2) DEFAULT 0,
  visits INT DEFAULT 0,
  segment VARCHAR(30) DEFAULT 'Regular',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

INSERT INTO customers (name, phone, email, total_spent, visits, segment) VALUES
  ('Arun Kumar', '9876543210', 'arun.k@gmail.com', 45210.50, 34, 'VIP'),
  ('Divya Raman', '9123456780', 'divya.r@gmail.com', 31840.00, 27, 'VIP'),
  ('Karthik Raj', '9000012345', 'karthik.raj@gmail.com', 22560.75, 19, 'Regular'),
  ('Priya Sharma', '9112233445', 'priya.sharma@gmail.com', 19870.20, 15, 'Regular'),
  ('Rahul Verma', '9776655443', 'rahul.v@gmail.com', 12430.00, 9, 'Occasional'),
  ('Sneha Patel', '9888899000', 'sneha.p@gmail.com', 9850.60, 7, 'Occasional'),
  ('Vignesh Iyer', '9090123456', 'vignesh.i@gmail.com', 7420.00, 5, 'Occasional'),
  ('Meena Krishnan', '9444001122', 'meena.k@gmail.com', 6120.25, 4, 'Occasional');

INSERT INTO users (username, password, role) VALUES ('admin','$2a$10$WaSEjAJkfqoP/AUHcLE24uC9.rI8u0Nrs.rLHhnTlPBU.EnaP3pFS', 'admin');