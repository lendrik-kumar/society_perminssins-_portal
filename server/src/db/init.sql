CREATE DATABASE IF NOT EXISTS society_portal;
USE society_portal;

CREATE TABLE IF NOT EXISTS Venue (
    venue_id INT AUTO_INCREMENT PRIMARY KEY,
    venue_name VARCHAR(255) NOT NULL UNIQUE,
    location VARCHAR(255) NOT NULL,
    capacity INT NOT NULL CHECK (capacity > 0),
    facilities TEXT,
    availability_status ENUM('available','under_maintenance','booked') NOT NULL DEFAULT 'available'
);

CREATE TABLE IF NOT EXISTS Resource (
    resource_id INT AUTO_INCREMENT PRIMARY KEY,
    resource_name VARCHAR(255) NOT NULL,
    resource_type ENUM('equipment','furniture','av','stationery','other') NOT NULL,
    quantity_available INT NOT NULL CHECK (quantity_available >= 0),
    status ENUM('available','depleted','maintenance') NOT NULL DEFAULT 'available'
);

CREATE TABLE IF NOT EXISTS Society (
    society_id INT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(255) NOT NULL UNIQUE,
    description TEXT,
    founding_date DATE NOT NULL,
    category ENUM('technical','non_technical','cultural','sports') NOT NULL,
    faculty_advisor_id INT,
    email VARCHAR(255) NOT NULL UNIQUE,
    contact_number VARCHAR(20),
    status ENUM('active','inactive','suspended') NOT NULL DEFAULT 'active'
);

CREATE TABLE IF NOT EXISTS Member (
    member_id INT AUTO_INCREMENT PRIMARY KEY,
    enrollment_number VARCHAR(50) NOT NULL UNIQUE,
    name VARCHAR(255) NOT NULL,
    email VARCHAR(255) NOT NULL UNIQUE,
    phone VARCHAR(20),
    department VARCHAR(100) NOT NULL,
    year INT NOT NULL CHECK (year BETWEEN 1 AND 5),
    joining_date DATE NOT NULL DEFAULT (CURRENT_DATE),
    password_hash VARCHAR(255) NOT NULL,
    role ENUM('member','office_bearer','faculty_advisor','admin') NOT NULL DEFAULT 'member',
    society_id INT,
    status ENUM('active','inactive','graduated') NOT NULL DEFAULT 'active',
    FOREIGN KEY (society_id) REFERENCES Society(society_id) ON DELETE SET NULL
);

CREATE TABLE IF NOT EXISTS `Position` (
    position_id INT AUTO_INCREMENT PRIMARY KEY,
    position_name VARCHAR(255) NOT NULL UNIQUE,
    description TEXT,
    authority_level INT NOT NULL CHECK (authority_level BETWEEN 1 AND 10),
    approval_privilege ENUM('none','level1','level2','level3','all') NOT NULL DEFAULT 'none',
    responsibilities TEXT
);

CREATE TABLE IF NOT EXISTS Member_Position (
    member_position_id INT AUTO_INCREMENT PRIMARY KEY,
    member_id INT NOT NULL,
    position_id INT NOT NULL,
    society_id INT NOT NULL,
    assignment_date DATE NOT NULL DEFAULT (CURRENT_DATE),
    end_date DATE,
    is_current BOOLEAN NOT NULL DEFAULT TRUE,
    FOREIGN KEY (member_id) REFERENCES Member(member_id) ON DELETE CASCADE,
    FOREIGN KEY (position_id) REFERENCES `Position`(position_id) ON DELETE RESTRICT,
    FOREIGN KEY (society_id) REFERENCES Society(society_id) ON DELETE CASCADE,
    UNIQUE (member_id, position_id, society_id, assignment_date)
);

CREATE TABLE IF NOT EXISTS Event (
    event_id INT AUTO_INCREMENT PRIMARY KEY,
    society_id INT NOT NULL,
    event_name VARCHAR(255) NOT NULL,
    description TEXT,
    event_type ENUM('technical','non_technical','cultural','workshop','competition','seminar') NOT NULL,
    event_date DATE NOT NULL,
    start_time TIME NOT NULL,
    end_time TIME NOT NULL,
    venue_id INT,
    expected_participants INT NOT NULL CHECK (expected_participants > 0),
    budget_estimate DECIMAL(10,2) NOT NULL DEFAULT 0 CHECK (budget_estimate >= 0),
    submission_date DATE NOT NULL DEFAULT (CURRENT_DATE),
    current_status ENUM('draft','pending_l1','pending_l2','pending_l3','approved','rejected','cancelled') NOT NULL DEFAULT 'pending_l1',
    submitted_by INT,
    FOREIGN KEY (society_id) REFERENCES Society(society_id) ON DELETE CASCADE,
    FOREIGN KEY (venue_id) REFERENCES Venue(venue_id) ON DELETE SET NULL,
    FOREIGN KEY (submitted_by) REFERENCES Member(member_id) ON DELETE SET NULL,
    CHECK (end_time > start_time)
);

