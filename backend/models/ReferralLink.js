const mongoose = require('mongoose');

const referralLinkSchema = new mongoose.Schema({
  agencyId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Agency',
    required: true,
  },
  code: {
    type: String,
    required: true,
    unique: true,
    index: true,
  },
  expiresAt: {
    type: Date,
    required: true,
  }
}, { timestamps: true });

// Optional: You could add a TTL index here if you wanted the database to auto-delete them.
// For now, we rely on the strict server-side check of expiresAt during registration.

module.exports = mongoose.model('ReferralLink', referralLinkSchema);
