// routes/settings.js — site settings (key/value)
const express = require('express');
const router  = express.Router();
const db      = require('../db');
const { requireAdmin } = require('../middleware/auth');

// GET /api/settings — public (returns non-sensitive settings)
const PUBLIC_KEYS = [
  'hero_headline','hero_subtext','hero_badge','hero_bg_image',
  'about_story','about_mission','about_hero_image',
  'contact_phone','contact_whatsapp','contact_email','contact_address','contact_map_embed',
  'logo_url','logo_footer_url',
  'social_facebook','social_instagram','social_twitter','social_linkedin',
  'portfolio_banner_image','why_bg_image','cta_bg_image','quote_left_image','solutions_banner_image',
  'privacy_policy','terms_of_service',
  'gtm_id','ga4_id',
];

router.get('/', async (req, res) => {
  try {
    const placeholders = PUBLIC_KEYS.map(() => '?').join(',');
    const [rows] = await db.execute(
      `SELECT setting_key, setting_val FROM site_settings WHERE setting_key IN (${placeholders})`,
      PUBLIC_KEYS
    );
    const settings = {};
    rows.forEach(r => { settings[r.setting_key] = r.setting_val; });
    res.json(settings);
  } catch (err) {
    res.status(500).json({ error: 'DB error' });
  }
});

// GET /api/settings/all — admin only
router.get('/all', requireAdmin, async (req, res) => {
  try {
    const [rows] = await db.execute('SELECT setting_key, setting_val FROM site_settings ORDER BY setting_key');
    const settings = {};
    rows.forEach(r => { settings[r.setting_key] = r.setting_val; });
    res.json(settings);
  } catch (err) {
    res.status(500).json({ error: 'DB error' });
  }
});

// PATCH /api/settings — admin only, update multiple keys
router.patch('/', requireAdmin, async (req, res) => {
  const updates = req.body; // { key: value, ... }
  if (!updates || typeof updates !== 'object') {
    return res.status(400).json({ error: 'Body must be an object of { key: value }' });
  }

  try {
    for (const [key, val] of Object.entries(updates)) {
      await db.execute(
        'INSERT INTO site_settings (setting_key, setting_val) VALUES(?,?) ON DUPLICATE KEY UPDATE setting_val=VALUES(setting_val)',
        [key, val]
      );
    }
    res.json({ success: true, updated: Object.keys(updates).length });
  } catch (err) {
    res.status(500).json({ error: 'DB error' });
  }
});

module.exports = router;