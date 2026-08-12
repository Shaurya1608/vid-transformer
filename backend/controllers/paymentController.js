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

// USER buys tokens
const createTokenOrder = async (req, res) => {
  try {
    const { id, role } = req.user;
    if (role !== 'USER') {
      return res.status(403).json({ message: 'Only users/employees can buy tokens' });
    }

    const amount = 2000 * 100; // 2000 INR in paise

    const options = {
      amount,
      currency: 'INR',
      receipt: `receipt_token_${Date.now()}`,
    };

    const order = await razorpay.orders.create(options);

    // Save transaction as PENDING for User
    await Transaction.create({
      entityId: id,
      entityModel: 'User',
      type: 'TOKEN_PURCHASE',
      amount: 2000,
      razorpayOrderId: order.id,
      status: 'PENDING',
      metadata: { tokenAmount: 100 },
    });

    res.json({ orderId: order.id, amount: order.amount, currency: order.currency });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// AGENCY buys tokens in bulk
const createAgencyTokenOrder = async (req, res) => {
  try {
    const { id, role } = req.user;
    if (role !== 'AGENCY') {
      return res.status(403).json({ message: 'Only agencies can buy bulk tokens' });
    }

    let tokenAmount = req.body.amount ? parseInt(req.body.amount) : 500;
    if (tokenAmount < 500) tokenAmount = 500; // Enforce minimum of 500 tokens

    // 1 token = 16 INR (20% discount off 20 INR)
    const amountInInr = tokenAmount * 16;
    const amount = amountInInr * 100; // in paise

    const options = {
      amount,
      currency: 'INR',
      receipt: `receipt_agency_token_${Date.now()}`,
    };

    const order = await razorpay.orders.create(options);

    await Transaction.create({
      entityId: id,
      entityModel: 'Agency',
      type: 'TOKEN_PURCHASE',
      amount: amountInInr,
      razorpayOrderId: order.id,
      status: 'PENDING',
      metadata: { tokenAmount },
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

          if (transaction.type === 'TOKEN_PURCHASE' && transaction.entityModel === 'User') {
            const tokensToAdd = transaction.metadata.tokenAmount || 100;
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
                  tokenAmount: tokensToAdd,
                  purchaseAmount: amountInInr,
                  commissionRate,
                  commissionAmount,
                  status: 'credited'
                });

                // If successful (no error thrown), it's safe to increment balances
                await User.findByIdAndUpdate(user._id, {
                  $inc: { tokenBalance: tokensToAdd }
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
              // Just add tokens
              await User.findByIdAndUpdate(user._id, {
                $inc: { tokenBalance: tokensToAdd }
              });
            }
          } else if (transaction.type === 'TOKEN_PURCHASE' && transaction.entityModel === 'Agency') {
            const tokensToAdd = transaction.metadata.tokenAmount || 500;
            await Agency.findByIdAndUpdate(transaction.entityId, {
              $inc: { tokenBalance: tokensToAdd }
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

module.exports = { createTokenOrder, createAgencyTokenOrder, razorpayWebhook };
