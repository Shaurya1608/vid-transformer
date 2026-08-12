const express = require('express');
const router = express.Router();
const { createTokenOrder, createAgencyTokenOrder, razorpayWebhook } = require('../controllers/paymentController');
const { protect } = require('../middleware/authMiddleware');

router.post('/create-token-order', protect, createTokenOrder);
router.post('/agency-token-order', protect, createAgencyTokenOrder);
router.post('/webhook', razorpayWebhook);

module.exports = router;
