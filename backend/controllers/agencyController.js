const Agency = require('../models/Agency');
const User = require('../models/User');
const Commission = require('../models/Commission');
const ReferralLink = require('../models/ReferralLink');
const crypto = require('crypto');

const getDashboard = async (req, res) => {
  try {
    const { id, role } = req.user;
    if (role !== 'AGENCY') {
      return res.status(403).json({ message: 'Only agencies can access this dashboard' });
    }

    const agency = await Agency.findById(id);
    if (!agency) {
      return res.status(404).json({ message: 'Agency not found' });
    }

    // Get all users referred by this agency
    const users = await User.find({ agencyId: id });
    const totalReferredUsers = users.length;

    // Get commission history
    const commissions = await Commission.find({ agencyId: id }).sort({ createdAt: -1 });
    
    // Calculate total token purchases made by referred users
    const totalTokenPurchases = commissions.reduce((sum, comm) => sum + comm.purchaseAmount, 0);

    // Get active temporary links
    const activeLinks = await ReferralLink.find({ 
      agencyId: id,
      expiresAt: { $gt: new Date() }
    }).sort({ createdAt: -1 });

    res.json({
      agencyName: agency.name,
      referralCode: agency.referralCode,
      revenueBalance: agency.revenueBalance,
      totalReferredUsers,
      totalTokenPurchases,
      commissions,
      activeLinks,
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

const generateReferralLink = async (req, res) => {
  try {
    const { id, role } = req.user;
    if (role !== 'AGENCY') {
      return res.status(403).json({ message: 'Only agencies can generate links' });
    }

    const { expiresInHours } = req.body;
    if (!expiresInHours || isNaN(expiresInHours)) {
      return res.status(400).json({ message: 'Valid expiresInHours is required' });
    }

    const agency = await Agency.findById(id);
    if (!agency) {
      return res.status(404).json({ message: 'Agency not found' });
    }

    const code = crypto.randomBytes(3).toString('hex').toUpperCase(); // 6 chars like X7K92A
    
    // Calculate expiration
    const expiresAt = new Date();
    expiresAt.setHours(expiresAt.getHours() + parseInt(expiresInHours, 10));

    const referralLink = await ReferralLink.create({
      agencyId: id,
      code,
      expiresAt
    });

    res.status(201).json(referralLink);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

module.exports = { getDashboard, generateReferralLink };
