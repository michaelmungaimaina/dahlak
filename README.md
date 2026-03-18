# Dahlak Furniture — Full Stack Website

## Project Structure

```
dahlak-furniture/
├── frontend/
│   └── index.html          ← Complete single-file website (SPA)
├── backend/
│   ├── server.js            ← Express.js main server
│   ├── db.js                ← MySQL connection pool
│   ├── mailer.js            ← Email templates + Nodemailer
│   ├── package.json
│   ├── .env.example         ← Copy to .env and fill in values
│   ├── middleware/
│   │   └── auth.js
│   └── routes/
│       ├── auth.js
│       ├── quotes.js
│       ├── leads.js
│       ├── siteVisits.js
│       ├── analytics.js
│       ├── settings.js
│       ├── portfolio.js
│       └── upload.js
└── database/
    └── schema.sql           ← Full MySQL schema + seed data
```

## Quick Start

### 1. Database
```bash
mysql -u root -p < database/schema.sql
```

### 2. Backend
```bash
cd backend && cp .env.example .env
# Edit .env with credentials
npm install && npm start
```

Server runs on http://localhost:3000

### Admin
- Footer → ⚙ Admin
- Credentials: admin / dahlak2026

## Before Going Live
- Update real phone, email, address in Contact Info
- Update social media URLs
- Enter GTM ID in Admin → Tracking
- Upload real logo via Admin → Images
- Change admin password
- Set NODE_ENV=production
