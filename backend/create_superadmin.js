const mongoose = require('mongoose');
const bcrypt = require('bcrypt');
const dotenv = require('dotenv');
const Superadmin = require('./models/Superadmin');

dotenv.config();

const createSuperadmin = async () => {
  try {
    await mongoose.connect(process.env.MONGO_URI);
    console.log('Connected to MongoDB');

    const email = 'admin@vidtransformer.com';
    const password = 'SuperSecretPassword123!';

    const existingAdmin = await Superadmin.findOne({ email });
    if (existingAdmin) {
      console.log('Superadmin already exists. Exiting.');
      process.exit(0);
    }

    const salt = await bcrypt.genSalt(10);
    const passwordHash = await bcrypt.hash(password, salt);

    await Superadmin.create({
      name: 'Platform Creator',
      email,
      passwordHash
    });

    console.log(`Successfully created superadmin with email: ${email}`);
    process.exit(0);
  } catch (error) {
    console.error('Error creating superadmin:', error);
    process.exit(1);
  }
};

createSuperadmin();
