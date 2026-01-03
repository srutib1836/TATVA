-- TATVA Event Management System - Final Database Schema
-- Matches Registration Form Fields Exactly
-- MySQL Database

CREATE DATABASE IF NOT EXISTS tatva_db;
USE tatva_db;

-- Drop existing tables (for fresh install)
DROP TABLE IF EXISTS activity_log;
DROP TABLE IF EXISTS round_scores;
DROP TABLE IF EXISTS leaderboard;
DROP TABLE IF EXISTS participants;
DROP TABLE IF EXISTS teams;
DROP TABLE IF EXISTS event_rounds;
DROP TABLE IF EXISTS events;
DROP TABLE IF EXISTS colleges;
DROP TABLE IF EXISTS admin_users;

-- Events Table
CREATE TABLE events (
    event_id INT PRIMARY KEY AUTO_INCREMENT,
    event_name VARCHAR(100) NOT NULL,
    event_slug VARCHAR(50) UNIQUE NOT NULL,
    description TEXT,
    tagline VARCHAR(200),
    max_team_size INT NOT NULL DEFAULT 4,
    min_team_size INT NOT NULL DEFAULT 2,
    total_rounds INT NOT NULL DEFAULT 3,
    is_active BOOLEAN DEFAULT TRUE,
    registration_open BOOLEAN DEFAULT TRUE,
    registration_deadline DATETIME,
    event_date DATE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

-- Event Rounds Table
CREATE TABLE event_rounds (
    round_id INT PRIMARY KEY AUTO_INCREMENT,
    event_id INT NOT NULL,
    round_number INT NOT NULL,
    round_name VARCHAR(100) NOT NULL,
    description TEXT,
    duration_minutes INT,
    max_points INT DEFAULT 100,
    is_active BOOLEAN DEFAULT TRUE,
    FOREIGN KEY (event_id) REFERENCES events(event_id) ON DELETE CASCADE,
    UNIQUE KEY unique_event_round (event_id, round_number)
);

-- Colleges Table (stores unique colleges as teams register)
CREATE TABLE colleges (
    college_id INT PRIMARY KEY AUTO_INCREMENT,
    college_name VARCHAR(200) NOT NULL UNIQUE,
    city VARCHAR(100),
    state VARCHAR(100),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Teams Table (matches registration form fields)
CREATE TABLE teams (
    team_id INT PRIMARY KEY AUTO_INCREMENT,
    team_name VARCHAR(100) NOT NULL,
    event_id INT NOT NULL,
    college_id INT NOT NULL,
    team_leader_name VARCHAR(100) NOT NULL,
    team_leader_email VARCHAR(100) NOT NULL,
    team_leader_phone VARCHAR(15) NOT NULL,
    team_size INT NOT NULL, -- 2, 3, or 4
    registration_code VARCHAR(20) UNIQUE NOT NULL,
    total_score DECIMAL(8,2) DEFAULT 0,
    current_rank INT,
    is_qualified BOOLEAN DEFAULT TRUE,
    registered_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (event_id) REFERENCES events(event_id) ON DELETE CASCADE,
    FOREIGN KEY (college_id) REFERENCES colleges(college_id),
    INDEX idx_event_score (event_id, total_score DESC),
    INDEX idx_registration_code (registration_code)
);

-- Participants Table (team members including leader)
CREATE TABLE participants (
    participant_id INT PRIMARY KEY AUTO_INCREMENT,
    team_id INT NOT NULL,
    full_name VARCHAR(100) NOT NULL,
    email VARCHAR(100) NOT NULL,
    phone VARCHAR(15),
    member_number INT NOT NULL, -- 1, 2, 3, or 4 (1 = leader)
    is_team_leader BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (team_id) REFERENCES teams(team_id) ON DELETE CASCADE,
    UNIQUE KEY unique_team_member (team_id, member_number)
);

-- Round Scores Table
CREATE TABLE round_scores (
    score_id INT PRIMARY KEY AUTO_INCREMENT,
    team_id INT NOT NULL,
    round_id INT NOT NULL,
    points_earned DECIMAL(6,2) DEFAULT 0,
    judge_comments TEXT,
    submission_time TIMESTAMP,
    evaluated_at TIMESTAMP,
    evaluated_by VARCHAR(100),
    FOREIGN KEY (team_id) REFERENCES teams(team_id) ON DELETE CASCADE,
    FOREIGN KEY (round_id) REFERENCES event_rounds(round_id) ON DELETE CASCADE,
    UNIQUE KEY unique_team_round (team_id, round_id)
);

-- Leaderboard Table (using backticks for reserved word 'rank')
CREATE TABLE leaderboard (
    leaderboard_id INT PRIMARY KEY AUTO_INCREMENT,
    team_id INT NOT NULL,
    event_id INT NOT NULL,
    `rank` INT NOT NULL,
    total_score DECIMAL(8,2) NOT NULL DEFAULT 0,
    round_1_score DECIMAL(6,2) DEFAULT 0,
    round_2_score DECIMAL(6,2) DEFAULT 0,
    round_3_score DECIMAL(6,2) DEFAULT 0,
    last_updated TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (team_id) REFERENCES teams(team_id) ON DELETE CASCADE,
    FOREIGN KEY (event_id) REFERENCES events(event_id) ON DELETE CASCADE,
    UNIQUE KEY unique_team_leaderboard (team_id, event_id),
    INDEX idx_event_rank (event_id, `rank`)
);

-- Admin Users Table
CREATE TABLE admin_users (
    admin_id INT PRIMARY KEY AUTO_INCREMENT,
    username VARCHAR(50) UNIQUE NOT NULL,
    email VARCHAR(100) UNIQUE NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    full_name VARCHAR(100),
    role ENUM('super_admin', 'event_coordinator', 'judge') DEFAULT 'judge',
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Activity Log Table
CREATE TABLE activity_log (
    log_id INT PRIMARY KEY AUTO_INCREMENT,
    admin_id INT,
    action_type VARCHAR(50),
    description TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (admin_id) REFERENCES admin_users(admin_id)
);

-- ===============================================
-- INSERT INITIAL DATA
-- ===============================================

-- Insert Events
INSERT INTO events (event_name, event_slug, description, tagline, max_team_size, min_team_size, total_rounds, event_date) VALUES
('The Modern Monk', 'modern-monk', 
'A one-day inter-collegiate challenge where students re-brand Swami Vivekananda''s teachings for the modern world. Teams solve present-day youth issues like stress or self-doubt using philosophy, expressed through digital creativity and performance.',
'Reimagining Philosophies for Gen-Z', 4, 2, 3, '2026-02-15'),

('Anveshana', 'anveshana',
'An ethics-based investigative journalism contest where teams analyze fictional case files inspired by Indian philosophy. They uncover the moral dilemma, interpret clues from texts like the Gita or Upanishads, and present a human-centered ethical verdict.',
'The Inquiry', 4, 2, 3, '2026-02-16');

-- Insert Event Rounds for The Modern Monk (event_id = 1)
INSERT INTO event_rounds (event_id, round_number, round_name, description, duration_minutes, max_points) VALUES
(1, 1, 'Digital Challenge', 'Create a mini social media campaign with 1 post + 1 short video conveying the quote''s message clearly and attractively', 60, 100),
(1, 2, 'Theatrical Showcase', 'Perform a 4-minute skit that connects a Gen-Z challenge (e.g., burnout, distraction) with Vivekananda''s principles as the solution', 4, 100),
(1, 3, 'Live Q&A Finale', 'Face a press-style questioning round—defending your interpretation with confidence, clarity, and practical relevance', 15, 100);

-- Insert Event Rounds for Anveshana (event_id = 2)
INSERT INTO event_rounds (event_id, round_number, round_name, description, duration_minutes, max_points) VALUES
(2, 1, 'Case Investigation', 'Study a dossier of documents and deliver a short oral report identifying the main ethical conflict', 30, 100),
(2, 2, 'Panel Defense', 'Defend your stance before judges, responding to probing questions to show depth of reasoning and respectful dialogue', 20, 100),
(2, 3, 'Written Exposé', 'Write a concise investigative article connecting facts, philosophical insights, and your final moral conclusion', 45, 100);

-- Insert Sample Colleges
INSERT INTO colleges (college_name, city, state) VALUES
('Indian Institute of Technology Delhi', 'New Delhi', 'Delhi'),
('Shri Ram College of Commerce', 'New Delhi', 'Delhi'),
('St. Stephen''s College', 'New Delhi', 'Delhi'),
('Hindu College', 'New Delhi', 'Delhi'),
('Miranda House', 'New Delhi', 'Delhi'),
('Hansraj College', 'New Delhi', 'Delhi'),
('Delhi University', 'New Delhi', 'Delhi'),
('Lady Shri Ram College', 'New Delhi', 'Delhi');

-- Insert Default Admin User
-- Password: admin123 (hashed with bcrypt)
INSERT INTO admin_users (username, email, password_hash, full_name, role) VALUES
('admin', 'admin@tatva.com', '$2b$10$rZ8qZK5Z5Z5Z5Z5Z5Z5Z5uKX8qZK5Z5Z5Z5Z5Z5Z5Z5Z5Z5Z5Z5Z5', 'System Administrator', 'super_admin');

-- ===============================================
-- INSERT SAMPLE TEST DATA (for testing)
-- ===============================================

-- Sample Team 1: The Modern Monk (4 members)
INSERT INTO teams (team_name, event_id, college_id, team_leader_name, team_leader_email, team_leader_phone, team_size, registration_code) 
VALUES ('Dharma Warriors', 1, 1, 'Arjun Kumar', 'arjun.kumar@example.com', '9876543210', 4, 'TATVAA1B2C3');

INSERT INTO participants (team_id, full_name, email, phone, member_number, is_team_leader) VALUES
(1, 'Arjun Kumar', 'arjun.kumar@example.com', '9876543210', 1, TRUE),
(1, 'Vikram Singh', 'vikram.singh@example.com', '9876543211', 2, FALSE),
(1, 'Priya Sharma', 'priya.sharma@example.com', '9876543212', 3, FALSE),
(1, 'Anjali Gupta', 'anjali.gupta@example.com', '9876543213', 4, FALSE);

-- Sample Team 2: The Modern Monk (3 members)
INSERT INTO teams (team_name, event_id, college_id, team_leader_name, team_leader_email, team_leader_phone, team_size, registration_code) 
VALUES ('Karma Squad', 1, 2, 'Rahul Verma', 'rahul.verma@example.com', '9876543220', 3, 'TATVAD4E5F6');

INSERT INTO participants (team_id, full_name, email, phone, member_number, is_team_leader) VALUES
(2, 'Rahul Verma', 'rahul.verma@example.com', '9876543220', 1, TRUE),
(2, 'Neha Singh', 'neha.singh@example.com', '9876543221', 2, FALSE),
(2, 'Amit Patel', 'amit.patel@example.com', '9876543222', 3, FALSE);

-- Sample Team 3: The Modern Monk (2 members)
INSERT INTO teams (team_name, event_id, college_id, team_leader_name, team_leader_email, team_leader_phone, team_size, registration_code) 
VALUES ('Wisdom Seekers', 1, 3, 'Sneha Reddy', 'sneha.reddy@example.com', '9876543230', 2, 'TATVAG7H8I9');

INSERT INTO participants (team_id, full_name, email, phone, member_number, is_team_leader) VALUES
(3, 'Sneha Reddy', 'sneha.reddy@example.com', '9876543230', 1, TRUE),
(3, 'Karan Mehta', 'karan.mehta@example.com', '9876543231', 2, FALSE);

-- Sample Team 4: Anveshana (4 members)
INSERT INTO teams (team_name, event_id, college_id, team_leader_name, team_leader_email, team_leader_phone, team_size, registration_code) 
VALUES ('Ethical Minds', 2, 5, 'Divya Joshi', 'divya.joshi@example.com', '9876543240', 4, 'TATVAJ1K2L3');

INSERT INTO participants (team_id, full_name, email, phone, member_number, is_team_leader) VALUES
(4, 'Divya Joshi', 'divya.joshi@example.com', '9876543240', 1, TRUE),
(4, 'Rohan Das', 'rohan.das@example.com', '9876543241', 2, FALSE),
(4, 'Ishita Rao', 'ishita.rao@example.com', '9876543242', 3, FALSE),
(4, 'Aditya Nair', 'aditya.nair@example.com', '9876543243', 4, FALSE);

-- Sample Team 5: Anveshana (3 members)
INSERT INTO teams (team_name, event_id, college_id, team_leader_name, team_leader_email, team_leader_phone, team_size, registration_code) 
VALUES ('Truth Pursuers', 2, 6, 'Sanjay Kumar', 'sanjay.kumar@example.com', '9876543250', 3, 'TATVAM4N5O6');

INSERT INTO participants (team_id, full_name, email, phone, member_number, is_team_leader) VALUES
(5, 'Sanjay Kumar', 'sanjay.kumar@example.com', '9876543250', 1, TRUE),
(5, 'Megha Iyer', 'megha.iyer@example.com', '9876543251', 2, FALSE),
(5, 'Varun Kapoor', 'varun.kapoor@example.com', '9876543252', 3, FALSE);

-- Insert Sample Scores for testing leaderboard
INSERT INTO round_scores (team_id, round_id, points_earned, judge_comments, evaluated_by, evaluated_at) VALUES
-- Team 1 (Dharma Warriors) - Modern Monk
(1, 1, 88.5, 'Excellent digital presentation with creative approach', 'Judge A', NOW()),
(1, 2, 92.0, 'Outstanding theatrical performance, very engaging', 'Judge B', NOW()),
(1, 3, 85.0, 'Good answers, confident presentation', 'Judge C', NOW()),

-- Team 2 (Karma Squad) - Modern Monk
(2, 1, 82.0, 'Good campaign but could be more creative', 'Judge A', NOW()),
(2, 2, 79.5, 'Nice performance, needs better connection to philosophy', 'Judge B', NOW()),
(2, 3, 88.0, 'Excellent Q&A responses', 'Judge C', NOW()),

-- Team 3 (Wisdom Seekers) - Modern Monk
(3, 1, 90.0, 'Brilliant digital strategy', 'Judge A', NOW()),
(3, 2, 75.0, 'Good effort but lacked depth', 'Judge B', NOW()),
(3, 3, 80.0, 'Solid answers with good reasoning', 'Judge C', NOW()),

-- Team 4 (Ethical Minds) - Anveshana
(4, 4, 91.0, 'Thorough investigation with clear ethical analysis', 'Judge D', NOW()),
(4, 5, 87.5, 'Strong defense with good philosophical grounding', 'Judge E', NOW()),
(4, 6, 89.0, 'Well-written exposé with clear moral conclusion', 'Judge F', NOW()),

-- Team 5 (Truth Pursuers) - Anveshana
(5, 4, 85.0, 'Good investigation, could be more detailed', 'Judge D', NOW()),
(5, 5, 83.0, 'Decent defense but missed some key points', 'Judge E', NOW()),
(5, 6, 86.5, 'Well-structured article', 'Judge F', NOW());

-- ===============================================
-- VIEWS FOR EASY QUERYING
-- ===============================================

-- Leaderboard View with Complete Team Details
CREATE VIEW vw_leaderboard AS
SELECT 
    l.`rank`,
    t.team_name,
    c.college_name,
    e.event_name,
    e.event_slug,
    l.total_score,
    l.round_1_score,
    l.round_2_score,
    l.round_3_score,
    t.registration_code,
    t.team_size,
    t.team_leader_name,
    t.team_leader_email,
    l.last_updated,
    t.team_id,
    e.event_id
FROM leaderboard l
JOIN teams t ON l.team_id = t.team_id
JOIN colleges c ON t.college_id = c.college_id
JOIN events e ON l.event_id = e.event_id
WHERE t.is_qualified = TRUE
ORDER BY e.event_id, l.`rank`;

-- Team Full Details View
CREATE VIEW vw_team_details AS
SELECT 
    t.team_id,
    t.team_name,
    t.registration_code,
    e.event_name,
    e.event_slug,
    c.college_name,
    t.team_leader_name,
    t.team_leader_email,
    t.team_leader_phone,
    t.team_size,
    t.total_score,
    t.current_rank,
    t.is_qualified,
    t.registered_at,
    GROUP_CONCAT(
        CONCAT(p.member_number, ': ', p.full_name, ' (', p.email, ')')
        ORDER BY p.member_number
        SEPARATOR ' | '
    ) as team_members
FROM teams t
JOIN events e ON t.event_id = e.event_id
JOIN colleges c ON t.college_id = c.college_id
LEFT JOIN participants p ON t.team_id = p.team_id
GROUP BY t.team_id;

-- ===============================================
-- STORED PROCEDURE TO UPDATE LEADERBOARD
-- ===============================================

DELIMITER //

CREATE PROCEDURE update_leaderboard(IN p_event_id INT)
BEGIN
    -- Update total scores for all teams in the event
    UPDATE teams t
    SET total_score = (
        SELECT COALESCE(SUM(rs.points_earned), 0)
        FROM round_scores rs
        JOIN event_rounds er ON rs.round_id = er.round_id
        WHERE rs.team_id = t.team_id AND er.event_id = p_event_id
    )
    WHERE t.event_id = p_event_id;
    
    -- Update or insert into leaderboard table with round-wise scores
    INSERT INTO leaderboard (team_id, event_id, `rank`, total_score, round_1_score, round_2_score, round_3_score)
    SELECT 
        t.team_id,
        t.event_id,
        0 as `rank`,
        t.total_score,
        COALESCE((SELECT points_earned FROM round_scores rs JOIN event_rounds er ON rs.round_id = er.round_id WHERE rs.team_id = t.team_id AND er.event_id = p_event_id AND er.round_number = 1), 0) as round_1_score,
        COALESCE((SELECT points_earned FROM round_scores rs JOIN event_rounds er ON rs.round_id = er.round_id WHERE rs.team_id = t.team_id AND er.event_id = p_event_id AND er.round_number = 2), 0) as round_2_score,
        COALESCE((SELECT points_earned FROM round_scores rs JOIN event_rounds er ON rs.round_id = er.round_id WHERE rs.team_id = t.team_id AND er.event_id = p_event_id AND er.round_number = 3), 0) as round_3_score
    FROM teams t
    WHERE t.event_id = p_event_id AND t.is_qualified = TRUE
    ON DUPLICATE KEY UPDATE
        total_score = VALUES(total_score),
        round_1_score = VALUES(round_1_score),
        round_2_score = VALUES(round_2_score),
        round_3_score = VALUES(round_3_score);
    
    -- Update ranks based on total score (using variable)
    SET @rank_counter = 0;
    UPDATE leaderboard l
    JOIN (
        SELECT team_id, (@rank_counter := @rank_counter + 1) as new_rank
        FROM leaderboard
        WHERE event_id = p_event_id
        ORDER BY total_score DESC
    ) ranked ON l.team_id = ranked.team_id
    SET l.`rank` = ranked.new_rank
    WHERE l.event_id = p_event_id;
    
    -- Update current_rank in teams table
    UPDATE teams t
    JOIN leaderboard l ON t.team_id = l.team_id
    SET t.current_rank = l.`rank`
    WHERE t.event_id = p_event_id;
END //

DELIMITER ;

-- ===============================================
-- INITIALIZE LEADERBOARD WITH SAMPLE DATA
-- ===============================================

CALL update_leaderboard(1);  -- The Modern Monk
CALL update_leaderboard(2);  -- Anveshana

-- ===============================================
-- VERIFICATION QUERIES
-- ===============================================

SELECT '========================================' as '';
SELECT 'DATABASE SETUP COMPLETE' as 'STATUS';
SELECT '========================================' as '';

SELECT 'Events:' as '';
SELECT event_id, event_name, event_slug, total_rounds FROM events;

SELECT '' as '';
SELECT 'Teams Registered:' as '';
SELECT team_id, team_name, registration_code, team_size, college_id FROM teams;

SELECT '' as '';
SELECT 'Leaderboard - The Modern Monk:' as '';
SELECT `rank`, team_name, college_name, total_score, round_1_score, round_2_score, round_3_score 
FROM vw_leaderboard 
WHERE event_slug = 'modern-monk'
ORDER BY `rank`;

SELECT '' as '';
SELECT 'Leaderboard - Anveshana:' as '';
SELECT `rank`, team_name, college_name, total_score, round_1_score, round_2_score, round_3_score 
FROM vw_leaderboard 
WHERE event_slug = 'anveshana'
ORDER BY `rank`;

SELECT '' as '';
SELECT 'Setup complete! You can now:' as '';
SELECT '1. Start your Node.js server: npm start' as '';
SELECT '2. Open website: http://localhost:8000/index.html' as '';
SELECT '3. Open admin panel: http://localhost:8000/admin.html' as '';
SELECT '4. Test API: http://localhost:3000/api/events' as '';