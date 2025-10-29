const express = require('express');
const router = express.Router();
const db = require('../firebase');
const tonService = require('../ton-api-service');

// package → TON price map (adjust to your real prices)
const PACKAGE_PRICES = {
  miner: 0.5,   // Miner 0.5 TON => 10 tickets
  drill: 1,     // Drill 1 TON => 25 tickets
  rig: 3,       // Rig 3 TON => 70 tickets
  core: 5       // Core 5 TON => 150 tickets
};

router.post('/verify', async (req, res) => {
  try {
    const { user_id, txHash, packageId, expectedAmount } = req.body;

    // Determine expectedAmount: prefer explicit expectedAmount, otherwise from packageId
    let amountToCheck = null;
    if (typeof expectedAmount === 'number') {
      amountToCheck = expectedAmount;
    } else if (packageId && PACKAGE_PRICES[packageId]) {
      amountToCheck = PACKAGE_PRICES[packageId];
    } else {
      return res.status(400).json({ success: false, message: 'Missing packageId or expectedAmount' });
    }

    // Real TON verification
    const verification = await tonService.verifyPayment(txHash, amountToCheck);
    if (!verification.verified) {
      return res.status(400).json({ success: false, message: verification.message || 'Payment not verified' });
    }

    // Calculate ticketsAdded from packageId (if provided)
    let ticketsAdded = 0;
    if (packageId === 'miner') ticketsAdded = 10;
    else if (packageId === 'drill') ticketsAdded = 25;
    else if (packageId === 'rig') ticketsAdded = 70;
    else if (packageId === 'core') ticketsAdded = 150;
    else {
      // If no packageId provided, you could compute tickets from amountToCheck / base rate
      // For now, if packageId not provided, just give no tickets (or decide business logic)
      ticketsAdded = 0;
    }

    // Update user in Firestore
    const userRef = db.collection('users').doc(user_id);
    await userRef.update({
      tickets: db.FieldValue.increment(ticketsAdded),
      profit: db.FieldValue.increment(ticketsAdded)
    });

    return res.json({
      success: true,
      message: 'Payment verified & tickets added',
      ticketsAdded,
      txHash,
      amountVerified: verification.amount || amountToCheck
    });

  } catch (err) {
    console.error('Error in /transactions/verify:', err);
    return res.status(500).json({ success: false, error: err.message });
  }
});

module.exports = router;


