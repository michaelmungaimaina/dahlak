// routes/quotes.js  —  Quote request CRUD + email notifications
'use strict';

const express   = require('express');
const router    = express.Router();
const { body, validationResult } = require('express-validator');
const rateLimit = require('express-rate-limit');
const db        = require('../db');
const { requireAdmin }                           = require('../middleware/auth');
const { sendClientThankYou, sendAdminNotification } = require('../mailer');

// ── Per-IP rate limit for public quote submission ──────────────
const quoteLimit = rateLimit({
  windowMs: 15 * 60 * 1000,
  max:      parseInt(process.env.QUOTE_RATE_LIMIT_MAX) || 15,
  keyGenerator: (req) => req.ip,
  message: { error: 'Too many quote submissions. Please try again later.' },
});

// ══════════════════════════════════════════════════════════════
// PUBLIC  POST /api/quotes/submit
// ══════════════════════════════════════════════════════════════
router.post('/submit',
  quoteLimit,
  [
    body('name').trim().notEmpty().withMessage('Name is required').isLength({ max: 160 }),
    body('phone').trim().notEmpty().withMessage('Phone is required').isLength({ max: 30 }),
    body('email').trim().isEmail().withMessage('Valid email required').normalizeEmail(),
    body('company').trim().optional().isLength({ max: 200 }),
    body('project_type').trim().optional().isLength({ max: 100 }),
    body('project_size').trim().optional().isLength({ max: 100 }),
    body('notes').trim().optional().isLength({ max: 2000 }),
    body('source').trim().optional().isLength({ max: 80 }),
  ],
  async (req, res) => {
    // Validation
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(422).json({ success: false, errors: errors.array() });
    }

    const {
      name, company = '', phone, email,
      project_type = '', project_size = '', notes = '',
      source = 'Website',
      utm_source = null, utm_medium = null, utm_campaign = null,
      utm_content = null, page_referrer = null,
    } = req.body;

    try {
      // ── INSERT into quotes table ───────────────────────────
      const [result] = await db.execute(
        `INSERT INTO quotes
           (name, company, phone, email, project_type, project_size, notes,
            utm_source, utm_medium, utm_campaign, utm_content, page_referrer,
            ip_address, status, follow_up_sent, source)
         VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,'New',0,?)`,
        [name, company, phone, email, project_type, project_size, notes,
         utm_source, utm_medium, utm_campaign, utm_content, page_referrer,
         req.ip || '', source]
      );

      const quoteId  = result.insertId;
      const reference = `DF-${String(quoteId).padStart(5, '0')}`;
      const quote    = { id: quoteId, name, company, phone, email,
                         project_type, project_size, notes, source,
                         utm_source, utm_medium, utm_campaign };

      // ── Send emails (non-blocking) ─────────────────────────
      let emailSent = false;
      Promise.allSettled([
        sendClientThankYou(quote).then(() => {
          emailSent = true;
          return db.execute('UPDATE quotes SET follow_up_sent=1 WHERE id=?', [quoteId]);
        }),
        sendAdminNotification(quote),
      ]).then(results => {
        results.forEach((r, i) => {
          if (r.status === 'rejected') {
            console.error(`Email ${i === 0 ? 'client' : 'admin'} failed:`, r.reason?.message);
          }
        });
        // Log client email result
        const status = results[0].status === 'fulfilled' ? 'sent' : 'failed';
        const errMsg = results[0].reason?.message || null;
        db.execute(
          'INSERT INTO email_logs (to_email, to_name, subject, template, status, error_msg, quote_id) VALUES (?,?,?,?,?,?,?)',
          [email, name, `Thank You — Quote Received (${reference})`, 'client_thank_you', status, errMsg, quoteId]
        ).catch(() => {});
      });

      return res.status(201).json({
        success:   true,
        quoteId,
        reference,
        message:   'Your quote request has been received. We will contact you within 24 hours.',
      });

    } catch (err) {
      console.error('Quote submission DB error:', err.message);
      return res.status(500).json({
        success: false,
        error:   'Failed to save your request. Please call us directly or try again.',
      });
    }
  }
);

