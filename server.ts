import express from 'express';
import { createServer as createViteServer } from 'vite';
import path from 'path';
import multer from 'multer';
import ImageKit from 'imagekit';
import jwt from 'jsonwebtoken';
import bcrypt from 'bcryptjs';
import Database from 'better-sqlite3';
import dotenv from 'dotenv';

dotenv.config();

const app = express();
const PORT = 3000;
const db = new Database('moodtune.db');

// Database Initialization
db.exec(`
  CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    email TEXT UNIQUE NOT NULL,
    password TEXT NOT NULL,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS songs (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    title TEXT NOT NULL,
    artist TEXT NOT NULL,
    mood_tag TEXT NOT NULL,
    audio_url TEXT NOT NULL,
    file_id TEXT NOT NULL,
    uploaded_by INTEGER NOT NULL,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (uploaded_by) REFERENCES users (id)
  );
`);

// ImageKit Setup
const imagekit = new ImageKit({
  publicKey: process.env.IMAGEKIT_PUBLIC_KEY || '',
  privateKey: process.env.IMAGEKIT_PRIVATE_KEY || '',
  urlEndpoint: process.env.IMAGEKIT_URL_ENDPOINT || '',
});

const upload = multer({ storage: multer.memoryStorage() });

app.use(express.json());

// Auth Middleware
const authenticateToken = (req: any, res: any, next: any) => {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];

  if (!token) return res.status(401).json({ error: 'Unauthorized' });

  jwt.verify(token, process.env.JWT_SECRET || 'secret', (err: any, user: any) => {
    if (err) return res.status(403).json({ error: 'Forbidden' });
    req.user = user;
    next();
  });
};

// --- API Routes ---

// Auth
app.post('/api/register', async (req, res) => {
  const { name, email, password } = req.body;
  try {
    const hashedPassword = await bcrypt.hash(password, 10);
    const info = db.prepare('INSERT INTO users (name, email, password) VALUES (?, ?, ?)').run(name, email, hashedPassword);
    res.json({ id: info.lastInsertRowid, name, email });
  } catch (error: any) {
    res.status(400).json({ error: error.message });
  }
});

app.post('/api/login', async (req, res) => {
  const { email, password } = req.body;
  const user: any = db.prepare('SELECT * FROM users WHERE email = ?').get(email);
  if (!user || !(await bcrypt.compare(password, user.password))) {
    return res.status(401).json({ error: 'Invalid credentials' });
  }
  const token = jwt.sign({ id: user.id, email: user.email, name: user.name }, process.env.JWT_SECRET || 'secret');
  res.json({ token, user: { id: user.id, name: user.name, email: user.email } });
});

// Songs
app.post('/api/upload-song', authenticateToken, upload.single('audio'), async (req: any, res: any) => {
  const { title, artist, moodTag } = req.body;
  const file = req.file;

  if (!file) return res.status(400).json({ error: 'No file uploaded' });

  try {
    const uploadResponse = await imagekit.upload({
      file: file.buffer,
      fileName: `${Date.now()}-${file.originalname}`,
      folder: '/moodtune-audio',
    });

    const info = db.prepare(`
      INSERT INTO songs (title, artist, mood_tag, audio_url, file_id, uploaded_by)
      VALUES (?, ?, ?, ?, ?, ?)
    `).run(title, artist, moodTag, uploadResponse.url, uploadResponse.fileId, req.user.id);

    res.json({
      id: info.lastInsertRowid,
      title,
      artist,
      moodTag,
      audioUrl: uploadResponse.url,
    });
  } catch (error: any) {
    console.error('Upload error:', error);
    res.status(500).json({ error: 'Upload failed' });
  }
});

app.get('/api/songs', authenticateToken, (req: any, res) => {
  const songs = db.prepare('SELECT * FROM songs ORDER BY created_at DESC').all();
  res.json(songs);
});

app.get('/api/songs-by-mood/:mood', authenticateToken, (req: any, res) => {
  const songs = db.prepare('SELECT * FROM songs WHERE mood_tag = ? ORDER BY created_at DESC').all(req.params.mood);
  res.json(songs);
});

app.delete('/api/song/:id', authenticateToken, async (req: any, res) => {
  const song: any = db.prepare('SELECT * FROM songs WHERE id = ? AND uploaded_by = ?').get(req.params.id, req.user.id);
  if (!song) return res.status(404).json({ error: 'Song not found or unauthorized' });

  try {
    await imagekit.deleteFile(song.file_id);
    db.prepare('DELETE FROM songs WHERE id = ?').run(req.params.id);
    res.json({ message: 'Song deleted' });
  } catch (error: any) {
    res.status(500).json({ error: 'Deletion failed' });
  }
});

// --- Vite Integration ---
async function startServer() {
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    app.use(express.static(path.join(__dirname, 'dist')));
    app.get('*', (req, res) => {
      res.sendFile(path.join(__dirname, 'dist', 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
