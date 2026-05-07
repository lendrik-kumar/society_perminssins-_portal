USE society_portal;

SET @default_member_password = '$2b$10$byYmP349QM3tv2iR6ZL4fuXuTTHF3vB4HPOkowZw6tev/Kck.bv7e';
SET @admin_password = '$2b$10$J26hFE4Y12QaTy3TNX5U2e7yPRmhpqa2Of2TmgLX9UKuNIl2xQZea';

INSERT INTO Society (name, description, founding_date, category, email, contact_number, status)
VALUES
  ('Tech Innovators', 'Technical innovation and hackathons', '2020-08-15', 'technical', 'tech@college.edu', '9999999991', 'active'),
  ('Code Crafters', 'Competitive coding and interview preparation', '2021-07-10', 'technical', 'codecrafters@college.edu', '9999999992', 'active'),
  ('Cultural Circle', 'Cultural and arts events', '2019-03-10', 'cultural', 'culture@college.edu', '9999999993', 'active'),
  ('Robotics Club', 'Robotics and IoT projects', '2022-01-05', 'technical', 'robotics@college.edu', '9999999994', 'active'),
  ('Sports League', 'Inter-college sports activities', '2018-04-20', 'sports', 'sports@college.edu', '9999999995', 'active'),
  ('Design Guild', 'UI/UX and creative design initiatives', '2021-09-01', 'non_technical', 'design@college.edu', '9999999996', 'active'),
  ('Literary Forum', 'Debate and writing events', '2017-11-18', 'non_technical', 'literary@college.edu', '9999999997', 'active'),
  ('Entrepreneurship Cell', 'Startup and business events', '2020-02-14', 'technical', 'ecell@college.edu', '9999999998', 'active');

INSERT INTO Venue (venue_name, location, capacity, facilities)
VALUES
  ('Main Auditorium', 'Block A', 600, 'Stage, Projector, Sound'),
  ('Innovation Lab', 'Block C', 120, 'Computers, Projector'),
  ('Seminar Hall 1', 'Admin Block', 180, 'Projector, PA System'),
  ('Seminar Hall 2', 'Admin Block', 160, 'Projector, Whiteboard'),
  ('Open Amphitheatre', 'Central Lawn', 700, 'Open Stage, Lighting'),
  ('Workshop Bay', 'Mechanical Block', 90, 'Benches, Power Tools'),
  ('Conference Room', 'Library Wing', 60, 'Display, Video Conferencing'),
  ('Sports Arena', 'Ground Floor', 400, 'Bleachers, Scoreboard');

INSERT INTO Resource (resource_name, resource_type, quantity_available, status)
VALUES
  ('Projector', 'av', 15, 'available'),
  ('Microphone', 'equipment', 25, 'available'),
  ('Speaker Set', 'av', 12, 'available'),
  ('Extension Boards', 'equipment', 40, 'available'),
  ('Folding Chairs', 'furniture', 500, 'available'),
  ('Tables', 'furniture', 120, 'available'),
  ('Stationery Kits', 'stationery', 350, 'available'),
  ('WiFi Router', 'equipment', 18, 'available');

INSERT INTO `Position` (position_name, description, authority_level, approval_privilege, responsibilities)
VALUES
  ('General Secretary', 'Overall society operations', 9, 'level1', 'Approves event proposals'),
  ('Technical Secretary', 'Technical events and workshops', 7, 'level1', 'Endorses technical events'),
  ('Non-Technical Secretary', 'Non-technical and cultural activities', 7, 'level1', 'Endorses non-technical events'),
  ('Event Coordinator', 'Coordinates event execution', 5, 'none', 'Handles logistics'),
  ('Design Head', 'Creative and branding', 4, 'none', 'Visual communication'),
  ('Content Head', 'Documentation and content', 4, 'none', 'Drafts content');

INSERT INTO Member (enrollment_number, name, email, phone, department, year, joining_date, password_hash, role, society_id, status)
VALUES
  ('ENR0001', 'Portal Admin', 'admin@college.edu', '9111111111', 'CSE', 4, '2024-07-01', @admin_password, 'admin', 1, 'active');

