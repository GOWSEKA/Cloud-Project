const express = require('express');
const router = express.Router();

router.get('/:username', (req, res) => {
    res.json({ message: `Welcome ${req.params.username}` });
});

module.exports = router;
