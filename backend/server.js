// TATVA Backend API - Node.js with Express
// Install dependencies: npm install express mysql2 cors body-parser bcrypt jsonwebtoken dotenv

require('dotenv').config({ path: __dirname + '/.env' });

console.log('=== Environment Variables Check ===');
console.log('DB_HOST:', process.env.DB_HOST);
console.log('DB_USER:', process.env.DB_USER);
console.log('DB_PASSWORD:', process.env.DB_PASSWORD ? '✅ Password is set' : '❌ Password NOT set');
console.log('DB_NAME:', process.env.DB_NAME);
console.log('================================\n');

const express = require('express');
const mysql = require('mysql2/promise');
const cors = require('cors');
const bodyParser = require('body-parser');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
require('dotenv').config();

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(cors());
app.use(bodyParser.json());
app.use(bodyParser.urlencoded({ extended: true }));
app.get('/api', (req, res) => {
    res.json({
        success: true,
        message: 'TATVA API is running',
        endpoints: {
            public: [
                'GET /api/events',
                'GET /api/events/:slug',
                'GET /api/leaderboard/:eventSlug',
                'GET /api/team/:code',
                'POST /api/register'
            ],
            admin: [
                'POST /api/admin/login',
                'GET /api/admin/teams/:eventSlug',
                'POST /api/admin/score',
                'PUT /api/admin/team/:teamId/qualify'
            ]
        }
    });
});
app.use(cors({
    origin: '*',  // Allow all origins for development
    methods: ['GET', 'POST', 'PUT', 'DELETE'],
    allowedHeaders: ['Content-Type', 'Authorization']
}));
// Database Configuration
const dbConfig = {
    host: process.env.DB_HOST || '127.0.0.1',
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || 'Bucephalus18#',
    database: process.env.DB_NAME || 'tatva_db',
    socketPath: '/tmp/mysql.sock',
    waitForConnections: true,
    connectionLimit: 10,
    queueLimit: 0
};

const pool = mysql.createPool(dbConfig);

// Add this test connection code right here:
(async () => {
    try {
        const connection = await pool.getConnection();
        console.log('✅ Database connected successfully!');
        console.log('📊 Testing query...');
        
        const [rows] = await connection.query('SELECT COUNT(*) as count FROM events');
        console.log('✅ Query successful! Events count:', rows[0].count);
        
        connection.release();
    } catch (error) {
        console.error('❌ Database connection failed:');
        console.error('Error Code:', error.code);
        console.error('Error Message:', error.message);
        console.error('SQL State:', error.sqlState);
        console.error('\nFull dbConfig being used:');
        console.error({
            host: dbConfig.host,
            user: dbConfig.user,
            database: dbConfig.database,
            password: '****'
        });
    }
})();

// Helper function to generate registration code
function generateRegistrationCode() {
    return 'TATVA' + Math.random().toString(36).substr(2, 6).toUpperCase();
}

// ==================== PUBLIC API ENDPOINTS ====================

// Get all events
app.get('/api/events', async (req, res) => {
    try {
        const [events] = await pool.query(`
            SELECT event_id, event_name, event_slug, description, tagline,
                   max_team_size, min_team_size, total_rounds, is_active,
                   registration_open, registration_deadline, event_date
            FROM events
            WHERE is_active = TRUE
        `);
        res.json({ success: true, data: events });
    } catch (error) {
        res.status(500).json({ success: false, error: error.message });
    }
});

// Get event details with rounds
app.get('/api/events/:slug', async (req, res) => {
    try {
        const [events] = await pool.query(`
            SELECT * FROM events WHERE event_slug = ? AND is_active = TRUE
        `, [req.params.slug]);

        if (events.length === 0) {
            return res.status(404).json({ success: false, error: 'Event not found' });
        }

        const [rounds] = await pool.query(`
            SELECT * FROM event_rounds 
            WHERE event_id = ? AND is_active = TRUE
            ORDER BY round_number
        `, [events[0].event_id]);

        res.json({ 
            success: true, 
            data: {
                ...events[0],
                rounds: rounds
            }
        });
    } catch (error) {
        res.status(500).json({ success: false, error: error.message });
    }
});

// Get leaderboard for an event
app.get('/api/leaderboard/:eventSlug', async (req, res) => {
    try {
        const [leaderboard] = await pool.query(`
            SELECT 
                l.rank,
                t.team_name,
                c.college_name,
                l.total_score,
                l.round_1_score,
                l.round_2_score,
                l.round_3_score,
                t.registration_code
            FROM leaderboard l
            JOIN teams t ON l.team_id = t.team_id
            JOIN colleges c ON t.college_id = c.college_id
            JOIN events e ON l.event_id = e.event_id
            WHERE e.event_slug = ? AND t.is_qualified = TRUE
            ORDER BY l.rank
        `, [req.params.eventSlug]);

        res.json({ success: true, data: leaderboard });
    } catch (error) {
        res.status(500).json({ success: false, error: error.message });
    }
});

