const Agency = require('../models/Agency');
const User = require('../models/User');
const Reward = require('../models/Reward');

const getDashboard = async (req, res) => {
  try {
    const totalAgencies = await Agency.countDocuments();
    const totalEmployees = await User.countDocuments();

    // Top Agencies by employee count
    const topAgencies = await User.aggregate([
      { $group: { _id: "$agencyId", employeeCount: { $sum: 1 } } },
      { $sort: { employeeCount: -1 } },
      { $limit: 10 },
      { $lookup: { from: 'agencies', localField: '_id', foreignField: '_id', as: 'agencyInfo' } },
      { $unwind: "$agencyInfo" },
      { $project: { _id: 1, employeeCount: 1, name: "$agencyInfo.name", email: "$agencyInfo.email" } }
    ]);

    // Top Employees by sparksUsed (excluding 0 if we want, but let's just sort)
    const topEmployees = await User.find({})
      .sort({ sparksUsed: -1 })
      .limit(10)
      .select('name email sparkBalance sparksUsed');

    res.json({
      totalAgencies,
      totalEmployees,
      topAgencies,
      topEmployees
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

const rewardEmployee = async (req, res) => {
  try {
    const { userId, sparkAmount, reason } = req.body;
    
    if (!userId) {
      return res.status(400).json({ message: 'User ID is required' });
    }
    
    const amount = parseInt(sparkAmount);
    if (isNaN(amount) || amount <= 0 || amount > 1000) {
      return res.status(400).json({ message: 'Spark amount must be an integer between 1 and 1000' });
    }

    if (!reason || reason.trim().length === 0) {
      return res.status(400).json({ message: 'A reason for the reward is required' });
    }

    const user = await User.findById(userId);
    if (!user) {
      return res.status(404).json({ message: 'Employee not found' });
    }

    // Increment user balance
    user.sparkBalance = (user.sparkBalance || 0) + amount;
    await user.save();

    // Audit record
    const reward = await Reward.create({
      superadminId: req.user.id,
      userId: user._id,
      sparkAmount: amount,
      reason
    });

    res.json({ message: 'Reward sent successfully', reward });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

const rewardAgency = async (req, res) => {
  try {
    const { agencyId, sparkAmount, reason } = req.body;
    
    if (!agencyId) return res.status(400).json({ message: 'Agency ID is required' });
    
    const amount = parseInt(sparkAmount);
    if (isNaN(amount) || amount <= 0 || amount > 10000) {
      return res.status(400).json({ message: 'Spark amount must be an integer between 1 and 10000' });
    }

    if (!reason || reason.trim().length === 0) {
      return res.status(400).json({ message: 'A reason for the reward is required' });
    }

    const agency = await Agency.findById(agencyId);
    if (!agency) return res.status(404).json({ message: 'Agency not found' });

    agency.sparkBalance = (agency.sparkBalance || 0) + amount;
    await agency.save();

    const reward = await Reward.create({
      superadminId: req.user.id,
      agencyId: agency._id,
      sparkAmount: amount,
      reason
    });

    res.json({ message: 'Reward sent successfully', reward });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

const getAllAgencies = async (req, res) => {
  try {
    const agencies = await Agency.aggregate([
      {
        $lookup: {
          from: 'users',
          localField: '_id',
          foreignField: 'agencyId',
          as: 'employees'
        }
      },
      {
        $project: {
          name: 1,
          email: 1,
          sparkBalance: 1,
          createdAt: 1,
          employeeCount: { $size: "$employees" }
        }
      },
      { $sort: { createdAt: -1 } }
    ]);
    res.json(agencies);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

const getAgencyEmployees = async (req, res) => {
  try {
    const { id } = req.params;
    const employees = await User.find({ agencyId: id })
      .select('-password')
      .sort({ createdAt: -1 });
    res.json(employees);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

module.exports = { getDashboard, rewardEmployee, rewardAgency, getAllAgencies, getAgencyEmployees };
