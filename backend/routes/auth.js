// routes/auth.js  —  Admin authentication
'use strict';

const express = require('express');
const router  = express.Router();
const bcrypt  = require('bcrypt');
const { v4: uuidv4 } = require('uuid');
const db = require('../db');
const { requireAdmin } = require('../middleware/auth');

// ── POST /api/auth/login ─────────────────────────────────────
router.post('/login', async (req, res) => {
  const { username, password } = req.body;
  if (!username || !password) {
    return res.status(400).json({ error: 'Username and password are required' });
  }

  try {
    const [rows] = await db.execute(
      'SELECT * FROM users WHERE username = ? LIMIT 1',
      [String(username).trim().toLowerCase()]
    );
    const user = rows[0];

    if (!user) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }

    // First-run: if password is stored as plain text 'dahlak2026', hash it now
    let valid = false;
    if (!user.password.startsWith('$2b$') && password === user.password) {
      valid = true;
      const hashed = await bcrypt.hash(password, 12);
      await db.execute('UPDATE users SET password = ? WHERE id = ?', [hashed, user.id]);
    } else {
      valid = await bcrypt.compare(password, user.password);
    }

    if (!valid) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }

    // Create session record
    const sessionId = uuidv4();
    const expiresAt = new Date(Date.now() + 8 * 60 * 60 * 1000);

    await db.execute(
      'INSERT INTO admin_sessions (id, user_id, ip_address, user_agent, expires_at) VALUES (?,?,?,?,?)',
      [sessionId, user.id, req.ip || '', req.headers['user-agent'] || '', expiresAt]
    );
    await db.execute('UPDATE users SET last_login = NOW() WHERE id = ?', [user.id]);

    req.session.adminSessionId = sessionId;

    return res.json({
      success: true,
      user: { id: user.id, username: user.username, name: user.name, role: user.role },
    });

  } catch (err) {
    console.error('Login error:', err.message);
    return res.status(500).json({ error: 'Server error during login' });
  }
});

// ── POST /api/auth/logout ────────────────────────────────────
router.post('/logout', requireAdmin, async (req, res) => {
  try {
    const sid = req.session.adminSessionId;
    if (sid) await db.execute('DELETE FROM admin_sessions WHERE id = ?', [sid]);
    req.session.destroy(() => {});
    return res.json({ success: true });
  } catch (err) {
    return res.status(500).json({ error: 'Logout error' });
  }
});

// ── GET /api/auth/me ─────────────────────────────────────────
router.get('/me', requireAdmin, (req, res) => {
  return res.json({ user: req.admin });
});

// ── POST /api/auth/change-password ──────────────────────────
router.post('/change-password', requireAdmin, async (req, res) => {
  const { current_password, new_password } = req.body;
  if (!current_password || !new_password) {
    return res.status(400).json({ error: 'Both current and new password are required' });
  }
  if (new_password.length < 8) {
    return res.status(400).json({ error: 'New password must be at least 8 characters' });
  }

  try {
    const [[user]] = await db.execute('SELECT * FROM users WHERE id = ?', [req.admin.user_id]);
    const valid = await bcrypt.compare(current_password, user.password);
    if (!valid) return res.status(401).json({ error: 'Current password is incorrect' });

    const hashed = await bcrypt.hash(new_password, 12);
    await db.execute('UPDATE users SET password = ? WHERE id = ?', [hashed, user.id]);
    return res.json({ success: true });
  } catch (err) {
    return res.status(500).json({ error: 'Server error' });
  }
});

module.exports = router;
