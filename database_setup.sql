-- ============================================
-- RENTACAR - DATABASE SETUP WITH TEST DATA
-- ============================================

-- Πίνακας Χρηστών
IF NOT EXISTS (SELECT * FROM sysobjects WHERE name='users' AND xtype='U')
CREATE TABLE users (
    id INT IDENTITY(1,1) PRIMARY KEY,
    username NVARCHAR(50) NOT NULL UNIQUE,
    password NVARCHAR(255) NOT NULL,
    full_name NVARCHAR(100),
    email NVARCHAR(100) NULL,
    role NVARCHAR(20) DEFAULT 'sales',
    last_login DATETIME NULL
);

-- Πίνακας Αυτοκινήτων
IF NOT EXISTS (SELECT * FROM sysobjects WHERE name='cars' AND xtype='U')
CREATE TABLE cars (
    id INT IDENTITY(1,1) PRIMARY KEY,
    brand NVARCHAR(50) NOT NULL,
    model NVARCHAR(50) NOT NULL,
    plate_number NVARCHAR(20) NOT NULL UNIQUE,
    status NVARCHAR(20) DEFAULT N'Διαθέσιμο',
    location NVARCHAR(50) DEFAULT N'Ηράκλειο',
    notes NVARCHAR(MAX) NULL
);

-- Πίνακας Συμβολαίων
IF NOT EXISTS (SELECT * FROM sysobjects WHERE name='contracts' AND xtype='U')
CREATE TABLE contracts (
    contract_id INT IDENTITY(1,1) PRIMARY KEY,
    customer_name NVARCHAR(100) NOT NULL,
    car_model NVARCHAR(100),
    plate_number NVARCHAR(20),
    pickup_date DATE,
    return_date DATE,
    status NVARCHAR(20) DEFAULT 'active',
    pdf_path NVARCHAR(500) NULL
);

-- Πίνακας Προγράμματος
IF NOT EXISTS (SELECT * FROM sysobjects WHERE name='car_schedule' AND xtype='U')
CREATE TABLE car_schedule (
    id INT IDENTITY(1,1) PRIMARY KEY,
    customer_name NVARCHAR(100),
    car_model NVARCHAR(100),
    plate_number NVARCHAR(20),
    action_type NVARCHAR(20),
    action_date DATE,
    action_time NVARCHAR(10)
);

-- Πίνακας Ζημιών
IF NOT EXISTS (SELECT * FROM sysobjects WHERE name='damage_reports' AND xtype='U')
CREATE TABLE damage_reports (
    id INT IDENTITY(1,1) PRIMARY KEY,
    plate_number NVARCHAR(20) NOT NULL,
    description NVARCHAR(MAX) NOT NULL,
    photos NVARCHAR(MAX) NULL,
    status NVARCHAR(20) DEFAULT 'active',
    created_at DATETIME DEFAULT GETDATE()
);

-- Πίνακας Μεταφορών
IF NOT EXISTS (SELECT * FROM sysobjects WHERE name='transfers' AND xtype='U')
CREATE TABLE transfers (
    id INT IDENTITY(1,1) PRIMARY KEY,
    plate_number NVARCHAR(20) NOT NULL,
    from_location NVARCHAR(100) NOT NULL,
    to_location NVARCHAR(100) NOT NULL,
    transferred_by INT NULL,
    transfer_date DATETIME DEFAULT GETDATE()
);

-- ============================================
-- DEFAULT USERS (password για όλους: 1234)
-- ============================================