// Get team details by registration code
app.get('/api/team/:code', async (req, res) => {
    try {
        const [teams] = await pool.query(`
            SELECT 
                t.*,
                e.event_name,
                e.event_slug,
                c.college_name,
                l.rank,
                l.total_score,
                l.round_1_score,
                l.round_2_score,
                l.round_3_score
            FROM teams t
            JOIN events e ON t.event_id = e.event_id
            JOIN colleges c ON t.college_id = c.college_id
            LEFT JOIN leaderboard l ON t.team_id = l.team_id
            WHERE t.registration_code = ?
        `, [req.params.code]);

        if (teams.length === 0) {
            return res.status(404).json({ success: false, error: 'Team not found' });
        }

        const [participants] = await pool.query(`
            SELECT full_name, email, phone, is_team_leader
            FROM participants
            WHERE team_id = ?
            ORDER BY is_team_leader DESC
        `, [teams[0].team_id]);

        res.json({ 
            success: true, 
            data: {
                ...teams[0],
                participants: participants
            }
        });
    } catch (error) {
        res.status(500).json({ success: false, error: error.message });
    }
});

// Register a new team
app.post('/api/register', async (req, res) => {
    const connection = await pool.getConnection();
    
    try {
        await connection.beginTransaction();

        const {
            eventSlug,
            teamName,
            collegeName,
            leaderName,
            leaderEmail,
            leaderPhone,
            participants
        } = req.body;

        // Validate required fields
        if (!eventSlug || !teamName || !collegeName || !leaderName || !leaderEmail) {
            throw new Error('Missing required fields');
        }

        // Get event
        const [events] = await connection.query(
            'SELECT event_id, min_team_size, max_team_size, registration_open FROM events WHERE event_slug = ?',
            [eventSlug]
        );

        if (events.length === 0) {
            throw new Error('Event not found');
        }

        if (!events[0].registration_open) {
            throw new Error('Registration is closed for this event');
        }

        // Validate team size
        const teamSize = participants ? participants.length : 1;
        if (teamSize < events[0].min_team_size || teamSize > events[0].max_team_size) {
            throw new Error(`Team size must be between ${events[0].min_team_size} and ${events[0].max_team_size}`);
        }

        // Get or create college
        let [colleges] = await connection.query(
            'SELECT college_id FROM colleges WHERE college_name = ?',
            [collegeName]
        );

        let collegeId;
        if (colleges.length === 0) {
            const [result] = await connection.query(
                'INSERT INTO colleges (college_name) VALUES (?)',
                [collegeName]
            );
            collegeId = result.insertId;
        } else {
            collegeId = colleges[0].college_id;
        }

        // Generate unique registration code
        let registrationCode;
        let codeExists = true;
        while (codeExists) {
            registrationCode = generateRegistrationCode();
            const [existing] = await connection.query(
                'SELECT team_id FROM teams WHERE registration_code = ?',
                [registrationCode]
            );
            codeExists = existing.length > 0;
        }

        // Create team
        const [teamResult] = await connection.query(`
            INSERT INTO teams (
                team_name, event_id, college_id, team_leader_name,
                team_leader_email, team_leader_phone, registration_code
            ) VALUES (?, ?, ?, ?, ?, ?, ?)
        `, [teamName, events[0].event_id, collegeId, leaderName, leaderEmail, leaderPhone, registrationCode]);

        const teamId = teamResult.insertId;

        // Add participants
        if (participants && participants.length > 0) {
            for (const participant of participants) {
                await connection.query(`
                    INSERT INTO participants (
                        team_id, full_name, email, phone, is_team_leader
                    ) VALUES (?, ?, ?, ?, ?)
                `, [
                    teamId,
                    participant.name,
                    participant.email,
                    participant.phone || null,
                    participant.isLeader || false
                ]);
            }
        }

        // Initialize leaderboard entry
        await connection.query(`
            INSERT INTO leaderboard (team_id, event_id, rank, total_score)
            VALUES (?, ?, 999, 0)
        `, [teamId, events[0].event_id]);

        await connection.commit();

        res.json({
            success: true,
            data: {
                teamId: teamId,
                registrationCode: registrationCode,
                teamName: teamName,
                eventName: events[0].event_name
            }
        });

    } catch (error) {
        await connection.rollback();
        res.status(400).json({ success: false, error: error.message });
    } finally {
        connection.release();
    }
});

// ==================== ADMIN API ENDPOINTS ====================

// Middleware to verify JWT token
const authenticateAdmin = async (req, res, next) => {
    try {
        const token = req.headers.authorization?.split(' ')[1];
        if (!token) {
            return res.status(401).json({ success: false, error: 'No token provided' });
        }

        const decoded = jwt.verify(token, process.env.JWT_SECRET || 'tatva_secret_key');
        req.adminId = decoded.adminId;
        req.adminRole = decoded.role;
        next();
    } catch (error) {
        res.status(401).json({ success: false, error: 'Invalid token' });
    }
};

