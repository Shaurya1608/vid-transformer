const express = require('express');
const router = express.Router();
const { getDashboard, generateReferralLink, distributeSparks } = require('../controllers/agencyController');
const { protect } = require('../middleware/authMiddleware');

router.get('/dashboard', protect, getDashboard);
router.post('/generate-link', protect, generateReferralLink);
router.post('/distribute-sparks', protect, distributeSparks);

module.exports = router;
