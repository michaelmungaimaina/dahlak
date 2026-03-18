// server.js — Dahlak Furniture Backend
// ──────────────────────────────────────────────────────────────────
require('dotenv').config();

const express     = require('express');
const helmet      = require('helmet');
const cors        = require('cors');
const path        = require('path');
const session     = require('express-session');
const rateLimit   = require('express-rate-limit');

const app = express();

// ─── SECURITY ──────────────────────────────────────────────────────
app.use(helmet({
  contentSecurityPolicy: {
    directives: {
      defaultSrc:  ["'self'"],
      scriptSrc:   ["'self'", "'unsafe-inline'", "https://www.googletagmanager.com", "https://connect.facebook.net"],
      imgSrc:      ["'self'", "data:", "https:", "blob:"],
      styleSrc:    ["'self'", "'unsafe-inline'", "https://fonts.googleapis.com"],
      fontSrc:     ["'self'", "https://fonts.gstatic.com"],
      connectSrc:  ["'self'", "https://www.google-analytics.com"],
      frameSrc:    ["'none'"],
    },
  },
  crossOriginEmbedderPolicy: false,
}));

// ─── CORS ──────────────────────────────────────────────────────────
const ALLOWED_ORIGINS = (process.env.ALLOWED_ORIGINS || 'http://localhost:3000,https://dahlakfurniture.co.ke').split(',');
app.use(cors({
  origin: (origin, cb) => {
    if (!origin || ALLOWED_ORIGINS.includes(origin)) return cb(null, true);
    cb(new Error(`CORS: ${origin} not allowed`));
  },
  credentials: true,
}));

// ─── BODY PARSING ─────────────────────────────────────────────────
app.use(express.json({ limit: '2mb' }));
app.use(express.urlencoded({ extended: true, limit: '2mb' }));

// ─── SESSION ──────────────────────────────────────────────────────
app.use(session({
  name:   'dfs', // dahlak furniture session
  secret: process.env.SESSION_SECRET || 'dev-secret-change-me-in-production',
  resave: false,
  saveUninitialized: false,
  cookie: {
    httpOnly: true,
    secure:   process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    maxAge:   8 * 60 * 60 * 1000, // 8 hours
  },
}));

// ─── GLOBAL RATE LIMIT ─────────────────────────────────────────────
app.use('/api/', rateLimit({
  windowMs: parseInt(process.env.RATE_LIMIT_WINDOW_MS) || 15 * 60 * 1000,
  max:      parseInt(process.env.RATE_LIMIT_MAX) || 100,
  standardHeaders: true,
  legacyHeaders:   false,
  message: { error: 'Too many requests. Please slow down.' },
}));

// ─── STATIC FILES ─────────────────────────────────────────────────
const FRONTEND_DIR = path.join(__dirname, '../frontend');
const UPLOADS_DIR  = path.join(__dirname, 'uploads');

app.use(express.static(FRONTEND_DIR));
app.use('/uploads', express.static(UPLOADS_DIR, {
  maxAge:    '7d',
  etag:      true,
  setHeaders: (res) => {
    res.setHeader('Cache-Control', 'public, max-age=604800');
  },
}));

// ─── ROUTES ───────────────────────────────────────────────────────
const authRoutes       = require('./routes/auth');
const quotesRoutes     = require('./routes/quotes');
const leadsRoutes      = require('./routes/leads');
const siteVisitRoutes  = require('./routes/siteVisits');
const analyticsRoutes  = require('./routes/analytics');
const settingsRoutes   = require('./routes/settings');
const { portfolioRouter, testimonialRouter } = require('./routes/portfolio');
const uploadRoutes     = require('./routes/upload');

app.use('/api/auth',         authRoutes);
app.use('/api/quotes',       quotesRoutes);
app.use('/api/leads',        leadsRoutes);
app.use('/api/site-visits',  siteVisitRoutes);
app.use('/api/analytics',    analyticsRoutes);
app.use('/api/settings',     settingsRoutes);
app.use('/api/portfolio',    portfolioRouter);
app.use('/api/testimonials', testimonialRouter);
app.use('/api/upload',       uploadRoutes);

// ─── HEALTH CHECK ─────────────────────────────────────────────────
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', env: process.env.NODE_ENV, ts: new Date().toISOString() });
});

// ─── PACKAGES (apartment packages) ────────────────────────────────
const db = require('./db');
app.get('/api/packages', async (req, res) => {
  try {
    const [pkgs]  = await db.execute('SELECT * FROM apartment_packages WHERE is_active=1 ORDER BY sort_order');
    const [items] = await db.execute('SELECT * FROM package_items ORDER BY package_id, sort_order');
    pkgs.forEach(p => {
      p.items = items.filter(i => i.package_id === p.id).map(i => i.item_name);
    });
    res.json(pkgs);
  } catch (err) { res.status(500).json({ error: 'DB error' }); }
});

app.get('/api/solution-items', async (req, res) => {
  const { category } = req.query;
  try {
    const [rows] = await db.execute(
      category
        ? 'SELECT * FROM solution_items WHERE category=? ORDER BY sort_order'
        : 'SELECT * FROM solution_items ORDER BY category, sort_order',
      category ? [category] : []
    );
    res.json(rows);
  } catch (err) { res.status(500).json({ error: 'DB error' }); }
});

// ─── SPA FALLBACK ─────────────────────────────────────────────────
// All non-API routes serve the frontend index.html
app.get('*', (req, res) => {
  if (req.path.startsWith('/api/') || req.path.startsWith('/uploads/')) {
    return res.status(404).json({ error: 'Not found' });
  }
  res.sendFile(path.join(FRONTEND_DIR, 'index.html'));
});

// ─── ERROR HANDLER ────────────────────────────────────────────────
app.use((err, req, res, next) => {
  console.error('Unhandled error:', err);
  if (req.path.startsWith('/api/')) {
    return res.status(err.status || 500).json({ error: err.message || 'Internal server error' });
  }
  res.status(500).send('Internal Server Error');
});

// ─── START ────────────────────────────────────────────────────────
const PORT = parseInt(process.env.PORT) || 3000;
app.listen(PORT, () => {
  console.log(`\n🌿 Dahlak Furniture server running on http://localhost:${PORT}`);
  console.log(`   Environment: ${process.env.NODE_ENV || 'development'}`);
  console.log(`   Admin:       http://localhost:${PORT}/#admin\n`);
});

module.exports = app;
