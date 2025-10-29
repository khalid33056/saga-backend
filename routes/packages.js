const express = require('express');
const router = express.Router();
const db = require('../firebase');
const tonService = require('../ton-api-service');

const packages = {
    miner: { price: 0.5, tickets: 10, maxPerUser: 2 },
    drill: { price: 1, tickets: 25, maxPerUser: 2 },
    rig: { price: 3, tickets: 70, maxPerUser: 2 },
    core: { price: 5, tickets: 150, maxPerUser: 2 }
};

router.post('/buy', async (req, res) => {
    try {
        const { user_id, packageId, txHash } = req.body;
        if (!user_id || !packageId || !txHash) return res.status(400).json({ error: 'Invalid data' });

        const pkg = packages[packageId.toLowerCase()];
        if (!pkg) return res.status(400).json({ error: 'Package not found' });

        // Verify payment
        const verification = await tonService.verifyPayment(txHash, pkg.price);
        if (!verification.verified) return res.status(400).json({ success: false, message: verification.message });

        const userRef = db.collection('users').doc(user_id);
        const userSnap = await userRef.get();
        if (!userSnap.exists) return res.status(404).json({ error: 'User not found' });

        const userData = userSnap.data();
        const purchasedCount = userData.purchased_packages?.[packageId] || 0;
        if (purchasedCount >= pkg.maxPerUser) return res.status(400).json({ error: 'Package purchase limit reached' });

        // Update user tickets & purchased packages
        await userRef.update({
            tickets: db.FieldValue.increment(pkg.tickets),
            [`purchased_packages.${packageId}`]: db.FieldValue.increment(1)
        });

        res.json({ success: true, message: `${packageId} purchased successfully`, ticketsAdded: pkg.tickets });
    } catch (err) {
        console.error(err);
        res.status(500).json({ success: false, error: err.message });
    }
});

module.exports = router;