INSERT INTO Member (enrollment_number, name, email, phone, department, year, joining_date, password_hash, role, society_id, status)
WITH RECURSIVE nums AS (
  SELECT 1 AS n
  UNION ALL
  SELECT n + 1 FROM nums WHERE n < 8
)
SELECT
  CONCAT('FAC', LPAD(n, 4, '0')),
  CONCAT('Faculty Advisor ', n),
  CONCAT('advisor', n, '@college.edu'),
  CONCAT('92222', LPAD(n, 5, '0')),
  'CSE',
  5,
  '2024-07-15',
  @default_member_password,
  'faculty_advisor',
  n,
  'active'
FROM nums;

INSERT INTO Member (enrollment_number, name, email, phone, department, year, joining_date, password_hash, role, society_id, status)
WITH RECURSIVE nums AS (
  SELECT 1 AS n
  UNION ALL
  SELECT n + 1 FROM nums WHERE n < 240
)
SELECT
  CONCAT('STU', LPAD(n, 4, '0')),
  CONCAT('Student Member ', n),
  CONCAT('student', n, '@college.edu'),
  CONCAT('93333', LPAD(n, 5, '0')),
  ELT((n % 5) + 1, 'CSE', 'ECE', 'ME', 'CE', 'EE'),
  (n % 4) + 1,
  DATE_ADD('2024-08-01', INTERVAL (n % 180) DAY),
  @default_member_password,
  CASE WHEN n % 25 = 0 THEN 'office_bearer' ELSE 'member' END,
  ((n - 1) % 8) + 1,
  'active'
FROM nums;

UPDATE Society s
JOIN Member m ON m.role = 'faculty_advisor' AND m.society_id = s.society_id
SET s.faculty_advisor_id = m.member_id;

INSERT INTO Member_Position (member_id, position_id, society_id, assignment_date, is_current)
SELECT m.member_id,
       CASE
         WHEN m.role = 'faculty_advisor' THEN 1
         WHEN m.role = 'office_bearer' THEN 2
         ELSE 4
       END,
       m.society_id,
       DATE_SUB(CURRENT_DATE, INTERVAL (m.member_id % 320) DAY),
       TRUE
FROM Member m
WHERE m.role IN ('faculty_advisor', 'office_bearer');

INSERT INTO Event (
  society_id, event_name, description, event_type, event_date, start_time, end_time, venue_id,
  expected_participants, budget_estimate, submission_date, current_status, submitted_by
)
WITH RECURSIVE nums AS (
  SELECT 1 AS n
  UNION ALL
  SELECT n + 1 FROM nums WHERE n < 180
)
SELECT
  ((n - 1) % 8) + 1,
  CONCAT('Event ', LPAD(n, 3, '0')),
  CONCAT('Autogenerated event proposal #', n),
  ELT((n % 6) + 1, 'technical', 'non_technical', 'cultural', 'workshop', 'competition', 'seminar'),
  DATE_ADD(CURRENT_DATE, INTERVAL (n % 45) DAY),
  ELT((n % 6) + 1, '09:00:00', '10:00:00', '11:00:00', '14:00:00', '15:00:00', '16:00:00'),
  ELT((n % 6) + 1, '11:00:00', '12:00:00', '13:00:00', '16:00:00', '17:00:00', '18:00:00'),
  ((n - 1) % 8) + 1,
  50 + (n % 220),
  5000 + (n * 90),
  DATE_SUB(CURRENT_DATE, INTERVAL (n % 25) DAY),
  CASE
    WHEN n % 9 = 0 THEN 'rejected'
    WHEN n % 7 = 0 THEN 'approved'
    WHEN n % 4 = 0 THEN 'pending_l2'
    ELSE 'pending_l1'
  END,
  (SELECT m.member_id FROM Member m WHERE m.role IN ('member', 'office_bearer') AND m.society_id = ((n - 1) % 8) + 1 ORDER BY m.member_id LIMIT 1)
FROM nums;

INSERT INTO Event_Approval (event_id, approver_id, approver_role, approval_status, comments, approval_timestamp, approval_level)
SELECT
  e.event_id,
  (SELECT m.member_id FROM Member m WHERE m.society_id = e.society_id AND m.role = 'faculty_advisor' ORDER BY m.member_id LIMIT 1),
  'faculty_advisor',
  CASE
    WHEN e.current_status = 'pending_l1' THEN 'pending'
    WHEN e.current_status = 'rejected' THEN 'rejected'
    ELSE 'approved'
  END,
  'Level 1 review',
  CASE WHEN e.current_status = 'pending_l1' THEN NULL ELSE DATE_ADD(e.submission_date, INTERVAL 1 DAY) END,
  1
