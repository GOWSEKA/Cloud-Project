const express = require('express');
const router = express.Router();
const fs = require('fs');
const path = require('path');

const usersFile = path.join(__dirname, '../users.json');

// Register
router.post('/register', (req, res) => {
    const { username, password } = req.body;
    let users = [];
    if (fs.existsSync(usersFile)) users = JSON.parse(fs.readFileSync(usersFile));

    if (users.find(u => u.username === username)) {
        return res.status(400).json({ error: "Username exists" });
    }

    users.push({ username, password });
    fs.writeFileSync(usersFile, JSON.stringify(users));
    res.json({ message: "Registered successfully" });
});

// Login
router.post('/login', (req, res) => {
    const { username, password } = req.body;
    if (!fs.existsSync(usersFile)) return res.status(400).json({ error: "No users" });

    const users = JSON.parse(fs.readFileSync(usersFile));
    const user = users.find(u => u.username === username && u.password === password);
    if (!user) return res.status(400).json({ error: "Invalid credentials" });

    res.json({ message: "Login successful" });
});

module.exports = router;
