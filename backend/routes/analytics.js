// routes/analytics.js
const express = require('express');
const router  = express.Router();
const db      = require('../db');
const { requireAdmin } = require('../middleware/auth');

// ─── PUBLIC: Track page view ──────────────────────────────────────
router.post('/pageview', async (req, res) => {
  const { page_name, page_path, session_id, referrer,
          utm_source, utm_medium, utm_campaign } = req.body;
  if (!page_name) return res.status(400).json({ error: 'page_name required' });

  try {
    await db.execute(
      `INSERT INTO page_views
        (page_name, page_path, session_id, ip_address, user_agent, referrer,
         utm_source, utm_medium, utm_campaign)
       VALUES (?,?,?,?,?,?,?,?,?)`,
      [page_name, page_path||'', session_id||null, req.ip,
       req.headers['user-agent']||'', referrer||'',
       utm_source||null, utm_medium||null, utm_campaign||null]
    );
    res.json({ ok: true });
  } catch (err) {
    res.status(500).json({ error: 'DB error' });
  }
});

// ─── ADMIN: Analytics summary ────────────────────────────────────
router.get('/summary', requireAdmin, async (req, res) => {
  const { days = 30 } = req.query;
  try {
    // Page views
    const [[views]] = await db.execute(
      `SELECT
        COUNT(*) as total_views,
        COUNT(DISTINCT session_id) as unique_sessions,
        COUNT(DISTINCT ip_address) as unique_ips
       FROM page_views
       WHERE viewed_at >= DATE_SUB(NOW(), INTERVAL ? DAY)`,
      [parseInt(days)]
    );

    // Views by page
    const [byPage] = await db.execute(
      `SELECT page_name, COUNT(*) as views
       FROM page_views
       WHERE viewed_at >= DATE_SUB(NOW(), INTERVAL ? DAY)
       GROUP BY page_name ORDER BY views DESC`,
      [parseInt(days)]
    );

    // Views by day (last 14 days)
    const [byDay] = await db.execute(
      `SELECT DATE(viewed_at) as date, COUNT(*) as views
       FROM page_views
       WHERE viewed_at >= DATE_SUB(NOW(), INTERVAL 14 DAY)
       GROUP BY DATE(viewed_at)
       ORDER BY date ASC`
    );

    // UTM source breakdown
    const [bySource] = await db.execute(
      `SELECT
        COALESCE(utm_source, 'Direct/Unknown') as source,
        COUNT(*) as views
       FROM page_views
       WHERE viewed_at >= DATE_SUB(NOW(), INTERVAL ? DAY)
       GROUP BY source ORDER BY views DESC LIMIT 10`,
      [parseInt(days)]
    );

    // Quote submissions per day
    const [quotesByDay] = await db.execute(
      `SELECT DATE(created_at) as date, COUNT(*) as quotes
       FROM quotes
       WHERE created_at >= DATE_SUB(NOW(), INTERVAL 14 DAY)
       GROUP BY DATE(created_at)
       ORDER BY date ASC`
    );

    // Quote stats
    const [[quoteStats]] = await db.execute(`
      SELECT
        COUNT(*) as total,
        SUM(status='New') as new_count,
        SUM(status='In Progress') as in_progress,
        SUM(status='Won') as won,
        SUM(status='Lost') as lost
      FROM quotes
      WHERE created_at >= DATE_SUB(NOW(), INTERVAL ? DAY)
    `, [parseInt(days)]);

    // Lead source breakdown
    const [leadsBySource] = await db.execute(`
      SELECT source, COUNT(*) as count
      FROM leads
      WHERE created_at >= DATE_SUB(NOW(), INTERVAL ? DAY)
      GROUP BY source ORDER BY count DESC
    `, [parseInt(days)]);

    // Recent activity log
    const [recentActivity] = await db.execute(`
      (SELECT 'Quote' as type, name as title, status, created_at FROM quotes ORDER BY created_at DESC LIMIT 5)
      UNION ALL
      (SELECT 'Lead' as type, name as title, status, created_at FROM leads ORDER BY created_at DESC LIMIT 5)
      ORDER BY created_at DESC LIMIT 10
    `);

    res.json({
      views, byPage, byDay, bySource,
      quotesByDay, quoteStats, leadsBySource,
      recentActivity,
      days: parseInt(days),
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'DB error' });
  }
});

module.exports = router;