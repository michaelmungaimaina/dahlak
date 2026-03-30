// routes/quotes.js
const express   = require('express');
const router    = express.Router();
const { body, validationResult } = require('express-validator');
const rateLimit = require('express-rate-limit');
const db        = require('../db');
const { requireAdmin }          = require('../middleware/auth');
const { sendClientThankYou, sendAdminNotification } = require('../mailer');

// Rate limit: 10 quote submissions per 15 min per IP
const quoteRateLimit = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: parseInt(process.env.QUOTE_RATE_LIMIT_MAX) || 10,
  message: { error: 'Too many requests. Please try again later.' },
});

// ─── PUBLIC: Submit quote ──────────────────────────────────────────
router.post('/submit',
  quoteRateLimit,
  [
    body('name').trim().notEmpty().withMessage('Name is required').isLength({ max: 160 }),
    body('phone').trim().notEmpty().withMessage('Phone is required').isLength({ max: 30 }),
    body('email').trim().isEmail().withMessage('Valid email required').normalizeEmail(),
    body('company').trim().optional().isLength({ max: 200 }),
    body('project_type').trim().optional().isLength({ max: 100 }),
    body('project_size').trim().optional().isLength({ max: 100 }),
    body('notes').trim().optional().isLength({ max: 2000 }),
  ],
  async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(422).json({ errors: errors.array() });
    }

    const { name, company, phone, email, project_type, project_size, notes,
            utm_source, utm_medium, utm_campaign, utm_content, page_referrer } = req.body;

    try {
      const [result] = await db.execute(
        `INSERT INTO quotes
          (name, company, phone, email, project_type, project_size, notes,
           utm_source, utm_medium, utm_campaign, utm_content, page_referrer,
           ip_address, status)
         VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,'New')`,
        [name, company||'', phone, email, project_type||'', project_size||'',
         notes||'', utm_source||null, utm_medium||null, utm_campaign||null,
         utm_content||null, page_referrer||null, req.ip]
      );

      const quoteId = result.insertId;
      const quote   = { id: quoteId, name, company, phone, email, project_type, project_size, notes, utm_source, utm_medium, utm_campaign };

      // Send emails (non-blocking — don't fail the response if email fails)
      let clientEmailOk = false;
      let adminEmailOk  = false;
      try {
        await sendClientThankYou(quote);
        clientEmailOk = true;
        await db.execute('UPDATE quotes SET follow_up_sent=1 WHERE id=?', [quoteId]);
      } catch (emailErr) {
        console.error('Client email failed:', emailErr.message);
      }
      try {
        await sendAdminNotification(quote);
        adminEmailOk = true;
      } catch (emailErr) {
        console.error('Admin email failed:', emailErr.message);
      }

      // Log email status
      if (clientEmailOk) {
        await db.execute(
          'INSERT INTO email_logs (to_email, to_name, subject, template, status, quote_id) VALUES (?,?,?,?,?,?)',
          [email, name, 'Thank You — Quote Received', 'client_thank_you', 'sent', quoteId]
        ).catch(() => {});
      }

      res.json({
        success: true,
        quoteId,
        reference: `DF-${String(quoteId).padStart(5,'0')}`,
        message: 'Quote request received. We will contact you within 24 hours.',
      });

    } catch (err) {
      console.error('Quote submission error:', err);
      res.status(500).json({ error: 'Failed to submit quote. Please try again.' });
    }
  }
);

// ─── ADMIN: Get all quotes ────────────────────────────────────────
router.get('/', requireAdmin, async (req, res) => {
  const status = req.query.status;
  const page = Math.max(1, parseInt(req.query.page, 10) || 1);
  const limit = Math.max(1, parseInt(req.query.limit, 10) || 50);
  const offset = (page - 1) * limit;

  let where = '';
  const params = [];
  if (typeof status === 'string' && status && status !== 'All') {
    where = 'WHERE status = ?';
    params.push(status);
  }

  try {
    const [rows] = await db.execute(
      `SELECT * FROM quotes ${where} ORDER BY created_at DESC LIMIT ? OFFSET ?`,
      [...params, limit, offset]
    );
    const [[{ total }]] = await db.execute(
      `SELECT COUNT(*) as total FROM quotes ${where}`, params
    );
    res.json({ quotes: rows, total, page, limit });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Database error' });
  }
});

// ─── ADMIN: Get single quote ──────────────────────────────────────
router.get('/:id', requireAdmin, async (req, res) => {
  try {
    const [[quote]] = await db.execute('SELECT * FROM quotes WHERE id=?', [req.params.id]);
    if (!quote) return res.status(404).json({ error: 'Not found' });
    res.json(quote);
  } catch (err) {
    res.status(500).json({ error: 'Database error' });
  }
});

// ─── ADMIN: Update quote status/notes ────────────────────────────
router.patch('/:id', requireAdmin, async (req, res) => {
  const { status, admin_notes } = req.body;
  const valid = ['New','Contacted','In Progress','Quoted','Won','Lost'];
  if (status && !valid.includes(status)) {
    return res.status(400).json({ error: 'Invalid status' });
  }

  try {
    await db.execute(
      'UPDATE quotes SET status=COALESCE(?,status), admin_notes=COALESCE(?,admin_notes), updated_at=NOW() WHERE id=?',
      [status||null, admin_notes||null, req.params.id]
    );
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: 'Database error' });
  }
});

// ─── ADMIN: Delete quote ──────────────────────────────────────────
router.delete('/:id', requireAdmin, async (req, res) => {
  try {
    await db.execute('DELETE FROM quotes WHERE id=?', [req.params.id]);
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: 'Database error' });
  }
});

// ─── ADMIN: Stats summary ─────────────────────────────────────────
router.get('/stats/summary', requireAdmin, async (req, res) => {
  try {
    const [[stats]] = await db.execute(`
      SELECT
        COUNT(*) as total,
        SUM(status='New') as new_count,
        SUM(status='In Progress') as in_progress,
        SUM(status='Quoted') as quoted,
        SUM(status='Won') as won,
        SUM(status='Lost') as lost,
        SUM(DATE(created_at) = CURDATE()) as today
      FROM quotes
    `);
    res.json(stats);
  } catch (err) {
    res.status(500).json({ error: 'Database error' });
  }
});

module.exports = router;
