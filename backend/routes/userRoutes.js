const express = require('express');
const router = express.Router();
const { useTokens, getMe } = require('../controllers/userController');
const { protect } = require('../middleware/authMiddleware');

router.post('/use-tokens', protect, useTokens);
router.get('/me', protect, getMe);

module.exports = router;
