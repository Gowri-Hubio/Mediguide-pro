-- MediGuide Authentication Database Schema
-- Run this script in your MySQL client to create the database and tables

-- Create Database
CREATE DATABASE IF NOT EXISTS mediguide_auth;
USE mediguide_auth;

-- Create Users Table
CREATE TABLE IF NOT EXISTS users (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(255) NOT NULL,
  email VARCHAR(255) UNIQUE NOT NULL,
  password VARCHAR(255) NOT NULL,
  reset_code VARCHAR(6),
  reset_code_expiry DATETIME,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  KEY idx_email (email),
  KEY idx_reset_code (reset_code)
);

-- Sample Insert (optional)
-- INSERT INTO users (name, email, password) VALUES ('John Doe', 'john@example.com', 'hashed_password_here');

-- Check table structure
-- DESCRIBE users;

-- Check existing users
-- SELECT id, name, email, created_at FROM users;
