const Razorpay = require('razorpay');
const crypto = require('crypto');
const Transaction = require('../models/Transaction');
const Agency = require('../models/Agency');
const User = require('../models/User');
const Commission = require('../models/Commission');

const razorpay = new Razorpay({
  key_id: process.env.RAZORPAY_KEY_ID || 'test_key',
  key_secret: process.env.RAZORPAY_KEY_SECRET || 'test_secret',
});

// USER buys sparks
const PACKS = {
  'plan_starter': { priceInr: 1912, sparks: 2000 },
  'plan_creator': { priceInr: 4780, sparks: 5000 },
  'plan_pro': { priceInr: 9560, sparks: 10000 }
};

const createSparkOrder = async (req, res) => {
  try {
    const { id, role } = req.user;
    if (role !== 'USER') {
      return res.status(403).json({ message: 'Only users/employees can buy sparks' });
    }

    const { packId } = req.body;
    if (!packId || !PACKS[packId]) {
      return res.status(400).json({ message: 'Valid packId is required' });
    }

    const pack = PACKS[packId];
    const amount = pack.priceInr * 100; // in paise

    const options = {
      amount,
      currency: 'INR',
      receipt: `receipt_spark_${Date.now()}`,
    };

    const order = await razorpay.orders.create(options);

    // Save transaction as PENDING for User
    await Transaction.create({
      entityId: id,
      entityModel: 'User',
      type: 'SPARK_PURCHASE',
      amount: pack.priceInr,
      razorpayOrderId: order.id,
      status: 'PENDING',
      metadata: { sparkAmount: pack.sparks },
    });

    res.json({ orderId: order.id, amount: order.amount, currency: order.currency, sparks: pack.sparks });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// AGENCY buys sparks in bulk
const createAgencySparkOrder = async (req, res) => {
  try {
    const { id, role } = req.user;
    if (role !== 'AGENCY') {
      return res.status(403).json({ message: 'Only agencies can buy bulk sparks' });
    }

    let sparkAmount = req.body.amount ? parseInt(req.body.amount) : 500;
    if (sparkAmount < 500) sparkAmount = 500; // Enforce minimum of 500 sparks

    // 1 spark = 16 INR (20% discount off 20 INR)
    const amountInInr = sparkAmount * 16;
    const amount = amountInInr * 100; // in paise

    const options = {
      amount,
      currency: 'INR',
      receipt: `receipt_agency_spark_${Date.now()}`,
    };

    const order = await razorpay.orders.create(options);

    await Transaction.create({
      entityId: id,
      entityModel: 'Agency',
      type: 'SPARK_PURCHASE',
      amount: amountInInr,
      razorpayOrderId: order.id,
      status: 'PENDING',
      metadata: { sparkAmount },
    });

    res.json({ orderId: order.id, amount: order.amount, currency: order.currency });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

const razorpayWebhook = async (req, res) => {
  try {
    const secret = process.env.RAZORPAY_WEBHOOK_SECRET || 'webhook_secret';
    
    const shasum = crypto.createHmac('sha256', secret);
    shasum.update(JSON.stringify(req.body));
    const digest = shasum.digest('hex');

    if (digest === req.headers['x-razorpay-signature']) {
      const event = req.body.event;

      if (event === 'payment.captured') {
        const payment = req.body.payload.payment.entity;
        const orderId = payment.order_id;

        const transaction = await Transaction.findOne({ razorpayOrderId: orderId });
        if (transaction && transaction.status === 'PENDING') {
          transaction.status = 'SUCCESS';
          transaction.razorpayPaymentId = payment.id;
          await transaction.save();

          if (transaction.type === 'SPARK_PURCHASE' && transaction.entityModel === 'User') {
            const sparksToAdd = transaction.metadata.sparkAmount || 100;
            const amountInInr = transaction.amount;

            // Get user to find agencyId
            const user = await User.findById(transaction.entityId);

            if (user && user.agencyId) {
              
              // Calculate Tiered Commission
              const allCommissions = await Commission.find({ agencyId: user.agencyId });
              const totalPastSales = allCommissions.reduce((sum, c) => sum + c.purchaseAmount, 0);
              const totalSales = totalPastSales + amountInInr;
              
              let commissionRate = 0.10; // Bronze
              if (totalSales >= 50000) {
                commissionRate = 0.20; // Gold
              } else if (totalSales >= 10000) {
                commissionRate = 0.15; // Silver
              }

              const commissionAmount = amountInInr * commissionRate;

              try {
                // Attempt to create Commission first. This is an atomic operation.
                // If another webhook already created it, this will throw a Duplicate Key error (11000).
                await Commission.create({
                  agencyId: user.agencyId,
                  userId: user._id,
                  paymentId: payment.id,
                  sparkAmount: sparksToAdd,
                  purchaseAmount: amountInInr,
                  commissionRate,
                  commissionAmount,
                  status: 'credited'
                });

                // If successful (no error thrown), it's safe to increment balances
                await User.findByIdAndUpdate(user._id, {
                  $inc: { sparkBalance: sparksToAdd }
                });

                await Agency.findByIdAndUpdate(user.agencyId, {
                  $inc: { revenueBalance: commissionAmount }
                });
              } catch (err) {
                if (err.code === 11000) {
                  console.log(`Duplicate webhook received for paymentId ${payment.id}. Ignored.`);
                } else {
                  throw err;
                }
              }
            } else if (user) {
              // User has no agency (shouldn't happen with our constraints, but just in case)
              // Just add sparks
              await User.findByIdAndUpdate(user._id, {
                $inc: { sparkBalance: sparksToAdd }
              });
            }
          } else if (transaction.type === 'SPARK_PURCHASE' && transaction.entityModel === 'Agency') {
            const sparksToAdd = transaction.metadata.sparkAmount || 500;
            await Agency.findByIdAndUpdate(transaction.entityId, {
              $inc: { sparkBalance: sparksToAdd }
            });
          }
        }
      }
      res.json({ status: 'ok' });
    } else {
      res.status(400).json({ message: 'Invalid signature' });
    }
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

const verifySparkOrder = async (req, res) => {
  try {
    const { razorpay_order_id, razorpay_payment_id, razorpay_signature } = req.body;
    
    // Verify signature
    const secret = process.env.RAZORPAY_KEY_SECRET || 'test_secret';
    const body = razorpay_order_id + '|' + razorpay_payment_id;
    const expectedSignature = crypto.createHmac('sha256', secret).update(body.toString()).digest('hex');
    
    if (expectedSignature !== razorpay_signature) {
      return res.status(400).json({ message: 'Invalid payment signature' });
    }

    const transaction = await Transaction.findOne({ razorpayOrderId: razorpay_order_id });
    if (!transaction) {
      return res.status(404).json({ message: 'Transaction not found' });
    }

    if (transaction.status === 'SUCCESS') {
      return res.json({ message: 'Payment already verified', success: true });
    }

    if (transaction.status === 'PENDING') {
      transaction.status = 'SUCCESS';
      transaction.razorpayPaymentId = razorpay_payment_id;
      await transaction.save();

      if (transaction.type === 'SPARK_PURCHASE' && transaction.entityModel === 'User') {
        const sparksToAdd = transaction.metadata.sparkAmount || 100;
        const amountInInr = transaction.amount;

        const user = await User.findById(transaction.entityId);
        if (user && user.agencyId) {
          const allCommissions = await Commission.find({ agencyId: user.agencyId });
          const totalPastSales = allCommissions.reduce((sum, c) => sum + c.purchaseAmount, 0);
          const totalSales = totalPastSales + amountInInr;
          
          let commissionRate = 0.10;
          if (totalSales >= 50000) commissionRate = 0.20;
          else if (totalSales >= 10000) commissionRate = 0.15;

          const commissionAmount = amountInInr * commissionRate;

          try {
            await Commission.create({
              agencyId: user.agencyId,
              userId: user._id,
              paymentId: razorpay_payment_id,
              sparkAmount: sparksToAdd,
              purchaseAmount: amountInInr,
              commissionRate,
              commissionAmount,
              status: 'credited'
            });

            await User.findByIdAndUpdate(user._id, { $inc: { sparkBalance: sparksToAdd } });
            await Agency.findByIdAndUpdate(user.agencyId, { $inc: { revenueBalance: commissionAmount } });
          } catch (err) {
            if (err.code !== 11000) throw err; // Ignore duplicate webhook
          }
        } else if (user) {
          await User.findByIdAndUpdate(user._id, { $inc: { sparkBalance: sparksToAdd } });
        }
      } else if (transaction.type === 'SPARK_PURCHASE' && transaction.entityModel === 'Agency') {
        const sparksToAdd = transaction.metadata.sparkAmount || 500;
        await Agency.findByIdAndUpdate(transaction.entityId, { $inc: { sparkBalance: sparksToAdd } });
      }
    }
    
    res.json({ success: true, message: 'Payment verified successfully' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

module.exports = { createSparkOrder, createAgencySparkOrder, razorpayWebhook, verifySparkOrder };
