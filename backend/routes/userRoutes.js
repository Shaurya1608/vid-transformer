const express = require('express');
const router = express.Router();
const { useSparks, getMe } = require('../controllers/userController');
const { protect } = require('../middleware/authMiddleware');

router.post('/use-sparks', protect, useSparks);
router.get('/me', protect, getMe);

module.exports = router;
