const express = require('express');
const cors = require('cors');
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const { v4: uuidv4 } = require('uuid');

const app = express();
 const PORT = process.env.PORT || 3004;

// ── Middleware ──────────────────────────────────────────────────────────────
app.use(cors());
app.use(express.json());

// 👉 ADD THIS LINE HERE
app.use('/public', express.static(path.join(__dirname, 'public')));

app.use('/uploads', express.static(path.join(__dirname, 'uploads')));
app.use(express.static(path.join(__dirname, '../frontend')));
// ── Data file paths ─────────────────────────────────────────────────────────
const DATA_DIR = path.join(__dirname, 'data');
const MESSAGES_FILE = path.join(DATA_DIR, 'messages.json');
const GALLERY_FILE = path.join(DATA_DIR, 'gallery.json');

// Ensure data files exist
if (!fs.existsSync(MESSAGES_FILE)) {
  fs.writeFileSync(MESSAGES_FILE, JSON.stringify({
    heroMessage: "Every moment with you is a treasure I hold close to my heart. You light up every room you walk into, and the world is so much brighter because you're in it. Today is YOUR day — celebrate every beautiful piece of you! 🌸",
    specialMessage: "From the very first day we met, I knew you were someone extraordinary. Your laughter is contagious, your kindness is boundless, and your spirit is absolutely radiant. Through every adventure, every late-night talk, every shared memory — you've made my life infinitely richer.\n\nYou deserve all the happiness the universe has to offer. May this birthday bring you joy that fills your heart to the brim, love that wraps around you like the warmest hug, and dreams that come true one by one.\n\nHere's to you — the most wonderful person I know. Happy Birthday, my dearest friend. 🎂✨💕",
    friendName: "Sarah",
    yourName: "Alex"
  }, null, 2));
}

if (!fs.existsSync(GALLERY_FILE)) {
  fs.writeFileSync(GALLERY_FILE, JSON.stringify([], null, 2));
}

// ── Multer config ────────────────────────────────────────────────────────────
const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, path.join(__dirname, 'uploads')),
  filename: (req, file, cb) => cb(null, `${uuidv4()}${path.extname(file.originalname)}`)
});
const upload = multer({
  storage,
  limits: { fileSize: 10 * 1024 * 1024 }, // 10MB
  fileFilter: (req, file, cb) => {
    const allowed = /jpeg|jpg|png|gif|webp/;
    cb(null, allowed.test(path.extname(file.originalname).toLowerCase()));
  }
});

// ── Routes ───────────────────────────────────────────────────────────────────

// GET all site data
app.get('/api/site-data', (req, res) => {
  const messages = JSON.parse(fs.readFileSync(MESSAGES_FILE));
  const gallery = JSON.parse(fs.readFileSync(GALLERY_FILE));
  res.json({ messages, gallery });
});

// PUT update messages
app.put('/api/messages', (req, res) => {
  const current = JSON.parse(fs.readFileSync(MESSAGES_FILE));
  const updated = { ...current, ...req.body };
  fs.writeFileSync(MESSAGES_FILE, JSON.stringify(updated, null, 2));
  res.json({ success: true, data: updated });
});

// POST upload image
app.post('/api/gallery/upload', upload.single('image'), (req, res) => {
  if (!req.file) return res.status(400).json({ error: 'No file uploaded' });
  const gallery = JSON.parse(fs.readFileSync(GALLERY_FILE));
  const newImage = {
    id: uuidv4(),
    filename: req.file.filename,
    url: `/uploads/${req.file.filename}`,
    caption: req.body.caption || '',
    uploadedAt: new Date().toISOString()
  };
  gallery.push(newImage);
  fs.writeFileSync(GALLERY_FILE, JSON.stringify(gallery, null, 2));
  res.json({ success: true, image: newImage });
});

// DELETE image
app.delete('/api/gallery/:id', (req, res) => {
  let gallery = JSON.parse(fs.readFileSync(GALLERY_FILE));
  const img = gallery.find(i => i.id === req.params.id);
  if (img) {
    const filePath = path.join(__dirname, 'uploads', img.filename);
    if (fs.existsSync(filePath)) fs.unlinkSync(filePath);
    gallery = gallery.filter(i => i.id !== req.params.id);
    fs.writeFileSync(GALLERY_FILE, JSON.stringify(gallery, null, 2));
  }
  res.json({ success: true });
});

// Serve frontend for all other routes
app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, '../frontend/index.html'));
});

app.listen(PORT, () => {
  console.log(`🎂 Birthday Website running at http://localhost:${PORT}`);
});
