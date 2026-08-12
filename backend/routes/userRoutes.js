const express = require('express');
const router = express.Router();
const { useTokens } = require('../controllers/userController');
const { protect } = require('../middleware/authMiddleware');

router.post('/use-tokens', protect, useTokens);

module.exports = router;
