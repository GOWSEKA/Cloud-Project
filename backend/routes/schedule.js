// backend/routes/schedule.js
const express = require('express');
const router = express.Router();
const fs = require('fs');
const path = require('path');

const scheduleFile = path.join(__dirname, 'schedules.json');
let schedulesDB = {};

if (fs.existsSync(scheduleFile)) {
  try {
    const data = fs.readFileSync(scheduleFile, 'utf-8');
    schedulesDB = JSON.parse(data);
  } catch (err) {
    console.error("Error reading schedules.json:", err);
    schedulesDB = {};
  }
}

function saveSchedules() {
  try {
    fs.writeFileSync(scheduleFile, JSON.stringify(schedulesDB, null, 2), 'utf-8');
  } catch (err) {
    console.error("Error writing schedules.json:", err);
  }
}

// Generate short unique ID
function generateId() {
  return Date.now().toString(36) + Math.random().toString(36).substr(2, 5);
}

// Add schedule
router.post('/add', (req, res) => {
  const { username, name, date, description } = req.body;
  if (!username || !name || !date) {
    return res.status(400).json({ error: "Username, name, and date are required" });
  }

  if (!schedulesDB[username]) schedulesDB[username] = [];
  schedulesDB[username].push({
    id: generateId(),
    name,
    date,
    description
  });
  saveSchedules();
  res.json({ success: true });
});

// Get schedules (only future)
router.get('/:username', (req, res) => {
  const username = req.params.username;
  const now = new Date();
  const userSchedules = schedulesDB[username] || [];
  const future = userSchedules.filter(s => new Date(s.date) >= now);
  res.json(future);
});

// ✅ Delete by ID
router.delete('/delete/:username/:id', (req, res) => {
  const { username, id } = req.params;
  if (!schedulesDB[username]) return res.status(404).json({ error: 'User not found' });

  const before = schedulesDB[username].length;
  schedulesDB[username] = schedulesDB[username].filter(s => s.id !== id);

  if (schedulesDB[username].length < before) {
    saveSchedules();
    res.json({ success: true });
  } else {
    res.status(404).json({ error: 'Schedule not found' });
  }
});

module.exports = router;