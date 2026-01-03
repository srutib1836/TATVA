# TATVA Event Management System

Complete event management platform for The Modern Monk and Anveshana events with live leaderboard, team registration, and admin panel.

## 📦 Package Contents

1. **Frontend Website** (`index.html`) - Public-facing website with registration and leaderboard
2. **Admin Panel** (`admin.html`) - Score management and team administration
3. **Backend API** (`server.js`) - RESTful API with Express.js
4. **Database Schema** (`database-schema.sql`) - MySQL database structure
5. **Configuration** (`.env` and `package.json`)

## 🚀 Quick Start Guide

### Prerequisites

- Node.js (v14 or higher)
- MySQL (v5.7 or higher)
- A web browser
- Code editor (optional)

### Step 1: Database Setup

1. Install MySQL and start the server
2. Create the database:

```bash
mysql -u root -p
```

3. Run the database schema:

```bash
mysql -u root -p < database-schema.sql
```

Or copy the contents of `database-schema.sql` and paste it into MySQL Workbench/phpMyAdmin.

### Step 2: Backend Setup

1. Create a project folder and navigate to it:

```bash
mkdir tatva-backend
cd tatva-backend
```

2. Copy `server.js` and `package.json` to this folder

3. Install dependencies:

```bash
npm install
```

4. Create `.env` file with your configuration:

```env
PORT=3000
NODE_ENV=development

DB_HOST=localhost
DB_USER=root
DB_PASSWORD=your_mysql_password
DB_NAME=tatva_db

JWT_SECRET=your_secure_random_string_here
FRONTEND_URL=http://localhost:5173
```

5. Start the server:

```bash
npm start
```

For development with auto-reload:

```bash
npm run dev
```

The API should now be running on `http://localhost:3000`

### Step 3: Frontend Setup

1. Create a separate folder for frontend:

```bash
mkdir tatva-frontend
cd tatva-frontend
```

2. Copy `index.html` (main website) and `admin.html` (admin panel) to this folder

3. Update API endpoints in both files:
   - Open each HTML file
   - Find `const API_BASE_URL = 'http://localhost:3000/api'`
   - Change if your backend runs on a different port

4. Serve the files using a local server:

**Option A: Using Python**
```bash
python -m http.server 8000
```

**Option B: Using Node.js**
```bash
npx serve .
```

**Option C: Using VS Code**
- Install "Live Server" extension
- Right-click on HTML file → "Open with Live Server"

### Step 4: Access the Application

- **Main Website**: `http://localhost:8000/index.html`
- **Admin Panel**: `http://localhost:8000/admin.html`

**Default Admin Credentials:**
- Username: `admin`
- Password: `admin123`

## 📁 File Structure

```
tatva-project/
├── backend/
│   ├── server.js           # Express API server
│   ├── package.json        # Node dependencies
│   ├── .env               # Environment configuration
│   └── database-schema.sql # MySQL schema
│
└── frontend/
    ├── index.html         # Public website
    └── admin.html        # Admin dashboard
```

## 🔌 API Endpoints

### Public Endpoints

```
GET  /api/events                    # Get all events
GET  /api/events/:slug              # Get event details
GET  /api/leaderboard/:eventSlug    # Get leaderboard
GET  /api/team/:code                # Get team by registration code
POST /api/register                  # Register new team
```

### Admin Endpoints (Require Authentication)

```
POST /api/admin/login                      # Admin login
GET  /api/admin/teams/:eventSlug          # Get all teams for event
POST /api/admin/score                     # Update round scores
PUT  /api/admin/team/:teamId/qualify      # Qualify/disqualify team
```

## 🔐 Authentication

Admin endpoints require JWT token in the Authorization header:

```
Authorization: Bearer <token>
```

Get the token by logging in through `/api/admin/login`

## 📊 Database Tables

- **events** - Event information (Modern Monk, Anveshana)
- **event_rounds** - Round details for each event
- **colleges** - College information
- **teams** - Registered teams
- **participants** - Team members
- **round_scores** - Scores for each round
- **leaderboard** - Materialized leaderboard view
- **admin_users** - Admin accounts
- **activity_log** - Admin activity tracking

## 🎯 Features

### Public Website
✅ Rustic Indian aesthetic design
✅ Detailed event information with rounds
✅ Live leaderboard with rankings
✅ Team registration with validation
✅ Registration code generation
✅ Mobile responsive

### Admin Panel
✅ Secure login system
✅ Event-wise team management
✅ Score update interface
✅ Team qualification management
✅ Search and filter teams
✅ Real-time statistics
✅ Activity logging

## 🔧 Configuration

### Database Connection

Edit `.env` file:

```env
DB_HOST=localhost      # Database host
DB_USER=root          # Database username
DB_PASSWORD=pass      # Database password
DB_NAME=tatva_db      # Database name
```

