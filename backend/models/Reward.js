const mongoose = require('mongoose');

const rewardSchema = new mongoose.Schema({
  superadminId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Superadmin',
    required: true,
  },
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: false,
  },
  agencyId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Agency',
    required: false,
  },
  sparkAmount: {
    type: Number,
    required: true,
  },
  reason: {
    type: String,
    required: true,
  }
}, { timestamps: true });

module.exports = mongoose.model('Reward', rewardSchema);
