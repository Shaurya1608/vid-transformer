const express = require('express');
const router = express.Router();
const { createSparkOrder, createAgencySparkOrder, razorpayWebhook, verifySparkOrder } = require('../controllers/paymentController');
const { protect } = require('../middleware/authMiddleware');

router.post('/create-spark-order', protect, createSparkOrder);
router.post('/agency-spark-order', protect, createAgencySparkOrder);
router.post('/verify-spark-order', protect, verifySparkOrder);
router.post('/webhook', razorpayWebhook);

module.exports = router;