CREATE TABLE IF NOT EXISTS Event_Approval (
    approval_id INT AUTO_INCREMENT PRIMARY KEY,
    event_id INT NOT NULL,
    approver_id INT,
    approver_role ENUM('office_bearer','faculty_advisor','admin') NOT NULL,
    approval_status ENUM('pending','approved','rejected','forwarded') NOT NULL DEFAULT 'pending',
    comments TEXT,
    approval_timestamp DATETIME,
    approval_level INT NOT NULL CHECK (approval_level IN (1,2,3)),
    FOREIGN KEY (event_id) REFERENCES Event(event_id) ON DELETE CASCADE,
    FOREIGN KEY (approver_id) REFERENCES Member(member_id) ON DELETE SET NULL,
    UNIQUE (event_id, approval_level)
);

CREATE TABLE IF NOT EXISTS Night_Permission (
    permission_id INT AUTO_INCREMENT PRIMARY KEY,
    society_id INT NOT NULL,
    requested_by INT NOT NULL,
    event_id INT,
    permission_date DATE NOT NULL,
    start_time TIME NOT NULL,
    end_time TIME NOT NULL,
    number_of_members INT NOT NULL CHECK (number_of_members > 0),
    purpose TEXT NOT NULL,
    current_status ENUM('pending_l1','pending_l2','pending_l3','approved','rejected','completed','expired') NOT NULL DEFAULT 'pending_l1',
    submission_date DATE NOT NULL DEFAULT (CURRENT_DATE),
    FOREIGN KEY (society_id) REFERENCES Society(society_id) ON DELETE CASCADE,
    FOREIGN KEY (requested_by) REFERENCES Member(member_id) ON DELETE CASCADE,
    FOREIGN KEY (event_id) REFERENCES Event(event_id) ON DELETE SET NULL,
    CHECK (end_time > start_time)
);

CREATE TABLE IF NOT EXISTS Night_Permission_Approval (
    approval_id INT AUTO_INCREMENT PRIMARY KEY,
    permission_id INT NOT NULL,
    approver_id INT,
    approver_role ENUM('office_bearer','faculty_advisor','admin') NOT NULL,
    approval_status ENUM('pending','approved','rejected') NOT NULL DEFAULT 'pending',
    comments TEXT,
    approval_timestamp DATETIME,
    approval_level INT NOT NULL CHECK (approval_level IN (1,2,3)),
    FOREIGN KEY (permission_id) REFERENCES Night_Permission(permission_id) ON DELETE CASCADE,
    FOREIGN KEY (approver_id) REFERENCES Member(member_id) ON DELETE SET NULL,
    UNIQUE (permission_id, approval_level)
);

CREATE TABLE IF NOT EXISTS Event_Resource (
    allocation_id INT AUTO_INCREMENT PRIMARY KEY,
    event_id INT NOT NULL,
    resource_id INT NOT NULL,
    quantity_allocated INT NOT NULL CHECK (quantity_allocated > 0),
    allocation_date DATE NOT NULL DEFAULT (CURRENT_DATE),
    return_date DATE,
    FOREIGN KEY (event_id) REFERENCES Event(event_id) ON DELETE CASCADE,
    FOREIGN KEY (resource_id) REFERENCES Resource(resource_id) ON DELETE RESTRICT,
    UNIQUE (event_id, resource_id)
);

CREATE TABLE IF NOT EXISTS Audit_Log (
    log_id INT AUTO_INCREMENT PRIMARY KEY,
    table_name VARCHAR(255) NOT NULL,
    operation ENUM('INSERT','UPDATE','DELETE') NOT NULL,
    record_id INT,
    changed_by VARCHAR(255),
    changed_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    old_values TEXT,
    new_values TEXT
);

CREATE TABLE IF NOT EXISTS Notification (
    notification_id INT AUTO_INCREMENT PRIMARY KEY,
    recipient_id INT NOT NULL,
    message TEXT NOT NULL,
    is_read BOOLEAN NOT NULL DEFAULT FALSE,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    related_event_id INT,
    related_perm_id INT,
    notification_type ENUM('info','approval_required','approved','rejected','reminder') NOT NULL DEFAULT 'info',
    FOREIGN KEY (recipient_id) REFERENCES Member(member_id) ON DELETE CASCADE,
    FOREIGN KEY (related_event_id) REFERENCES Event(event_id) ON DELETE SET NULL,
    FOREIGN KEY (related_perm_id) REFERENCES Night_Permission(permission_id) ON DELETE SET NULL
);

-- Advanced PL/SQL Features

DELIMITER //

