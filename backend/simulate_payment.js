const mongoose = require('mongoose');
const crypto = require('crypto');
const http = require('http');
require('dotenv').config();

const Transaction = require('./models/Transaction');

async function simulatePayment() {
  try {
    // 1. Connect to DB to find a pending payment
    await mongoose.connect(process.env.MONGO_URI);
    
    // Find the most recent PENDING token purchase
    const transaction = await Transaction.findOne({ status: 'PENDING', type: 'TOKEN_PURCHASE' }).sort({ createdAt: -1 });
    
    if (!transaction) {
      console.log('❌ No pending token purchases found.');
      console.log('👉 Please go to your frontend, click "Buy Tokens", finish the popup, and run this script again!');
      process.exit(1);
    }

    const orderId = transaction.razorpayOrderId;
    const paymentId = 'pay_test_' + Date.now();
    
    console.log(`Found pending order: ${orderId}. Simulating successful payment...`);

    // 2. Create the exact webhook payload Razorpay would send
    const payload = {
      event: "payment.captured",
      payload: {
        payment: {
          entity: {
            id: paymentId,
            order_id: orderId,
            amount: transaction.amount * 100,
            status: "captured"
          }
        }
      }
    };

    const payloadString = JSON.stringify(payload);
    
    // 3. Create the secret signature so the backend trusts it
    const secret = process.env.RAZORPAY_WEBHOOK_SECRET || 'webhook_secret';
    const signature = crypto.createHmac('sha256', secret).update(payloadString).digest('hex');

    // 4. Send the POST request to your own local server (localhost:5000)
    const options = {
      hostname: 'localhost',
      port: 5000,
      path: '/api/payments/webhook',
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-razorpay-signature': signature
      }
    };

    const req = http.request(options, (res) => {
      let data = '';
      res.on('data', chunk => data += chunk);
      res.on('end', () => {
        console.log(`\n✅ Success! Simulated Razorpay webhook sent to your server.`);
        console.log(`Server responded with: ${data}`);
        console.log(`\n🎉 Go check your Agency Dashboard in the browser and refresh it. You should see the commission now!`);
        process.exit(0);
      });
    });

    req.on('error', (e) => {
      console.error(`\n❌ Error sending simulated webhook: ${e.message}`);
      console.error(`Make sure your backend server (npm run dev) is running on port 5000!`);
      process.exit(1);
    });

    req.write(payloadString);
    req.end();

  } catch (error) {
    console.error('Script Error:', error);
    process.exit(1);
  }
}

simulatePayment();