// Admin login
app.post('/api/admin/login', async (req, res) => {
    try {
        const { username, password } = req.body;

        const [admins] = await pool.query(
            'SELECT admin_id, username, password_hash, role, full_name FROM admin_users WHERE username = ? AND is_active = TRUE',
            [username]
        );

        if (admins.length === 0) {
            return res.status(401).json({ success: false, error: 'Invalid credentials' });
        }

        const admin = admins[0];
        const validPassword = await bcrypt.compare(password, admin.password_hash);

        if (!validPassword) {
            return res.status(401).json({ success: false, error: 'Invalid credentials' });
        }

        const token = jwt.sign(
            { adminId: admin.admin_id, role: admin.role },
            process.env.JWT_SECRET || 'tatva_secret_key',
            { expiresIn: '24h' }
        );

        res.json({
            success: true,
            data: {
                token: token,
                admin: {
                    id: admin.admin_id,
                    username: admin.username,
                    role: admin.role,
                    fullName: admin.full_name
                }
            }
        });

    } catch (error) {
        res.status(500).json({ success: false, error: error.message });
    }
});

// Get all teams for an event (Admin)
app.get('/api/admin/teams/:eventSlug', authenticateAdmin, async (req, res) => {
    try {
        const [teams] = await pool.query(`
            SELECT 
                t.team_id,
                t.team_name,
                t.registration_code,
                c.college_name,
                t.team_leader_name,
                t.team_leader_email,
                t.total_score,
                t.current_rank,
                t.is_qualified,
                COUNT(p.participant_id) as team_size
            FROM teams t
            JOIN colleges c ON t.college_id = c.college_id
            JOIN events e ON t.event_id = e.event_id
            LEFT JOIN participants p ON t.team_id = p.team_id
            WHERE e.event_slug = ?
            GROUP BY t.team_id
            ORDER BY t.current_rank
        `, [req.params.eventSlug]);

        res.json({ success: true, data: teams });
    } catch (error) {
        res.status(500).json({ success: false, error: error.message });
    }
});

// Update round score (Admin)
app.post('/api/admin/score', authenticateAdmin, async (req, res) => {
    const connection = await pool.getConnection();
    
    try {
        await connection.beginTransaction();

        const { teamId, roundId, points, comments } = req.body;

        // Get admin info
        const [admins] = await connection.query(
            'SELECT full_name FROM admin_users WHERE admin_id = ?',
            [req.adminId]
        );

        // Insert or update round score
        await connection.query(`
            INSERT INTO round_scores (team_id, round_id, points_earned, judge_comments, evaluated_by, evaluated_at)
            VALUES (?, ?, ?, ?, ?, NOW())
            ON DUPLICATE KEY UPDATE
                points_earned = VALUES(points_earned),
                judge_comments = VALUES(judge_comments),
                evaluated_by = VALUES(evaluated_by),
                evaluated_at = NOW()
        `, [teamId, roundId, points, comments, admins[0].full_name]);

        // Get event_id for this round
        const [rounds] = await connection.query(
            'SELECT event_id FROM event_rounds WHERE round_id = ?',
            [roundId]
        );

        if (rounds.length > 0) {
            // Update leaderboard
            await connection.query('CALL update_leaderboard(?)', [rounds[0].event_id]);
        }

        // Log activity
        await connection.query(`
            INSERT INTO activity_log (admin_id, action_type, description)
            VALUES (?, 'score_update', ?)
        `, [req.adminId, `Updated score for team ${teamId}, round ${roundId}`]);

        await connection.commit();

        res.json({ success: true, message: 'Score updated successfully' });

    } catch (error) {
        await connection.rollback();
        res.status(400).json({ success: false, error: error.message });
    } finally {
        connection.release();
    }
});

// Disqualify/Qualify team (Admin)
app.put('/api/admin/team/:teamId/qualify', authenticateAdmin, async (req, res) => {
    try {
        const { isQualified } = req.body;

        await pool.query(
            'UPDATE teams SET is_qualified = ? WHERE team_id = ?',
            [isQualified, req.params.teamId]
        );

        res.json({ success: true, message: 'Team status updated' });
    } catch (error) {
        res.status(500).json({ success: false, error: error.message });
    }
});

// ==================== SERVER START ====================

app.listen(PORT, () => {
    console.log(`🚀 TATVA API Server running on port ${PORT}`);
    console.log(`📊 Database: ${dbConfig.database}`);
    console.log(`🌐 Public API: http://localhost:${PORT}/api`);
    console.log(`🔐 Admin API: http://localhost:${PORT}/api/admin`);
});

// Graceful shutdown
process.on('SIGTERM', () => {
    console.log('SIGTERM signal received: closing HTTP server');
    pool.end();
    process.exit(0);
});