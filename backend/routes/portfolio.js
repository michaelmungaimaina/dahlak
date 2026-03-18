// routes/portfolio.js
const express = require('express');
const router  = express.Router();
const db      = require('../db');
const { requireAdmin } = require('../middleware/auth');

// GET /api/portfolio — public
router.get('/', async (req, res) => {
  const { category } = req.query;
  let where = 'WHERE is_active=1'; const params = [];
  if (category && category !== 'All') { where += ' AND category=?'; params.push(category); }
  try {
    const [rows] = await db.execute(
      `SELECT * FROM portfolio ${where} ORDER BY sort_order, created_at DESC`, params
    );
    res.json(rows);
  } catch (err) { res.status(500).json({ error: 'DB error' }); }
});

// POST /api/portfolio — admin
router.post('/', requireAdmin, async (req, res) => {
  const { title, category, location, units, description, image_url, sort_order } = req.body;
  if (!title) return res.status(400).json({ error: 'Title required' });
  try {
    const [r] = await db.execute(
      'INSERT INTO portfolio (title,category,location,units,description,image_url,sort_order) VALUES(?,?,?,?,?,?,?)',
      [title, category||'Residential', location||'', units||'', description||'', image_url||'', sort_order||0]
    );
    res.json({ success:true, id: r.insertId });
  } catch (err) { res.status(500).json({ error: 'DB error' }); }
});

// PATCH /api/portfolio/:id — admin
router.patch('/:id', requireAdmin, async (req, res) => {
  const { title, category, location, units, description, image_url, sort_order, is_active } = req.body;
  try {
    await db.execute(
      `UPDATE portfolio SET
        title=COALESCE(?,title), category=COALESCE(?,category), location=COALESCE(?,location),
        units=COALESCE(?,units), description=COALESCE(?,description), image_url=COALESCE(?,image_url),
        sort_order=COALESCE(?,sort_order), is_active=COALESCE(?,is_active), updated_at=NOW()
       WHERE id=?`,
      [title,category,location,units,description,image_url,sort_order,is_active, req.params.id]
    );
    res.json({ success:true });
  } catch (err) { res.status(500).json({ error: 'DB error' }); }
});

// DELETE /api/portfolio/:id — admin
router.delete('/:id', requireAdmin, async (req, res) => {
  try {
    await db.execute('DELETE FROM portfolio WHERE id=?', [req.params.id]);
    res.json({ success:true });
  } catch (err) { res.status(500).json({ error: 'DB error' }); }
});

module.exports = router;


// ─── TESTIMONIALS ─────────────────────────────────────────────────────────────
// routes/testimonials.js — exported as separate module below
const testiRouter = express.Router();

testiRouter.get('/', async (req, res) => {
  try {
    const [rows] = await db.execute('SELECT * FROM testimonials WHERE is_active=1 ORDER BY sort_order');
    res.json(rows);
  } catch (err) { res.status(500).json({ error: 'DB error' }); }
});

testiRouter.post('/', requireAdmin, async (req, res) => {
  const { client_name, client_role, content, rating, avatar_url, sort_order } = req.body;
  if (!client_name || !content) return res.status(400).json({ error: 'Name and content required' });
  try {
    const [r] = await db.execute(
      'INSERT INTO testimonials (client_name,client_role,content,rating,avatar_url,sort_order) VALUES(?,?,?,?,?,?)',
      [client_name, client_role||'', content, rating||5, avatar_url||'', sort_order||0]
    );
    res.json({ success:true, id: r.insertId });
  } catch (err) { res.status(500).json({ error: 'DB error' }); }
});

testiRouter.patch('/:id', requireAdmin, async (req, res) => {
  const { client_name, client_role, content, rating, avatar_url, sort_order, is_active } = req.body;
  try {
    await db.execute(
      `UPDATE testimonials SET
        client_name=COALESCE(?,client_name), client_role=COALESCE(?,client_role),
        content=COALESCE(?,content), rating=COALESCE(?,rating),
        avatar_url=COALESCE(?,avatar_url), sort_order=COALESCE(?,sort_order),
        is_active=COALESCE(?,is_active), updated_at=NOW()
       WHERE id=?`,
      [client_name,client_role,content,rating,avatar_url,sort_order,is_active, req.params.id]
    );
    res.json({ success:true });
  } catch (err) { res.status(500).json({ error: 'DB error' }); }
});

testiRouter.delete('/:id', requireAdmin, async (req, res) => {
  try {
    await db.execute('DELETE FROM testimonials WHERE id=?', [req.params.id]);
    res.json({ success:true });
  } catch (err) { res.status(500).json({ error: 'DB error' }); }
});

module.exports.portfolioRouter    = router;
module.exports.testimonialRouter  = testiRouter;