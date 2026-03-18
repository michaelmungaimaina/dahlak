// middleware/auth.js — session-based admin authentication
const db = require('../db');

/**
 * Require admin session. Attach req.admin with user info.
 */
async function requireAdmin(req, res, next) {
  const sessionId = req.session?.adminSessionId;
  if (!sessionId) {
    return res.status(401).json({ error: 'Not authenticated' });
  }

  try {
    const [rows] = await db.execute(
      `SELECT s.id, u.id as user_id, u.username, u.name, u.role
       FROM admin_sessions s
       JOIN users u ON u.id = s.user_id
       WHERE s.id = ? AND s.expires_at > NOW()`,
      [sessionId]
    );

    if (!rows.length) {
      req.session.adminSessionId = null;
      return res.status(401).json({ error: 'Session expired' });
    }

    req.admin = rows[0];
    next();
  } catch (err) {
    console.error('Auth middleware error:', err);
    res.status(500).json({ error: 'Authentication error' });
  }
}

module.exports = { requireAdmin };