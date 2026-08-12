const mongoose = require('mongoose');
require('dotenv').config();

const User = require('./models/User');
const Agency = require('./models/Agency');
const Transaction = require('./models/Transaction');
const Commission = require('./models/Commission');
const ReferralLink = require('./models/ReferralLink');

async function resetDB() {
  try {
    console.log('Connecting to MongoDB...');
    await mongoose.connect(process.env.MONGO_URI);
    console.log('Connected!');

    // Delete Users and their related data
    const userResult = await User.deleteMany({});
    console.log(`Deleted ${userResult.deletedCount} Users.`);
    
    const transResult = await Transaction.deleteMany({});
    console.log(`Deleted ${transResult.deletedCount} Transactions.`);
    
    const commResult = await Commission.deleteMany({});
    console.log(`Deleted ${commResult.deletedCount} Commissions.`);

    const linkResult = await ReferralLink.deleteMany({});
    console.log(`Deleted ${linkResult.deletedCount} ReferralLinks.`);

    const agencyResult = await Agency.deleteMany({});
    console.log(`Deleted ${agencyResult.deletedCount} Agencies.`);

    console.log('\n✅ Database completely wiped (Users & Agencies)!');
    process.exit(0);
  } catch (error) {
    console.error('Error resetting DB:', error);
    process.exit(1);
  }
}

resetDB();
