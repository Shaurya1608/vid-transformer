const User = require('../models/User');

const useTokens = async (req, res) => {
  try {
    const { id, role } = req.user;
    if (role !== 'USER') {
      return res.status(403).json({ message: 'Only employees can use tokens' });
    }

    const { amount } = req.body;
    if (!amount || amount <= 0) {
      return res.status(400).json({ message: 'Valid amount is required' });
    }

    const user = await User.findById(id);
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    if (user.tokenBalance < amount) {
      return res.status(400).json({ message: 'Insufficient tokens' });
    }

    user.tokenBalance -= amount;
    user.tokensUsed = (user.tokensUsed || 0) + amount;
    await user.save();

    res.json({
      message: 'Tokens used successfully',
      tokenBalance: user.tokenBalance,
      tokensUsed: user.tokensUsed
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

const getMe = async (req, res) => {
  try {
    const user = await User.findById(req.user.id);
    if (!user) return res.status(404).json({ message: 'User not found' });
    res.json({ tokenBalance: user.tokenBalance, tokensUsed: user.tokensUsed });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

module.exports = { useTokens, getMe };
