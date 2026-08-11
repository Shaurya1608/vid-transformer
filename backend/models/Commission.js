const mongoose = require('mongoose');

const commissionSchema = new mongoose.Schema({
  agencyId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Agency',
    required: true,
  },
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
  },
  paymentId: {
    type: String,
    required: true,
    unique: true, // Ensures idempotency for the same payment
  },
  tokenAmount: {
    type: Number,
    required: true,
  },
  purchaseAmount: {
    type: Number,
    required: true, // e.g. in INR base currency
  },
  commissionRate: {
    type: Number,
    default: 0.10, // 10%
  },
  commissionAmount: {
    type: Number,
    required: true,
  },
  status: {
    type: String,
    enum: ['credited'],
    default: 'credited',
  }
}, { timestamps: true });

module.exports = mongoose.model('Commission', commissionSchema);
