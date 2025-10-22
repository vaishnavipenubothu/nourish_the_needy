CREATE DATABASE IF NOT EXISTS food_donation;
USE food_donation;

CREATE TABLE IF NOT EXISTS users (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(255) NOT NULL,
  email VARCHAR(255) UNIQUE NOT NULL,
  password VARCHAR(255) NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Food Donations Table
CREATE TABLE IF NOT EXISTS food_donations (
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT NOT NULL,
  food_name VARCHAR(255) NOT NULL,
  food_quantity VARCHAR(100) NOT NULL,
  food_type ENUM('veg', 'non-veg', 'vegan') NOT NULL,
  preparation_time DATETIME NOT NULL,
  expiry_time DATETIME NOT NULL,
  pickup_address TEXT NOT NULL,
  location VARCHAR(255) NOT NULL,
  image_url TEXT,
  additional_notes TEXT,
  status ENUM('available', 'requested', 'completed') DEFAULT 'available',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id)
);

-- Virtual columns removed - will use JOINs instead

-- Crop Donations Table
CREATE TABLE IF NOT EXISTS crop_listings (
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT NOT NULL,
  crop_name VARCHAR(255) NOT NULL,
  crop_quantity DECIMAL(10,2) NOT NULL,
  crop_price DECIMAL(10,2) NOT NULL,
  crop_freshness INT NOT NULL,
  crop_type ENUM('organic', 'hybrid', 'traditional') NOT NULL,
  crop_description TEXT,
  crop_location VARCHAR(255) NOT NULL,
  image_url TEXT,
  status ENUM('available', 'sold', 'reserved') DEFAULT 'available',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id)
);

-- Virtual columns removed - will use JOINs instead

-- Food Requests Table
CREATE TABLE IF NOT EXISTS food_requests (
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT NOT NULL,
  food_donation_id INT NOT NULL,
  request_message TEXT,
  status ENUM('pending', 'approved', 'rejected') DEFAULT 'pending',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id),
  FOREIGN KEY (food_donation_id) REFERENCES food_donations(id)
);

-- Crop Orders Table
CREATE TABLE IF NOT EXISTS crop_orders (
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT NOT NULL,
  crop_donation_id INT NOT NULL,
  quantity DECIMAL(10,2) NOT NULL,
  total_price DECIMAL(10,2) NOT NULL,
  order_status ENUM('pending', 'confirmed', 'delivered') DEFAULT 'pending',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id),
  FOREIGN KEY (crop_donation_id) REFERENCES crop_listings(id)
);

-- Cart Table for Crop Purchases
CREATE TABLE IF NOT EXISTS cart (
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT NOT NULL,
  crop_id INT NOT NULL,
  quantity DECIMAL(10,2) NOT NULL DEFAULT 1,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id),
  FOREIGN KEY (crop_id) REFERENCES crop_listings(id),
  UNIQUE KEY unique_user_crop (user_id, crop_id)
);

-- Orders Table for Payment Processing
CREATE TABLE IF NOT EXISTS orders (
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT NOT NULL,
  total_amount DECIMAL(10,2) NOT NULL,
  payment_intent_id VARCHAR(255),
  status ENUM('pending', 'completed', 'failed', 'cancelled') DEFAULT 'pending',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id)
);

-- Order Items Table
CREATE TABLE IF NOT EXISTS order_items (
  id INT AUTO_INCREMENT PRIMARY KEY,
  order_id INT NOT NULL,
  crop_id INT NOT NULL,
  quantity DECIMAL(10,2) NOT NULL,
  price DECIMAL(10,2) NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (order_id) REFERENCES orders(id),
  FOREIGN KEY (crop_id) REFERENCES crop_listings(id)
);


CREATE TABLE IF NOT EXISTS user_locations (
  user_id INT PRIMARY KEY,
  latitude DECIMAL(10, 8) NOT NULL,
  longitude DECIMAL(11, 8) NOT NULL,
  timestamp TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id)
);

-- Geofence Alerts Table
CREATE TABLE IF NOT EXISTS geofence_alerts (
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT NOT NULL,
  donation_id INT NOT NULL,
  donation_type ENUM('food', 'crop') NOT NULL,
  message TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id)
);

-- Add location columns to existing tables
-- ALTER TABLE food_donations ADD COLUMN latitude DECIMAL(10, 8) NULL;
-- ALTER TABLE food_donations ADD COLUMN longitude DECIMAL(11, 8) NULL;
-- ALTER TABLE crop_listings ADD COLUMN latitude DECIMAL(10, 8) NULL;
-- ALTER TABLE crop_listings ADD COLUMN longitude DECIMAL(11, 8) NULL;

-- Legacy donations table (keep for compatibility)
CREATE TABLE IF NOT EXISTS donations (
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT NOT NULL,
  food_description TEXT NOT NULL,
  quantity INT NOT NULL,
  pickup_address TEXT NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id)
);