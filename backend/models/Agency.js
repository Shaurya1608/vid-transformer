const mongoose = require('mongoose');

const agencySchema = new mongoose.Schema({
  name: {
    type: String,
    required: true,
  },
  email: {
    type: String,
    required: true,
    unique: true,
  },
  passwordHash: {
    type: String,
    required: true,
  },
  referralCode: {
    type: String,
    unique: true,
  },
  revenueBalance: {
    type: Number,
    default: 0, // Commission goes here
  },
  tokenBalance: {
    type: Number,
    default: 0, // Bulk tokens purchased by agency
  },
}, { timestamps: true });

module.exports = mongoose.model('Agency', agencySchema);
