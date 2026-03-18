// routes/leads.js
const express = require('express');
const router  = express.Router();
const db      = require('../db');
const { requireAdmin } = require('../middleware/auth');

router.use(requireAdmin);

router.get('/', async (req, res) => {
  const { status } = req.query;
  let where = ''; const params = [];
  if (status && status !== 'All') { where = 'WHERE status=?'; params.push(status); }
  try {
    const [rows] = await db.execute(`SELECT * FROM leads ${where} ORDER BY created_at DESC`, params);
    res.json(rows);
  } catch (err) { res.status(500).json({ error: 'DB error' }); }
});

router.post('/', async (req, res) => {
  const { name, phone, email, interest, source, status, notes, follow_up_date } = req.body;
  if (!name) return res.status(400).json({ error: 'Name required' });
  try {
    const [r] = await db.execute(
      'INSERT INTO leads (name,phone,email,interest,source,status,notes,follow_up_date) VALUES(?,?,?,?,?,?,?,?)',
      [name, phone||'', email||'', interest||'', source||'Website', status||'New', notes||'', follow_up_date||null]
    );
    res.json({ success:true, id: r.insertId });
  } catch (err) { res.status(500).json({ error: 'DB error' }); }
});

router.patch('/:id', async (req, res) => {
  const { name, phone, email, interest, source, status, notes, follow_up_date } = req.body;
  try {
    await db.execute(
      `UPDATE leads SET
        name=COALESCE(?,name), phone=COALESCE(?,phone), email=COALESCE(?,email),
        interest=COALESCE(?,interest), source=COALESCE(?,source), status=COALESCE(?,status),
        notes=COALESCE(?,notes), follow_up_date=COALESCE(?,follow_up_date), updated_at=NOW()
       WHERE id=?`,
      [name,phone,email,interest,source,status,notes,follow_up_date||null, req.params.id]
    );
    res.json({ success:true });
  } catch (err) { res.status(500).json({ error: 'DB error' }); }
});

router.delete('/:id', async (req, res) => {
  try {
    await db.execute('DELETE FROM leads WHERE id=?', [req.params.id]);
    res.json({ success:true });
  } catch (err) { res.status(500).json({ error: 'DB error' }); }
});

module.exports = router;