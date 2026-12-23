CREATE DATABASE IF NOT EXISTS ams_db CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE ams_db;

SET FOREIGN_KEY_CHECKS = 0;
DROP TABLE IF EXISTS remember_tokens, repair_parts, repair_notes, slots, repairs, purchases, rentals,
    service_history, activity_log, categories, service_types, rental_rules, cars, users;
SET FOREIGN_KEY_CHECKS = 1;

CREATE TABLE users (
    id INT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    email VARCHAR(100) NOT NULL UNIQUE,
    phone CHAR(11) NOT NULL,
    gender VARCHAR(10) NOT NULL DEFAULT '',
    dob DATE NULL,
    address VARCHAR(255) NOT NULL DEFAULT '',
    password VARCHAR(255) NOT NULL,
    role ENUM('admin', 'manager', 'technician', 'customer') NOT NULL DEFAULT 'customer',
    status ENUM('Active', 'Inactive') NOT NULL DEFAULT 'Active',
    joined DATE NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE remember_tokens (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NOT NULL,
    token_hash CHAR(64) NOT NULL UNIQUE,
    expires DATETIME NOT NULL,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE cars (
    id INT AUTO_INCREMENT PRIMARY KEY,
    brand VARCHAR(50) NOT NULL,
    model VARCHAR(50) NOT NULL,
    year INT NOT NULL,
    category VARCHAR(50) NOT NULL,
    fuel VARCHAR(20) NOT NULL,
    transmission VARCHAR(20) NOT NULL,
    seats INT NOT NULL,
    color VARCHAR(50) NOT NULL,
    mileage INT NOT NULL,
    price INT NOT NULL,
    rent_rate INT NOT NULL,
    for_sale TINYINT(1) NOT NULL DEFAULT 1,
    for_rent TINYINT(1) NOT NULL DEFAULT 1,
    status ENUM('Available', 'Rented', 'Sold', 'Unavailable') NOT NULL DEFAULT 'Available',
    image VARCHAR(255) NOT NULL,
    description VARCHAR(1000) NOT NULL DEFAULT ''
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE purchases (
    id INT AUTO_INCREMENT PRIMARY KEY,
    car_id INT NULL,
    car_name VARCHAR(120) NOT NULL,
    price INT NOT NULL,
    customer_id INT NULL,
    customer_name VARCHAR(100) NOT NULL,
    payment VARCHAR(30) NOT NULL,
    note VARCHAR(500) NOT NULL DEFAULT '',
    request_date DATE NOT NULL,
    status ENUM('Pending', 'Approved', 'Rejected', 'Completed') NOT NULL DEFAULT 'Pending',
    manager_note VARCHAR(500) NOT NULL DEFAULT '',
    FOREIGN KEY (car_id) REFERENCES cars(id) ON DELETE SET NULL,
    FOREIGN KEY (customer_id) REFERENCES users(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE rentals (
    id INT AUTO_INCREMENT PRIMARY KEY,
    car_id INT NULL,
    car_name VARCHAR(120) NOT NULL,
    customer_id INT NULL,
    customer_name VARCHAR(100) NOT NULL,
    start_date DATE NOT NULL,
    end_date DATE NOT NULL,
    days INT NOT NULL,
    rate INT NOT NULL,
    estimated_cost BIGINT NOT NULL,
    request_date DATE NOT NULL,
    status ENUM('Pending', 'Approved', 'Rejected', 'Cancelled', 'Picked Up', 'Returned') NOT NULL DEFAULT 'Pending',
    pickup_date DATE NULL,
    return_date DATE NULL,
    late_days INT NOT NULL DEFAULT 0,
    late_fee BIGINT NOT NULL DEFAULT 0,
    total_charge BIGINT NOT NULL DEFAULT 0,
    FOREIGN KEY (car_id) REFERENCES cars(id) ON DELETE SET NULL,
    FOREIGN KEY (customer_id) REFERENCES users(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE repairs (
    id INT AUTO_INCREMENT PRIMARY KEY,
    customer_id INT NULL,
    customer_name VARCHAR(100) NOT NULL,
    phone CHAR(11) NOT NULL,
    brand VARCHAR(50) NOT NULL,
    model VARCHAR(50) NOT NULL,
    year INT NOT NULL,
    reg_no VARCHAR(50) NOT NULL,
    service_type VARCHAR(50) NOT NULL,
    problem VARCHAR(1000) NOT NULL,
    preferred_date DATE NOT NULL,
    request_date DATE NOT NULL,
    status ENUM('Requested', 'Scheduled', 'Received', 'In Progress', 'Completed', 'Rejected') NOT NULL DEFAULT 'Requested',
    diagnosis VARCHAR(1000) NOT NULL DEFAULT '',
    labor INT NOT NULL DEFAULT 0,
    estimate BIGINT NOT NULL DEFAULT 0,
    FOREIGN KEY (customer_id) REFERENCES users(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE slots (
    id INT AUTO_INCREMENT PRIMARY KEY,
    slot_date DATE NOT NULL,
    slot_time VARCHAR(10) NOT NULL,
    repair_id INT NULL UNIQUE,
    UNIQUE (slot_date, slot_time),
    FOREIGN KEY (repair_id) REFERENCES repairs(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE repair_parts (
    id INT AUTO_INCREMENT PRIMARY KEY,
    repair_id INT NOT NULL,
    name VARCHAR(100) NOT NULL,
    cost INT NOT NULL,
    FOREIGN KEY (repair_id) REFERENCES repairs(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE repair_notes (
    id INT AUTO_INCREMENT PRIMARY KEY,
    repair_id INT NOT NULL,
    note_time DATETIME NOT NULL,
    status VARCHAR(20) NOT NULL,
    note TEXT NOT NULL,
    FOREIGN KEY (repair_id) REFERENCES repairs(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE service_history (
    id INT AUTO_INCREMENT PRIMARY KEY,
    repair_id INT NULL,
    reg_no VARCHAR(50) NOT NULL,
    brand VARCHAR(50) NOT NULL,
    model VARCHAR(50) NOT NULL,
    service_date DATE NOT NULL,
    work TEXT NOT NULL,
    parts TEXT NOT NULL,
    cost BIGINT NOT NULL DEFAULT 0,
    recommendation VARCHAR(1000) NOT NULL DEFAULT '',
    FOREIGN KEY (repair_id) REFERENCES repairs(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE categories (
    id INT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(50) NOT NULL UNIQUE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE service_types (
    id INT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(50) NOT NULL UNIQUE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE rental_rules (
    id INT PRIMARY KEY,
    cancel_before_days INT NOT NULL,
    late_fee_per_day INT NOT NULL,
    max_rental_days INT NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE activity_log (
    id INT AUTO_INCREMENT PRIMARY KEY,
    log_time DATETIME NOT NULL,
    user_name VARCHAR(100) NOT NULL,
    role_name VARCHAR(50) NOT NULL,
    action TEXT NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

INSERT INTO users (id, name, email, phone, gender, dob, address, password, role, status, joined) VALUES
(1, 'Imran Ahmed', 'admin@ams.com', '01711000001', 'Male', '2002-01-15', 'Kuratoli, Dhaka', '$2y$10$95JxZE.MJoJk8MPr3ZUeSefKBvEZLkMOIYWXjfLMU3cOUiJ5X7vpK', 'admin', 'Active', CURDATE()),
(2, 'Trisha Sarker', 'manager@ams.com', '01711000002', 'Female', '2003-03-10', 'Banani, Dhaka', '$2y$10$TPUMxxvdBIjqfFG2AYJ3t.OS9M40piXy3wVSgYIF/x4ib6vP6CqZS', 'manager', 'Active', CURDATE()),
(3, 'Syeda Nafia Karim', 'technician@ams.com', '01711000003', 'Female', '2003-07-22', 'Uttara, Dhaka', '$2y$10$1cv8cQCd4/hNU4evYXk7Bu1ZrZGqoRExzHsUAdBQQOGFFMAPQXxzK', 'technician', 'Active', CURDATE()),
(4, 'MD. Ahasan Ullah Bappi', 'customer@ams.com', '01711000004', 'Male', '2001-11-05', 'Mirpur, Dhaka', '$2y$10$og5LxC0V6WsCCkHAC8wbr.poMI7OBstvK2LgiUYPlW6FqEmE1Rmjy', 'customer', 'Active', CURDATE());

INSERT INTO cars (id, brand, model, year, category, fuel, transmission, seats, color, mileage, price, rent_rate, for_sale, for_rent, status, image, description) VALUES
(1, 'Toyota', 'Corolla', 2020, 'Sedan', 'Petrol', 'Automatic', 5, 'Dark Blue', 32000, 2850000, 4500, 1, 1, 'Available', 'images/cars/toyota-corolla.jpg', 'Comfortable family sedan with low fuel cost.'),
(2, 'Honda', 'Civic', 2021, 'Sedan', 'Petrol', 'Automatic', 5, 'Blue', 18000, 3600000, 5500, 1, 0, 'Available', 'images/cars/honda-civic.jpg', 'Sporty sedan, single owner, full service record.'),
(3, 'Toyota', 'Noah', 2018, 'Microbus', 'Hybrid', 'Automatic', 8, 'Black', 54000, 3200000, 6000, 1, 1, 'Available', 'images/cars/toyota-noah.jpg', '8 seat microbus, good for family trips.'),
(4, 'Nissan', 'X-Trail', 2019, 'SUV', 'Petrol', 'Automatic', 7, 'White', 41000, 4500000, 7000, 1, 1, 'Available', 'images/cars/nissan-xtrail.jpg', '7 seat SUV with panoramic sunroof.'),
(5, 'Mitsubishi', 'Pajero Sport', 2017, 'SUV', 'Diesel', 'Automatic', 7, 'White', 76000, 5200000, 8000, 0, 1, 'Available', 'images/cars/mitsubishi-pajero.jpg', 'Strong 4x4 SUV for long road trips. Rental only.'),
(6, 'Suzuki', 'Swift', 2022, 'Hatchback', 'Petrol', 'Manual', 5, 'Grey', 9000, 1950000, 3000, 1, 1, 'Available', 'images/cars/suzuki-swift.jpg', 'Small city car, easy to park.'),
(7, 'Toyota', 'Premio', 2019, 'Sedan', 'Petrol', 'Automatic', 5, 'Pearl White', 39000, 3300000, 5000, 1, 0, 'Available', 'images/cars/toyota-premio.jpg', 'Popular sedan in Bangladesh, very clean condition.'),
(8, 'Hyundai', 'Tucson', 2021, 'SUV', 'Petrol', 'Automatic', 5, 'Grey', 22000, 4800000, 7500, 1, 1, 'Available', 'images/cars/hyundai-tucson.jpg', 'Modern SUV with safety features and touch screen.');

INSERT INTO purchases (id, car_id, car_name, price, customer_id, customer_name, payment, note, request_date) VALUES
(1, 2, 'Honda Civic (2021)', 3600000, 4, 'MD. Ahasan Ullah Bappi', 'Bank Loan', 'Need loan papers.', CURDATE());

INSERT INTO rentals (id, car_id, car_name, customer_id, customer_name, start_date, end_date, days, rate, estimated_cost, request_date) VALUES
(1, 1, 'Toyota Corolla (2020)', 4, 'MD. Ahasan Ullah Bappi', CURDATE() + INTERVAL 3 DAY, CURDATE() + INTERVAL 6 DAY, 3, 4500, 13500, CURDATE());

INSERT INTO repairs (id, customer_id, customer_name, phone, brand, model, year, reg_no, service_type, problem, preferred_date, request_date) VALUES
(1, 4, 'MD. Ahasan Ullah Bappi', '01711000004', 'Toyota', 'Axio', 2015, 'DHAKA-METRO-GA-11-2233', 'Brake Service', 'Noise when braking and the car pulls to the left.', CURDATE() + INTERVAL 1 DAY, CURDATE());

INSERT INTO slots (id, slot_date, slot_time) VALUES
(1, CURDATE() + INTERVAL 1 DAY, '10:00 AM'),
(2, CURDATE() + INTERVAL 1 DAY, '02:00 PM'),
(3, CURDATE() + INTERVAL 2 DAY, '10:00 AM'),
(4, CURDATE() + INTERVAL 3 DAY, '11:00 AM');

INSERT INTO service_history (id, reg_no, brand, model, service_date, work, parts, cost, recommendation) VALUES
(1, 'DHAKA-METRO-GA-11-2233', 'Toyota', 'Axio', CURDATE() - INTERVAL 120 DAY, 'General Servicing - engine oil and filter changed', 'Engine oil, Oil filter', 6500, 'Check brake pads at next service.');

INSERT INTO categories (name) VALUES ('Sedan'), ('SUV'), ('Hatchback'), ('Microbus'), ('Pickup');

INSERT INTO service_types (name) VALUES
('General Servicing'), ('Engine Repair'), ('Brake Service'), ('AC Repair'), ('Oil Change'), ('Electrical Work'), ('Body and Paint');

INSERT INTO rental_rules (id, cancel_before_days, late_fee_per_day, max_rental_days) VALUES (1, 1, 2000, 30);

INSERT INTO activity_log (log_time, user_name, role_name, action) VALUES (NOW(), 'System', '-', 'Demo data created');
