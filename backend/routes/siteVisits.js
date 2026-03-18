// routes/siteVisits.js
const express = require('express');
const router  = express.Router();
const db      = require('../db');
const { requireAdmin } = require('../middleware/auth');

router.use(requireAdmin);

router.get('/', async (req, res) => {
  try {
    const [rows] = await db.execute('SELECT * FROM site_visits ORDER BY visit_date DESC');
    res.json(rows);
  } catch (err) { res.status(500).json({ error: 'DB error' }); }
});

router.post('/', async (req, res) => {
  const { client_name, phone, visit_type, location, visit_date, status, notes, linked_quote_id } = req.body;
  if (!client_name) return res.status(400).json({ error: 'Client name required' });
  try {
    const [r] = await db.execute(
      'INSERT INTO site_visits (client_name,phone,visit_type,location,visit_date,status,notes,linked_quote_id) VALUES(?,?,?,?,?,?,?,?)',
      [client_name, phone||'', visit_type||'Showroom', location||'', visit_date||null, status||'Scheduled', notes||'', linked_quote_id||null]
    );
    res.json({ success:true, id: r.insertId });
  } catch (err) { res.status(500).json({ error: 'DB error' }); }
});

router.patch('/:id', async (req, res) => {
  const { client_name, phone, visit_type, location, visit_date, status, notes } = req.body;
  try {
    await db.execute(
      `UPDATE site_visits SET
        client_name=COALESCE(?,client_name), phone=COALESCE(?,phone),
        visit_type=COALESCE(?,visit_type), location=COALESCE(?,location),
        visit_date=COALESCE(?,visit_date), status=COALESCE(?,status),
        notes=COALESCE(?,notes), updated_at=NOW()
       WHERE id=?`,
      [client_name,phone,visit_type,location,visit_date||null,status,notes, req.params.id]
    );
    res.json({ success:true });
  } catch (err) { res.status(500).json({ error: 'DB error' }); }
});

router.delete('/:id', async (req, res) => {
  try {
    await db.execute('DELETE FROM site_visits WHERE id=?', [req.params.id]);
    res.json({ success:true });
  } catch (err) { res.status(500).json({ error: 'DB error' }); }
});

module.exports = router;