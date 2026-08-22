const mongoose = require('mongoose');

const transactionSchema = new mongoose.Schema({
  entityId: {
    type: mongoose.Schema.Types.ObjectId,
    required: true,
    // Can be Agency ID or User ID depending on the type
  },
  entityModel: {
    type: String,
    required: true,
    enum: ['Agency', 'User'],
  },
  type: {
    type: String,
    required: true,
    enum: ['SPARK_PURCHASE', 'TOKEN_PURCHASE', 'PRODUCT_PURCHASE'],
  },
  amount: {
    type: Number, // In INR (rupees) or paise depending on how you store it. Let's store base currency (INR).
    required: true,
  },
  razorpayOrderId: {
    type: String,
  },
  razorpayPaymentId: {
    type: String,
  },
  status: {
    type: String,
    enum: ['PENDING', 'SUCCESS', 'FAILED'],
    default: 'PENDING',
  },
  metadata: {
    type: Object, // Extra data, e.g., tokenAmount or revenueShare Applied
  }
}, { timestamps: true });

module.exports = mongoose.model('Transaction', transactionSchema);
