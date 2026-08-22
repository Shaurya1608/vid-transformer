const mongoose = require('mongoose');
const { getDashboard } = require('./backend/controllers/agencyController');
const Agency = require('./backend/models/Agency');
require('dotenv').config({ path: './backend/.env' });

const run = async () => {
  await mongoose.connect(process.env.MONGO_URI);
  const agency = await Agency.findOne();
  if (!agency) {
    console.log("No agency found!");
    process.exit(1);
  }

  const req = {
    user: { id: agency._id.toString(), role: 'AGENCY' }
  };
  
  const res = {
    json: (data) => {
      console.log("RESPONSE KEYS:", Object.keys(data));
      console.log("totalSparkPurchases:", data.totalSparkPurchases);
      process.exit(0);
    },
    status: (code) => {
      console.log("STATUS:", code);
      return res;
    }
  };

  await getDashboard(req, res);
};

run();
