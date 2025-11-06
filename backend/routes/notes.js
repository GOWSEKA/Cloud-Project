// backend/routes/notes.js
const express = require('express');
const router = express.Router();
const multer = require('multer');
const fs = require('fs');
const path = require('path');

// ✅ Preserve file extensions on upload
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, 'uploads/');
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    const ext = path.extname(file.originalname).toLowerCase();
    // Only allow safe extensions (optional extra security)
    const allowedExts = ['.pdf', '.txt', '.docx', '.png', '.jpg', '.jpeg', '.gif', '.md'];
    if (ext && allowedExts.includes(ext)) {
      cb(null, 'note-' + uniqueSuffix + ext);
    } else {
      // Default to .bin if unknown (will still download)
      cb(null, 'note-' + uniqueSuffix + '.bin');
    }
  }
});

const upload = multer({ 
  storage: storage,
  limits: { fileSize: 10 * 1024 * 1024 } // 10 MB limit
});

const notesFile = path.join(__dirname, '../notes.json');

let notesDB = {};
if (fs.existsSync(notesFile)) {
  try {
    notesDB = JSON.parse(fs.readFileSync(notesFile, 'utf-8'));
  } catch (e) {
    console.error("Error reading notes.json:", e);
    notesDB = {};
  }
}

function saveNotes() {
  try {
    fs.writeFileSync(notesFile, JSON.stringify(notesDB, null, 2), 'utf-8');
  } catch (e) {
    console.error("Error writing notes.json:", e);
  }
}

function generateId() {
  return Date.now().toString(36) + Math.random().toString(36).substr(2, 5);
}

// Upload note
router.post('/upload', upload.single('note'), (req, res) => {
  if (!req.file) {
    return res.status(400).json({ error: 'No file uploaded' });
  }

  const username = req.body.username;
  const folder = req.body.folder ? req.body.folder.trim() : null;

  if (!notesDB[username]) notesDB[username] = [];
  notesDB[username].push({
    id: generateId(),
    filename: req.file.filename,
    originalname: req.file.originalname,
    folder,
    isFolder: false
  });

  saveNotes();
  res.json({ success: true });
});

// Create folder
router.post('/folder', (req, res) => {
  const { username, folder } = req.body;
  if (!folder || folder.trim() === '') {
    return res.status(400).json({ error: 'Folder name is required' });
  }

  if (!notesDB[username]) notesDB[username] = [];
  notesDB[username].push({
    id: generateId(),
    folder: folder.trim(),
    isFolder: true
  });
  saveNotes();
  res.json({ success: true });
});

// Get notes
router.get('/:username', (req, res) => {
  const username = req.params.username;
  res.json(notesDB[username] || []);
});

// Delete by ID
router.delete('/delete/:username/:id', (req, res) => {
  const { username, id } = req.params;
  if (!notesDB[username]) return res.status(404).json({ error: 'User not found' });

  const item = notesDB[username].find(n => n.id === id);
  if (!item) return res.status(404).json({ error: 'Note not found' });

  notesDB[username] = notesDB[username].filter(n => n.id !== id);

  if (!item.isFolder) {
    const filePath = path.join(__dirname, '../uploads', item.filename);
    if (fs.existsSync(filePath)) {
      fs.unlinkSync(filePath);
    }
  }

  saveNotes();
  res.json({ success: true });
});

// ✅ Rename file or folder
router.post('/rename/:username/:id', (req, res) => {
  const { username, id } = req.params;
  const { newName } = req.body;

  if (!newName || newName.trim() === '') {
    return res.status(400).json({ error: 'New name is required' });
  }

  if (!notesDB[username]) return res.status(404).json({ error: 'User not found' });

  const item = notesDB[username].find(n => n.id === id);
  if (!item) return res.status(404).json({ error: 'Item not found' });

  const isFolder = item.isFolder;
  const key = isFolder ? 'folder' : 'originalname';
  const trimmedName = newName.trim();

  // Check for duplicates (same type, different ID)
  const duplicate = notesDB[username].find(n => 
    n.isFolder === isFolder && 
    n[key] === trimmedName && 
    n.id !== id
  );

  if (duplicate) {
    return res.status(409).json({ 
      error: isFolder ? 'Folder name already exists' : 'File name already exists' 
    });
  }

  item[key] = trimmedName;
  saveNotes();
  res.json({ success: true });
});

module.exports = router;