IF NOT EXISTS (SELECT * FROM users WHERE username = 'admin')
INSERT INTO users (username, password, full_name, role) 
VALUES ('admin', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', N'Administrator', 'admin');

IF NOT EXISTS (SELECT * FROM users WHERE username = 'sales')
INSERT INTO users (username, password, full_name, role) 
VALUES ('sales', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', N'Πωλητής', 'sales');

IF NOT EXISTS (SELECT * FROM users WHERE username = 'washer')
INSERT INTO users (username, password, full_name, role) 
VALUES ('washer', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', N'Πλύντης', 'washer');

IF NOT EXISTS (SELECT * FROM users WHERE username = 'mechanic')
INSERT INTO users (username, password, full_name, role) 
VALUES ('mechanic', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', N'Μηχανικός', 'mechanic');

-- ============================================
-- TEST CARS (30 οχήματα, άλλαξε τις τοποθεσίες όπως θες)
-- ============================================

-- Ηράκλειο (10)
INSERT INTO cars (brand, model, plate_number, status, location) VALUES 
('Toyota', 'Yaris', 'HKI-1001', N'Διαθέσιμο', N'Ηράκλειο'),
('Hyundai', 'i20', 'HKI-1002', N'Διαθέσιμο', N'Ηράκλειο'),
('Suzuki', 'Swift', 'HKI-1003', N'Νοικιασμένο', N'Ηράκλειο'),
('Fiat', 'Panda', 'HKI-1004', N'Διαθέσιμο', N'Ηράκλειο'),
('Volkswagen', 'Polo', 'HKI-1005', N'Βρώμικο', N'Ηράκλειο'),
('Toyota', 'Aygo', 'HKI-1006', N'Διαθέσιμο', N'Ηράκλειο'),
('Peugeot', '208', 'HKI-1007', N'Διαθέσιμο', N'Ηράκλειο'),
('Opel', 'Corsa', 'HKI-1008', N'Διαθέσιμο', N'Ηράκλειο'),
('Citroen', 'C3', 'HKI-1009', N'Χαλασμένο', N'Ηράκλειο'),
('Seat', 'Ibiza', 'HKI-1010', N'Διαθέσιμο', N'Ηράκλειο');

-- Αεροδρόμιο (6)
INSERT INTO cars (brand, model, plate_number, status, location) VALUES 
('Toyota', 'Corolla', 'HKA-1001', N'Νοικιασμένο', N'Αεροδρόμιο'),
('Hyundai', 'i30', 'HKA-1002', N'Διαθέσιμο', N'Αεροδρόμιο'),
('Volkswagen', 'Golf', 'HKA-1003', N'Διαθέσιμο', N'Αεροδρόμιο'),
('Skoda', 'Octavia', 'HKA-1004', N'Νοικιασμένο', N'Αεροδρόμιο'),
('Nissan', 'Qashqai', 'HKA-1005', N'Διαθέσιμο', N'Αεροδρόμιο'),
('Toyota', 'C-HR', 'HKA-1006', N'Βρώμικο', N'Αεροδρόμιο');

-- Χερσόνησος (4)
INSERT INTO cars (brand, model, plate_number, status, location) VALUES 
('Suzuki', 'Vitara', 'HKX-1001', N'Διαθέσιμο', N'Χερσόνησος'),
('Jeep', 'Renegade', 'HKX-1002', N'Νοικιασμένο', N'Χερσόνησος'),
('Fiat', '500X', 'HKX-1003', N'Διαθέσιμο', N'Χερσόνησος'),
('Peugeot', '2008', 'HKX-1004', N'Συνεργείο', N'Χερσόνησος');

-- Άγιος Νικόλαος (3)
INSERT INTO cars (brand, model, plate_number, status, location) VALUES 
('Toyota', 'RAV4', 'HKN-1001', N'Διαθέσιμο', N'Άγιος Νικόλαος'),
('Hyundai', 'Tucson', 'HKN-1002', N'Νοικιασμένο', N'Άγιος Νικόλαος'),
('Kia', 'Sportage', 'HKN-1003', N'Διαθέσιμο', N'Άγιος Νικόλαος');

-- Ρέθυμνο (4)
INSERT INTO cars (brand, model, plate_number, status, location) VALUES 
('Volkswagen', 'T-Roc', 'HKP-1001', N'Διαθέσιμο', N'Ρέθυμνο'),
('Seat', 'Arona', 'HKP-1002', N'Βρώμικο', N'Ρέθυμνο'),
('Opel', 'Mokka', 'HKP-1003', N'Διαθέσιμο', N'Ρέθυμνο'),
('Nissan', 'Juke', 'HKP-1004', N'Διαθέσιμο', N'Ρέθυμνο');

-- Χανιά (3)
INSERT INTO cars (brand, model, plate_number, status, location) VALUES 
('Peugeot', '3008', 'HKC-1001', N'Νοικιασμένο', N'Χανιά'),
('BMW', 'X1', 'HKC-1002', N'Διαθέσιμο', N'Χανιά'),
('Mercedes', 'A-Class', 'HKC-1003', N'Διαθέσιμο', N'Χανιά');

PRINT 'Database setup complete! 30 cars added.';