// ══════════════════════════════════════════════════════════════
// ADMIN  GET /api/quotes  —  list all quotes
// ══════════════════════════════════════════════════════════════
router.get('/', requireAdmin, async (req, res) => {
  let { status, page = 1, limit = 100 } = req.query;

  page  = parseInt(page, 10);
  limit = parseInt(limit, 10);

  if (isNaN(page) || page < 1) page = 1;
  if (isNaN(limit) || limit < 1) limit = 100;

  const offset = (page - 1) * limit;

  const params = [];
  let where = '';

  if (status && status !== 'All') {
    where = 'WHERE status = ?';
    params.push(status);
  }

  try {
    const query = `
      SELECT * FROM quotes 
      ${where} 
      ORDER BY created_at DESC 
      LIMIT ${limit} OFFSET ${offset}
    `;

    const [quotes] = await db.execute(query, params);

    const [[{ total }]] = await db.execute(
      `SELECT COUNT(*) AS total FROM quotes ${where}`,
      params
    );

    return res.json({ quotes, total, page, limit });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: 'Database error' });
  }
});

// ══════════════════════════════════════════════════════════════
// ADMIN  GET /api/quotes/stats/summary
// ══════════════════════════════════════════════════════════════
router.get('/stats/summary', requireAdmin, async (req, res) => {
  try {
    const [[stats]] = await db.execute(`
      SELECT
        COUNT(*)                            AS total,
        SUM(status = 'New')                 AS new_count,
        SUM(status = 'Contacted')           AS contacted,
        SUM(status = 'In Progress')         AS in_progress,
        SUM(status = 'Quoted')              AS quoted,
        SUM(status = 'Won')                 AS won,
        SUM(status = 'Lost')                AS lost,
        SUM(DATE(created_at) = CURDATE())   AS today
      FROM quotes
    `);
    return res.json(stats);
  } catch (err) {
    return res.status(500).json({ error: 'Database error' });
  }
});

// ══════════════════════════════════════════════════════════════
// ADMIN  GET /api/quotes/:id
// ══════════════════════════════════════════════════════════════
router.get('/:id', requireAdmin, async (req, res) => {
  try {
    const [[quote]] = await db.execute('SELECT * FROM quotes WHERE id = ?', [req.params.id]);
    if (!quote) return res.status(404).json({ error: 'Quote not found' });
    return res.json(quote);
  } catch (err) {
    return res.status(500).json({ error: 'Database error' });
  }
});

// ══════════════════════════════════════════════════════════════
// ADMIN  PATCH /api/quotes/:id  —  update status / notes
// ══════════════════════════════════════════════════════════════
router.patch('/:id', requireAdmin, async (req, res) => {
  const VALID_STATUSES = ['New','Contacted','In Progress','Quoted','Won','Lost'];
  const { status, admin_notes } = req.body;

  if (status && !VALID_STATUSES.includes(status)) {
    return res.status(400).json({ error: `Invalid status. Must be one of: ${VALID_STATUSES.join(', ')}` });
  }

  try {
    const [result] = await db.execute(
      `UPDATE quotes
       SET status      = COALESCE(?, status),
           admin_notes = COALESCE(?, admin_notes),
           updated_at  = NOW()
       WHERE id = ?`,
      [status || null, admin_notes !== undefined ? admin_notes : null, req.params.id]
    );
    if (result.affectedRows === 0) return res.status(404).json({ error: 'Quote not found' });
    return res.json({ success: true });
  } catch (err) {
    return res.status(500).json({ error: 'Database error' });
  }
});

// ══════════════════════════════════════════════════════════════
// ADMIN  DELETE /api/quotes/:id
// ══════════════════════════════════════════════════════════════
router.delete('/:id', requireAdmin, async (req, res) => {
  try {
    const [result] = await db.execute('DELETE FROM quotes WHERE id = ?', [req.params.id]);
    if (result.affectedRows === 0) return res.status(404).json({ error: 'Quote not found' });
    return res.json({ success: true });
  } catch (err) {
    return res.status(500).json({ error: 'Database error' });
  }
});

module.exports = router;
