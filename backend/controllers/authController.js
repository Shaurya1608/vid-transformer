const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const crypto = require('crypto');
const Agency = require('../models/Agency');
const User = require('../models/User');
const Superadmin = require('../models/Superadmin');
const ReferralLink = require('../models/ReferralLink');
const Transaction = require('../models/Transaction');

const generateToken = (id, role) => {
  return jwt.sign({ id, role }, process.env.JWT_SECRET, {
    expiresIn: '30d',
  });
};

const registerAgency = async (req, res) => {
  try {
    const { name, email, password } = req.body;
    const agencyExists = await Agency.findOne({ email });
    if (agencyExists) return res.status(400).json({ message: 'Agency already exists' });

    const salt = await bcrypt.genSalt(10);
    const passwordHash = await bcrypt.hash(password, salt);
    const referralCode = crypto.randomBytes(4).toString('hex').toUpperCase();

    const agency = await Agency.create({ name, email, passwordHash, referralCode });
    res.status(201).json({
      _id: agency._id,
      name: agency.name,
      email: agency.email,
      referralCode: agency.referralCode,
      token: generateToken(agency._id, 'AGENCY'),
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

const registerUser = async (req, res) => {
  try {
    const { name, email, password, referralCode } = req.body;
    const userExists = await User.findOne({ email });
    if (userExists) return res.status(400).json({ message: 'User already exists' });

    let agencyId = null;
    let referredBy = null;
    let sparkBalance = 500; // Base Welcome Bonus

    // Check if it's a permanent agency code
    const agency = await Agency.findOne({ referralCode });
    
    if (agency) {
      agencyId = agency._id;
    } else {
      // Check if it's a User referral code
      const referringUser = await User.findOne({ userReferralCode: referralCode });
      if (referringUser) {
        agencyId = referringUser.agencyId;
        referredBy = referringUser._id;
        sparkBalance += 500; // Extra bonus for using a referral link
      } else {
        // Check if it's a temporary referral link
        const tempLink = await ReferralLink.findOne({ code: referralCode });
        if (!tempLink) {
          return res.status(400).json({ message: 'Invalid referral code' });
        }
        
        if (tempLink.expiresAt < new Date()) {
          return res.status(400).json({ message: 'Link has expired' });
        }
        
        agencyId = tempLink.agencyId;
      }
    }

    const salt = await bcrypt.genSalt(10);
    const passwordHash = await bcrypt.hash(password, salt);
    const userReferralCode = crypto.randomBytes(4).toString('hex').toUpperCase();

    const user = await User.create({ 
      name, 
      email, 
      passwordHash, 
      agencyId,
      userReferralCode,
      referredBy,
      sparkBalance // Welcome Bonus + optional Referral Bonus
    });

    // Log the welcome bonus transaction
    await Transaction.create({
      entityId: user._id,
      entityModel: 'User',
      type: 'WELCOME_BONUS',
      amount: 0,
      status: 'COMPLETED',
      metadata: { sparkAmount: sparkBalance }
    });

    if (referredBy) {
      // Reward the referrer
      const referrer = await User.findById(referredBy);
      referrer.sparkBalance += 1000;
      await referrer.save();

      await Transaction.create({
        entityId: referrer._id,
        entityModel: 'User',
        type: 'REFERRAL_BONUS',
        amount: 0,
        status: 'COMPLETED',
        metadata: { sparkAmount: 1000, referredUserId: user._id }
      });
    }

    res.status(201).json({
      _id: user._id,
      name: user.name,
      email: user.email,
      agencyId: user.agencyId,
      token: generateToken(user._id, 'USER'),
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

const login = async (req, res) => {
  try {
    const { email, password, role } = req.body;
    let account;
    if (role === 'AGENCY') {
      account = await Agency.findOne({ email });
    } else {
      account = await User.findOne({ email });
    }

    if (!account) return res.status(401).json({ message: 'Invalid credentials' });

    const isMatch = await bcrypt.compare(password, account.passwordHash);
    if (!isMatch) return res.status(401).json({ message: 'Invalid credentials' });

    res.json({
      _id: account._id,
      name: account.name,
      email: account.email,
      token: generateToken(account._id, role),
      ...(role === 'USER' && { agencyId: account.agencyId, sparkBalance: account.sparkBalance }),
      ...(role === 'AGENCY' && { revenueBalance: account.revenueBalance }),
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

const superadminLogin = async (req, res) => {
  try {
    const { email, password } = req.body;
    
    const account = await Superadmin.findOne({ email });
    if (!account) return res.status(401).json({ message: 'Invalid credentials' });

    const isMatch = await bcrypt.compare(password, account.passwordHash);
    if (!isMatch) return res.status(401).json({ message: 'Invalid credentials' });

    res.json({
      _id: account._id,
      name: account.name,
      email: account.email,
      token: generateToken(account._id, 'SUPERADMIN')
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

module.exports = { registerAgency, registerUser, login, superadminLogin };