### CORS Configuration

To allow frontend from different domain, edit `server.js`:

```javascript
app.use(cors({
    origin: 'https://yourdomain.com',
    credentials: true
}));
```

### JWT Secret

Change the JWT secret in `.env` for production:

```env
JWT_SECRET=your-very-secure-random-string-min-32-characters
```

Generate a secure secret:

```bash
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

## 🚀 Deployment

### Backend (Node.js API)

**Option 1: Heroku**
```bash
heroku create tatva-api
git push heroku main
```

**Option 2: DigitalOcean/AWS/Azure**
- Deploy as Node.js application
- Set environment variables
- Configure MySQL database
- Use PM2 for process management

**Option 3: Vercel/Netlify Functions**
- Convert to serverless functions
- Use managed MySQL service

### Frontend (Static Files)

**Option 1: Netlify**
```bash
netlify deploy --prod
```

**Option 2: Vercel**
```bash
vercel --prod
```

**Option 3: GitHub Pages**
- Push to GitHub repository
- Enable GitHub Pages in settings

### Database (MySQL)

**Option 1: Managed Services**
- AWS RDS
- Google Cloud SQL
- DigitalOcean Managed Databases
- PlanetScale (Serverless)

**Option 2: Self-hosted**
- Install MySQL on VPS
- Configure remote access
- Set up backups

## 🔒 Security Checklist

Before deploying to production:

- [ ] Change default admin credentials
- [ ] Use strong JWT secret (32+ characters)
- [ ] Enable HTTPS
- [ ] Configure CORS properly
- [ ] Hash all passwords with bcrypt
- [ ] Set up database backups
- [ ] Enable rate limiting
- [ ] Validate all inputs
- [ ] Use environment variables for secrets
- [ ] Set secure cookie policies

## 🐛 Troubleshooting

### Database Connection Error

```
Error: connect ECONNREFUSED 127.0.0.1:3306
```

**Solution:** Check MySQL is running and credentials in `.env` are correct

### CORS Error

```
Access to fetch at 'http://localhost:3000' blocked by CORS policy
```

**Solution:** Add your frontend URL to CORS configuration in `server.js`

### Port Already in Use

```
Error: listen EADDRINUSE: address already in use :::3000
```

**Solution:** Change PORT in `.env` or kill the process using that port

### Admin Login Not Working

**Solution:** 
1. Check database has admin_users entry
2. Verify password is hashed with bcrypt
3. Check JWT_SECRET is set in `.env`

## 📝 API Request Examples

### Register Team

```bash
curl -X POST http://localhost:3000/api/register \
  -H "Content-Type: application/json" \
  -d '{
    "eventSlug": "modern-monk",
    "teamName": "Test Team",
    "collegeName": "Test College",
    "leaderName": "John Doe",
    "leaderEmail": "john@example.com",
    "leaderPhone": "1234567890",
    "participants": [
      {
        "name": "John Doe",
        "email": "john@example.com",
        "isLeader": true
      },
      {
        "name": "Jane Smith",
        "email": "jane@example.com"
      }
    ]
  }'
```

### Get Leaderboard

```bash
curl http://localhost:3000/api/leaderboard/modern-monk
```

### Admin Login

```bash
curl -X POST http://localhost:3000/api/admin/login \
  -H "Content-Type: application/json" \
  -d '{
    "username": "admin",
    "password": "admin123"
  }'
```

### Update Score (Admin)

```bash
curl -X POST http://localhost:3000/api/admin/score \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -d '{
    "teamId": 1,
    "roundId": 1,
    "points": 85.5,
    "comments": "Excellent presentation"
  }'
```

## 🎨 Customization

### Change Theme Colors

Edit CSS variables in HTML files:

```css
/* Main colors */
background: linear-gradient(135deg, #FFF8E1 0%, #FFE0B2 50%, #FFCC80 100%);
color: #3E2723;

/* Accent colors */
.btn-primary {
    background: #6D4C41;
    color: #FFE0B2;
}
```

### Add New Event

1. Insert into database:

```sql
INSERT INTO events (event_name, event_slug, description, ...)
VALUES ('New Event', 'new-event', 'Description', ...);
```

2. Add rounds for the event:

```sql
INSERT INTO event_rounds (event_id, round_number, round_name, ...)
VALUES (3, 1, 'Round 1', ...);
```

3. Update frontend to display the new event

## 📞 Support

For issues or questions:
- Check this README
- Review the code comments
- Test with demo data first
- Verify all environment variables

## 📄 License

This project is open source and available under the MIT License.

## 🙏 Credits

Built for TATVA - Where Ancient Wisdom Meets Modern Minds

---

**Happy Hosting! 🎉**