FROM Event e;

INSERT INTO Event_Approval (event_id, approver_id, approver_role, approval_status, comments, approval_timestamp, approval_level)
SELECT
  e.event_id,
  (SELECT m.member_id FROM Member m WHERE m.society_id = e.society_id AND m.role = 'office_bearer' ORDER BY m.member_id LIMIT 1),
  'office_bearer',
  CASE
    WHEN e.current_status IN ('pending_l2') THEN 'pending'
    WHEN e.current_status IN ('pending_l1') THEN 'pending'
    WHEN e.current_status = 'rejected' THEN 'rejected'
    ELSE 'approved'
  END,
  'Level 2 review',
  CASE WHEN e.current_status IN ('pending_l1', 'pending_l2') THEN NULL ELSE DATE_ADD(e.submission_date, INTERVAL 2 DAY) END,
  2
FROM Event e
WHERE e.current_status IN ('pending_l2', 'approved', 'rejected');

INSERT INTO Night_Permission (
  society_id, requested_by, event_id, permission_date, start_time, end_time,
  number_of_members, purpose, current_status, submission_date
)
WITH RECURSIVE nums AS (
  SELECT 1 AS n
  UNION ALL
  SELECT n + 1 FROM nums WHERE n < 120
)
SELECT
  ((n - 1) % 8) + 1,
  (SELECT m.member_id FROM Member m WHERE m.role IN ('member', 'office_bearer') AND m.society_id = ((n - 1) % 8) + 1 ORDER BY m.member_id LIMIT 1),
  (SELECT MIN(e.event_id) FROM Event e WHERE e.society_id = ((n - 1) % 8) + 1),
  DATE_ADD(CURRENT_DATE, INTERVAL (n % 20) DAY),
  '20:00:00',
  '23:30:00',
  5 + (n % 35),
  CONCAT('Late preparation slot #', n),
  CASE
    WHEN n % 8 = 0 THEN 'approved'
    WHEN n % 6 = 0 THEN 'rejected'
    WHEN n % 3 = 0 THEN 'pending_l2'
    ELSE 'pending_l1'
  END,
  DATE_SUB(CURRENT_DATE, INTERVAL (n % 12) DAY)
FROM nums;

INSERT INTO Night_Permission_Approval (permission_id, approver_id, approver_role, approval_status, comments, approval_timestamp, approval_level)
SELECT
  np.permission_id,
  (SELECT m.member_id FROM Member m WHERE m.society_id = np.society_id AND m.role = 'faculty_advisor' ORDER BY m.member_id LIMIT 1),
  'faculty_advisor',
  CASE
    WHEN np.current_status = 'pending_l1' THEN 'pending'
    WHEN np.current_status = 'rejected' THEN 'rejected'
    ELSE 'approved'
  END,
  'Night permission L1',
  CASE WHEN np.current_status = 'pending_l1' THEN NULL ELSE DATE_ADD(np.submission_date, INTERVAL 1 DAY) END,
  1
FROM Night_Permission np;

INSERT INTO Notification (recipient_id, message, notification_type, created_at, related_event_id)
SELECT
  e.submitted_by,
  CONCAT('Event ', e.event_name, ' is currently ', REPLACE(e.current_status, '_', ' ')),
  CASE
    WHEN e.current_status LIKE 'pending%' THEN 'approval_required'
    WHEN e.current_status = 'approved' THEN 'approved'
    WHEN e.current_status = 'rejected' THEN 'rejected'
    ELSE 'info'
  END,
  NOW(),
  e.event_id
FROM Event e
WHERE e.submitted_by IS NOT NULL
LIMIT 250;

INSERT INTO Event_Resource (event_id, resource_id, quantity_allocated, allocation_date)
SELECT
  e.event_id,
  ((e.event_id - 1) % 8) + 1,
  1,
  DATE_SUB(CURRENT_DATE, INTERVAL (e.event_id % 20) DAY)
FROM Event e
WHERE e.current_status IN ('approved', 'pending_l2')
LIMIT 24;
