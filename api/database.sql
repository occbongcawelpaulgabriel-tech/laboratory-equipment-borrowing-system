-- Your tables and sample data.
-- The server imports this file into YOUR database whenever it changes
-- (that resets the tables, so keep your sample data in here).
-- Do NOT add CREATE DATABASE or USE lines; the server picks the database for you.

-- 1. Users Table
CREATE TABLE users (
    id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    username VARCHAR(50) NOT NULL UNIQUE,
    password_hash VARCHAR(255) NOT NULL,
    role ENUM('student', 'custodian', 'admin') NOT NULL DEFAULT 'student',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB;

-- 2. Equipment Table
CREATE TABLE equipment (
    id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    category VARCHAR(50) NOT NULL,
    condition_status ENUM('good', 'under repair') NOT NULL DEFAULT 'good',
    availability_status ENUM('available', 'borrowed') NOT NULL DEFAULT 'available',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    INDEX idx_equipment_status (condition_status, availability_status)
) ENGINE=InnoDB;

-- 3. Borrow Requests Table
CREATE TABLE borrow_requests (
    id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    user_id INT UNSIGNED NOT NULL,
    equipment_id INT UNSIGNED NOT NULL,
    borrow_date DATETIME NOT NULL,
    due_date DATETIME NOT NULL,
    status ENUM('pending', 'approved', 'rejected', 'returned', 'overdue') NOT NULL DEFAULT 'pending',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_borrow_user
        FOREIGN KEY (user_id) REFERENCES users(id)
        ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT fk_borrow_equipment
        FOREIGN KEY (equipment_id) REFERENCES equipment(id)
        ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT chk_borrow_dates
        CHECK (due_date > borrow_date),
    INDEX idx_borrow_user (user_id),
    INDEX idx_borrow_equipment (equipment_id),
    INDEX idx_borrow_status (status)
) ENGINE=InnoDB;

-- 4. Returns Table
CREATE TABLE returns (
    id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    borrow_request_id INT UNSIGNED NOT NULL UNIQUE,
    return_date DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    condition_remarks TEXT NULL,
    processed_by INT UNSIGNED NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_return_request
        FOREIGN KEY (borrow_request_id) REFERENCES borrow_requests(id)
        ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT fk_return_custodian
        FOREIGN KEY (processed_by) REFERENCES users(id)
        ON DELETE RESTRICT ON UPDATE CASCADE
) ENGINE=InnoDB;

-- ============================================================================
-- Backend Integrity Triggers (Enforces business rules at the DB level too)
-- ============================================================================

DELIMITER //

-- Prevent inserting/approving a request if equipment is borrowed or under repair
CREATE TRIGGER trg_validate_borrow_before_insert
BEFORE INSERT ON borrow_requests
FOR EACH ROW
BEGIN
    DECLARE v_condition VARCHAR(20);
    DECLARE v_availability VARCHAR(20);

    SELECT condition_status, availability_status
      INTO v_condition, v_availability
      FROM equipment
     WHERE id = NEW.equipment_id;

    IF v_condition <> 'good' OR v_availability <> 'available' THEN
        SIGNAL SQLSTATE '45000'
            SET MESSAGE_TEXT = 'Equipment is currently borrowed or under repair.';
    END IF;
END//

-- Automatically mark equipment as 'borrowed' when a request is approved
CREATE TRIGGER trg_after_borrow_approved
AFTER UPDATE ON borrow_requests
FOR EACH ROW
BEGIN
    IF NEW.status = 'approved' AND OLD.status <> 'approved' THEN
        UPDATE equipment
           SET availability_status = 'borrowed'
         WHERE id = NEW.equipment_id;
    END IF;
END//

-- Automatically close the borrow request and release equipment upon return
CREATE TRIGGER trg_after_return_insert
AFTER INSERT ON returns
FOR EACH ROW
BEGIN
    DECLARE v_equipment_id INT UNSIGNED;

    SELECT equipment_id INTO v_equipment_id
      FROM borrow_requests
     WHERE id = NEW.borrow_request_id;

    UPDATE borrow_requests
       SET status = 'returned'
     WHERE id = NEW.borrow_request_id;

    UPDATE equipment
       SET availability_status = 'available'
     WHERE id = v_equipment_id;
END//

DELIMITER ;

-- ============================================================================
-- Seed Data for Testing
-- ============================================================================

INSERT INTO users (username, password_hash, role) VALUES
('admin', '$2y$10$AAUERcumfA1AI9PRQz6Ds.QNX/LVZyvecYREZv1OpGrheXsDSZ4Ku', 'admin'),
('custodian', '$2y$10$RpgWM9Eoubx/HgGqlDgGJ.esdW4kOPFgMtAM5rJA9eiAXR9./uoye', 'custodian'),
('2026-0001', '$2y$10$QP0Za..M9opi1KY4ohkzOOap4Rcq1qh1kwooQKhGbnwEz/c9Z8RAe', 'student'),
('2026-0002', '$2y$10$23jnfNJK4Huads6Y9GSe1u8ar0oW1c0rru96g2RXkdpvO9OJr99Wq', 'student'),
('2026-0003', '$2y$10$W/pAoEwlp3QRiyCHNol/0e.G0kUf5yLEeentAXC48DO4TSyaWMeEG', 'student'),
('2026-0004', '$2y$10$JhyHTd/icchBkdIMHWLk9.AamPGZylzRrSRt4lbw/X6Uvk2Y5fiYG', 'student'),
('2024-1-06165', '$2y$10$l./NPPoVGV9kfrFLPAa8.e8PBLzH7798PSN7O3vJXvt.Y5Nb3xuxe', 'student');

INSERT INTO equipment (name, category, condition_status, availability_status) VALUES
('Epson EB-X06 Projector', 'Display', 'good', 'available'),
('Arduino Uno R3 Starter Kit', 'Microcontroller', 'good', 'available'),
('Crimping Tool Set', 'Networking', 'under repair', 'available');