-- 1. FUNCTIONS
CREATE FUNCTION fn_check_venue_availability(v_venue_id INT, v_date DATE, v_start TIME, v_end TIME)
RETURNS BOOLEAN
DETERMINISTIC
BEGIN
    DECLARE conflict_count INT;
    SELECT COUNT(*) INTO conflict_count
    FROM Event
    WHERE venue_id = v_venue_id 
      AND event_date = v_date 
      AND current_status NOT IN ('rejected', 'cancelled')
      AND NOT (end_time <= v_start OR start_time >= v_end);
      
    IF conflict_count > 0 THEN
        RETURN FALSE;
    ELSE
        RETURN TRUE;
    END IF;
END //

CREATE FUNCTION fn_get_approval_level(v_event_id INT)
RETURNS INT
DETERMINISTIC
BEGIN
    DECLARE lvl INT;
    SELECT IFNULL(MAX(approval_level), 0) INTO lvl
    FROM Event_Approval
    WHERE event_id = v_event_id AND approval_status = 'approved';
    RETURN lvl;
END //

-- 2. PROCEDURES
CREATE PROCEDURE sp_submit_event_proposal(
    IN p_society_id INT,
    IN p_event_name VARCHAR(255),
    IN p_description TEXT,
    IN p_event_type VARCHAR(50),
    IN p_event_date DATE,
    IN p_start_time TIME,
    IN p_end_time TIME,
    IN p_venue_id INT,
    IN p_expected_participants INT,
    IN p_budget_estimate DECIMAL(10,2),
    IN p_submitted_by INT
)
BEGIN
    DECLARE new_event_id INT;
    
    INSERT INTO Event (society_id, event_name, description, event_type, event_date, start_time, end_time, venue_id, expected_participants, budget_estimate, submitted_by)
    VALUES (p_society_id, p_event_name, p_description, p_event_type, p_event_date, p_start_time, p_end_time, p_venue_id, p_expected_participants, p_budget_estimate, p_submitted_by);
    
    SET new_event_id = LAST_INSERT_ID();
    
    INSERT INTO Event_Approval (event_id, approver_role, approval_level)
    VALUES (new_event_id, 'faculty_advisor', 1);
END //

CREATE PROCEDURE sp_approve_event(
    IN p_event_id INT,
    IN p_approver_id INT,
    IN p_status VARCHAR(50),
    IN p_comments TEXT
)
BEGIN
    DECLARE v_approval_level INT;
    DECLARE v_submitted_by INT;
    DECLARE v_event_name VARCHAR(255);

    SELECT approval_level
    INTO v_approval_level
    FROM Event_Approval
    WHERE event_id = p_event_id
      AND approval_status = 'pending'
    ORDER BY approval_level ASC
    LIMIT 1;

    IF v_approval_level IS NULL THEN
        SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'No pending approval stage found';
    END IF;

    UPDATE Event_Approval 
    SET approver_id = p_approver_id, 
        approval_status = p_status, 
        comments = p_comments, 
        approval_timestamp = NOW()
    WHERE event_id = p_event_id AND approval_level = v_approval_level;

    SELECT submitted_by, event_name
    INTO v_submitted_by, v_event_name
    FROM Event
    WHERE event_id = p_event_id
    LIMIT 1;

    IF p_status = 'rejected' THEN
        UPDATE Event SET current_status = 'rejected' WHERE event_id = p_event_id;
        IF v_submitted_by IS NOT NULL THEN
            INSERT INTO Notification (recipient_id, message, notification_type, related_event_id)
            VALUES (v_submitted_by, CONCAT('Event "', v_event_name, '" has been rejected.'), 'rejected', p_event_id);
        END IF;
    ELSEIF p_status = 'approved' THEN
        IF v_approval_level = 1 THEN
            INSERT INTO Event_Approval (event_id, approver_role, approval_level)
            VALUES (p_event_id, 'office_bearer', 2);
            UPDATE Event SET current_status = 'pending_l2' WHERE event_id = p_event_id;
        ELSEIF v_approval_level = 2 THEN
            UPDATE Event SET current_status = 'approved' WHERE event_id = p_event_id;
            IF v_submitted_by IS NOT NULL THEN
                INSERT INTO Notification (recipient_id, message, notification_type, related_event_id)
                VALUES (v_submitted_by, CONCAT('Event "', v_event_name, '" has been completely approved.'), 'approved', p_event_id);
            END IF;
        END IF;
    END IF;
END //

