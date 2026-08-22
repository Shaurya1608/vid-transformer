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
    const users = await User.find({ agencyId: id }).sort({ createdAt: -1 });
    const totalReferredUsers = users.length;
    let totalSparksUsed = 0;
    const referredUsers = users.map(u => {
      totalSparksUsed += (u.sparksUsed || 0);
      return {
        id: u._id,
        name: u.name,
        email: u.email,
        sparkBalance: u.sparkBalance,
        sparksUsed: u.sparksUsed || 0,
        createdAt: u.createdAt
      };
    });

    // ROI Calculations
    const hoursSaved = totalSparksUsed * 2;
    const valueSaved = hoursSaved * 500;

    // Get commission history
    const commissions = await Commission.find({ agencyId: id }).sort({ createdAt: -1 });
    
    // Calculate total spark purchases made by referred users
    const totalSparkPurchases = commissions.reduce((sum, comm) => sum + comm.purchaseAmount, 0);

    // Determine Tier & Next Tier Math
    let commissionTier = 'Bronze (10%)';
    let nextTierThreshold = 10000;
    let nextTierName = 'Silver (15%)';
    
    if (totalSparkPurchases >= 50000) {
      commissionTier = 'Gold (20%)';
      nextTierThreshold = null;
      nextTierName = null;
    }
    else if (totalSparkPurchases >= 10000) {
      commissionTier = 'Silver (15%)';
      nextTierThreshold = 50000;
      nextTierName = 'Gold (20%)';
    }

    // Get active temporary links
    const activeLinks = await ReferralLink.find({ 
      agencyId: id,
      expiresAt: { $gt: new Date() }
    }).sort({ createdAt: -1 });

    res.json({
      agencyName: agency.name,
      referralCode: agency.referralCode,
      revenueBalance: agency.revenueBalance,
      sparkBalance: agency.sparkBalance || 0,
      totalReferredUsers,
      referredUsers,
      totalSparkPurchases,
      commissionTier,
      nextTierThreshold,
      nextTierName,
      totalSparksUsed,
      hoursSaved,
      valueSaved,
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

const distributeSparks = async (req, res) => {
  try {
    const { id, role } = req.user;
    if (role !== 'AGENCY') {
      return res.status(403).json({ message: 'Only agencies can distribute sparks' });
    }

    const { userId, amount } = req.body;
    if (!userId || !amount || amount <= 0) {
      return res.status(400).json({ message: 'Valid user ID and amount are required' });
    }

    const agency = await Agency.findById(id);
    if (!agency) return res.status(404).json({ message: 'Agency not found' });

    if (agency.sparkBalance < amount) {
      return res.status(400).json({ message: 'Insufficient sparks in Agency Wallet' });
    }

    const user = await User.findById(userId);
    if (!user || user.agencyId.toString() !== id) {
      return res.status(404).json({ message: 'Employee not found in your agency' });
    }

    // Deduct from agency, add to user
    agency.sparkBalance -= amount;
    await agency.save();

    user.sparkBalance += amount;
    await user.save();

    res.json({ message: 'Sparks distributed successfully', sparkBalance: agency.sparkBalance });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

module.exports = { getDashboard, generateReferralLink, distributeSparks };
