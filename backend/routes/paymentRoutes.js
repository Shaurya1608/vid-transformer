const express = require('express');
const router = express.Router();
const { createTokenOrder, razorpayWebhook } = require('../controllers/paymentController');
const { protect } = require('../middleware/authMiddleware');

router.post('/create-token-order', protect, createTokenOrder);
router.post('/webhook', razorpayWebhook);

module.exports = router;
