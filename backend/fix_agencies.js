const mongoose = require('mongoose');
const crypto = require('crypto');
require('dotenv').config();

const Agency = require('./models/Agency');

async function fixAgencies() {
  try {
    await mongoose.connect(process.env.MONGO_URI);
    console.log('Connected to DB');

    const agencies = await Agency.find({ referralCode: { $exists: false } });
    console.log(`Found ${agencies.length} agencies without a referral code.`);

    for (let agency of agencies) {
      const referralCode = crypto.randomBytes(4).toString('hex').toUpperCase();
      agency.referralCode = referralCode;
      await agency.save();
      console.log(`Updated agency ${agency.name} with code ${referralCode}`);
    }

    console.log('Done fixing agencies.');
    process.exit(0);
  } catch (error) {
    console.error('Error:', error);
    process.exit(1);
  }
}

fixAgencies();