CREATE PROCEDURE sp_approve_night_permission(
    IN p_permission_id INT,
    IN p_approver_id INT,
    IN p_status VARCHAR(50),
    IN p_comments TEXT
)
BEGIN
    DECLARE v_approval_level INT;
    DECLARE v_requested_by INT;

    SELECT approval_level
    INTO v_approval_level
    FROM Night_Permission_Approval
    WHERE permission_id = p_permission_id
      AND approval_status = 'pending'
    ORDER BY approval_level ASC
    LIMIT 1;

    IF v_approval_level IS NULL THEN
        SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'No pending approval stage found';
    END IF;

    UPDATE Night_Permission_Approval
    SET approver_id = p_approver_id,
        approval_status = p_status,
        comments = p_comments,
        approval_timestamp = NOW()
    WHERE permission_id = p_permission_id AND approval_level = v_approval_level;

    SELECT requested_by
    INTO v_requested_by
    FROM Night_Permission
    WHERE permission_id = p_permission_id
    LIMIT 1;

    IF p_status = 'rejected' THEN
        UPDATE Night_Permission SET current_status = 'rejected' WHERE permission_id = p_permission_id;
        IF v_requested_by IS NOT NULL THEN
            INSERT INTO Notification (recipient_id, message, notification_type, related_perm_id)
            VALUES (v_requested_by, 'Night permission request has been rejected.', 'rejected', p_permission_id);
        END IF;
    ELSEIF p_status = 'approved' THEN
        IF v_approval_level = 1 THEN
            INSERT INTO Night_Permission_Approval (permission_id, approver_role, approval_level)
            VALUES (p_permission_id, 'office_bearer', 2);
            UPDATE Night_Permission SET current_status = 'pending_l2' WHERE permission_id = p_permission_id;
        ELSEIF v_approval_level = 2 THEN
            UPDATE Night_Permission SET current_status = 'approved' WHERE permission_id = p_permission_id;
            IF v_requested_by IS NOT NULL THEN
                INSERT INTO Notification (recipient_id, message, notification_type, related_perm_id)
                VALUES (v_requested_by, 'Night permission request has been approved.', 'approved', p_permission_id);
            END IF;
        END IF;
    END IF;
END //

-- 3. CURSORS
CREATE PROCEDURE sp_batch_update_expired_permissions()
BEGIN
    DECLARE done INT DEFAULT FALSE;
    DECLARE cur_perm_id INT;
    DECLARE cur_status VARCHAR(50);
    
    DECLARE cur_permissions CURSOR FOR 
        SELECT permission_id, current_status 
        FROM Night_Permission 
        WHERE permission_date < CURRENT_DATE 
          AND current_status IN ('pending_l1', 'pending_l2');
          
    DECLARE CONTINUE HANDLER FOR NOT FOUND SET done = TRUE;
    
    OPEN cur_permissions;
    
    read_loop: LOOP
        FETCH cur_permissions INTO cur_perm_id, cur_status;
        IF done THEN
            LEAVE read_loop;
        END IF;
        
        UPDATE Night_Permission 
        SET current_status = 'expired' 
        WHERE permission_id = cur_perm_id;
        
    END LOOP;
    
    CLOSE cur_permissions;
END //

-- 4. TRIGGERS
CREATE TRIGGER trg_before_event_insert
BEFORE INSERT ON Event
FOR EACH ROW
BEGIN
    IF NEW.event_date < CURRENT_DATE THEN
        SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Event date must be today or in the future';
    END IF;

    IF NEW.venue_id IS NOT NULL THEN
        IF fn_check_venue_availability(NEW.venue_id, NEW.event_date, NEW.start_time, NEW.end_time) = FALSE THEN
            SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Venue already booked for this time';
        END IF;
    END IF;
END //

CREATE TRIGGER trg_audit_member_position_insert
AFTER INSERT ON Member_Position
FOR EACH ROW
BEGIN
    INSERT INTO Audit_Log (table_name, operation, record_id, changed_by, old_values, new_values)
    VALUES ('Member_Position', 'INSERT', NEW.member_position_id, 'system', NULL, 
            CONCAT('member_id=', NEW.member_id, ';position_id=', NEW.position_id, ';society_id=', NEW.society_id));
END //

CREATE PROCEDURE sp_allocate_resources(
    IN p_event_id INT,
    IN p_resource_id INT,
    IN p_quantity INT
)
BEGIN
    DECLARE available INT;
    
    START TRANSACTION;
    
    SELECT quantity_available INTO available 
    FROM Resource 
    WHERE resource_id = p_resource_id FOR UPDATE;
    
    IF available >= p_quantity THEN
        INSERT INTO Event_Resource (event_id, resource_id, quantity_allocated, allocation_date)
        VALUES (p_event_id, p_resource_id, p_quantity, CURRENT_DATE);
        COMMIT;
    ELSE
        ROLLBACK;
        SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Insufficient resource quantity available';
    END IF;
END //

CREATE TRIGGER trg_update_resource_quantity
AFTER INSERT ON Event_Resource
FOR EACH ROW
BEGIN
    UPDATE Resource 
    SET quantity_available = quantity_available - NEW.quantity_allocated
    WHERE resource_id = NEW.resource_id;
END //

DELIMITER ;
