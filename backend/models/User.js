const mongoose = require('mongoose');

const userSchema = new mongoose.Schema({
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
  sparkBalance: {
    type: Number,
    default: 0,
  },
  sparksUsed: {
    type: Number,
    default: 0,
  },
  agencyId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Agency',
    required: true, // Every user/creator is linked to an Agency
    immutable: true, // Cannot be changed once set
  },
  currentStreak: {
    type: Number,
    default: 0,
  },
  lastActionDate: {
    type: Date,
    default: null,
  },
  userReferralCode: {
    type: String,
    unique: true,
    sparse: true,
  },
  referredBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
  }
}, { timestamps: true });

module.exports = mongoose.model('User', userSchema);
