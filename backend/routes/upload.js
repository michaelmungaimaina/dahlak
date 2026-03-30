// routes/upload.js — image upload handler
const express = require('express');
const router  = express.Router();
const multer  = require('multer');
const path    = require('path');
const fs      = require('fs');
const { requireAdmin } = require('../middleware/auth');

const UPLOAD_DIR = process.env.UPLOAD_DIR || path.join(__dirname, '../uploads');
if (!fs.existsSync(UPLOAD_DIR)) fs.mkdirSync(UPLOAD_DIR, { recursive: true });

const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, UPLOAD_DIR),
  destination: (req, file, cb) => {
    const sub = req.body.context || 'general';
    const dir = path.join(UPLOAD_DIR, sub);
    if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
    cb(null, dir);
  },
  filename: (req, file, cb) => {
    const ext  = path.extname(file.originalname).toLowerCase();
    const name = `${Date.now()}-${Math.random().toString(36).slice(2)}${ext}`;
    cb(null, name);
  },
});

const fileFilter = (req, file, cb) => {
  const allowed = ['.jpg','.jpeg','.png','.webp','.gif','.svg'];
  const ext = path.extname(file.originalname).toLowerCase();
  if (allowed.includes(ext)) cb(null, true);
  else cb(new Error('Only image files are allowed'));
};

const upload = multer({
  storage,
  fileFilter,
  limits: { fileSize: (parseInt(process.env.MAX_FILE_SIZE_MB) || 10) * 1024 * 1024 },
});

// POST /api/upload — admin only, single image
router.post('/', requireAdmin, upload.single('image'), (req, res) => {
  if (!req.file) return res.status(400).json({ error: 'No file uploaded' });
  const context = req.body.context || 'general';
  const url = `/uploads/${context}/${req.file.filename}`;
  res.json({ success: true, url, filename: req.file.filename });
});

// GET /api/upload/list  —  list all uploaded files
router.get('/list', requireAdmin, (req, res) => {
  const uploadDir = process.env.UPLOAD_DIR
    ? path.resolve(process.env.UPLOAD_DIR)
    : path.join(__dirname, '../uploads');

  const ALLOWED_EXTS = new Set(['.jpg','.jpeg','.png','.webp','.gif','.svg']);
  const BASE_URL = (process.env.BASE_URL || 'https://www.dahlakfurniture.com').replace(/\/$/, '');

  function scanDir(dir, prefix = '') {
    const results = [];
    if (!fs.existsSync(dir)) return results;
    fs.readdirSync(dir).forEach(file => {
      const full = path.join(dir, file);
      const rel  = prefix ? `${prefix}/${file}` : file;
      if (fs.statSync(full).isDirectory()) {
        results.push(...scanDir(full, rel));
      } else if (ALLOWED_EXTS.has(path.extname(file).toLowerCase())) {
        results.push({
          name: file,
          url:  `${BASE_URL}/uploads/${rel}`,
          path: rel,
          size: fs.statSync(full).size,
        });
      }
    });
    return results;
  }

  const files = scanDir(uploadDir).sort((a, b) => b.size - a.size);
  return res.json({ files, total: files.length });
});

// DELETE /api/upload/:filename  —  delete an uploaded file
router.delete('/:filename(*)', requireAdmin, (req, res) => {
  const uploadDir = process.env.UPLOAD_DIR
    ? path.resolve(process.env.UPLOAD_DIR)
    : path.join(__dirname, '../uploads');

  // Sanitise — prevent path traversal
  const relPath = req.params.filename.replace(/\.\./g, '').replace(/^\/+/, '');
  const fullPath = path.join(uploadDir, relPath);

  // Must stay inside uploads dir
  if (!fullPath.startsWith(uploadDir + path.sep) && fullPath !== uploadDir) {
    return res.status(400).json({ error: 'Invalid path' });
  }

  if (!fs.existsSync(fullPath)) return res.status(404).json({ error: 'File not found' });

  try {
    fs.unlinkSync(fullPath);
    return res.json({ success: true });
  } catch (err) {
    return res.status(500).json({ error: 'Could not delete file: ' + err.message });
  }
});

// Error handler for multer
router.use((err, req, res, next) => {
  if (err.code === 'LIMIT_FILE_SIZE') {
    return res.status(400).json({ error: `File too large. Max ${process.env.MAX_FILE_SIZE_MB || 10}MB.` });
  }
  res.status(400).json({ error: err.message });
});

module.exports = router;