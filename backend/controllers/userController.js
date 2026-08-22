const User = require('../models/User');
const Transaction = require('../models/Transaction');
const crypto = require('crypto');

const ACTION_PRICES = {
  'transcribe_1hr': 100,
  'generate_clip': 8,
  'ai_thumbnail': 12,
  'social_post': 15,
  'youtube_import': 75,
  'ai_chat': 2,
  'priority_render': 25
};

const useSparks = async (req, res) => {
  try {
    const { id, role } = req.user;
    if (role !== 'USER') {
      return res.status(403).json({ message: 'Only employees can use sparks' });
    }

    const { actionId } = req.body;
    
    if (!actionId || !ACTION_PRICES[actionId]) {
      return res.status(400).json({ message: 'Valid actionId is required' });
    }

    const amount = ACTION_PRICES[actionId];

    const user = await User.findById(id);
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    if (user.sparkBalance < amount) {
      return res.status(400).json({ message: 'Insufficient sparks' });
    }

    const now = new Date();
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    let streakBonus = 0;
    let hitMilestone = false;

    if (user.lastActionDate) {
      const lastDate = new Date(user.lastActionDate);
      const lastDay = new Date(lastDate.getFullYear(), lastDate.getMonth(), lastDate.getDate());
      
      const diffTime = today - lastDay;
      const diffDays = Math.floor(diffTime / (1000 * 60 * 60 * 24));
      
      if (diffDays === 1) {
        user.currentStreak = (user.currentStreak || 0) + 1;
        
        // Milestones: 3, 7, 14, 30 days
        if ([3, 7, 14, 30].includes(user.currentStreak)) {
          hitMilestone = true;
          streakBonus = 50 * user.currentStreak;
          user.sparkBalance += streakBonus;
          
          await Transaction.create({
            entityId: user._id,
            entityModel: 'User',
            type: 'STREAK_BONUS',
            amount: 0,
            status: 'COMPLETED',
            metadata: { sparkAmount: streakBonus, streakDays: user.currentStreak }
          });
        }
      } else if (diffDays > 1) {
        user.currentStreak = 1;
      }
    } else {
      user.currentStreak = 1;
    }

    user.lastActionDate = now;
    user.sparkBalance -= amount;
    user.sparksUsed = (user.sparksUsed || 0) + amount;
    await user.save();

    res.json({
      message: `Used ${amount} Sparks ⚡ for action: ${actionId}`,
      sparkBalance: user.sparkBalance,
      sparksUsed: user.sparksUsed,
      cost: amount,
      currentStreak: user.currentStreak,
      streakBonus: hitMilestone ? streakBonus : 0
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

const getMe = async (req, res) => {
  try {
    const user = await User.findById(req.user.id);
    if (!user) return res.status(404).json({ message: 'User not found' });
    
    // Auto-generate referral code for older users who don't have one
    if (!user.userReferralCode) {
      user.userReferralCode = crypto.randomBytes(4).toString('hex').toUpperCase();
      await user.save();
    }

    res.json({ 
      sparkBalance: user.sparkBalance, 
      sparksUsed: user.sparksUsed,
      currentStreak: user.currentStreak,
      userReferralCode: user.userReferralCode
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

module.exports = { useSparks, getMe };
