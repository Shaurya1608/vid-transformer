require('dotenv').config();
const mongoose = require('mongoose');
const Agency = require('./models/Agency');

const updateTokens = async () => {
  try {
    await mongoose.connect(process.env.MONGO_URI);
    console.log('Connected to DB');
    
    // Find all agencies and give them 100 tokens for testing
    const result = await Agency.updateMany({}, { $set: { tokenBalance: 100 } });
    console.log(`Updated ${result.modifiedCount} agencies to have 100 tokens.`);
    
    process.exit(0);
  } catch (error) {
    console.error(error);
    process.exit(1);
  }
};

updateTokens();
