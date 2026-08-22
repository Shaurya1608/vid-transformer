require('dotenv').config();
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const connectDB = require('./config/db');

// Import Routes
const authRoutes = require('./routes/authRoutes');
const paymentRoutes = require('./routes/paymentRoutes');
const agencyRoutes = require('./routes/agencyRoutes');
const userRoutes = require('./routes/userRoutes');
const superadminAuthRoutes = require('./routes/superadminAuthRoutes');
const superadminRoutes = require('./routes/superadminRoutes');

const app = express();

// Connect to Database
connectDB();

// Middleware
app.use(helmet());
const allowedOrigins = [
  'http://localhost:3000',
  'https://vid-transformer.vercel.app',
  process.env.FRONTEND_URL
].filter(Boolean);

app.use(cors({
  origin: function(origin, callback) {
    if (!origin || allowedOrigins.includes(origin)) {
      callback(null, true);
    } else {
      callback(new Error('Not allowed by CORS'));
    }
  },
  credentials: true
}));
// Note: We need raw body for Stripe/Razorpay webhooks if signature verification requires it,
// but Razorpay just needs req.body and the razorpay signature from headers in Express if parsed properly.
// Express.json is usually fine for Razorpay webhook verification with crypto.
app.use(express.json());

// Routes
app.get('/health', (req, res) => {
  res.status(200).json({ status: 'ok', timestamp: Date.now() });
});

app.use('/api/auth', authRoutes);
app.use('/api/payments', paymentRoutes);
app.use('/api/agency', agencyRoutes);
app.use('/api/user', userRoutes);
app.use('/api/superadmin/auth', superadminAuthRoutes);
app.use('/api/superadmin', superadminRoutes);

// Error Handling Middleware
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).json({ message: 'Internal Server Error' });
});

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});
