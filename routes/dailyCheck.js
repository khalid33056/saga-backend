const express = require('express');
const router = express.Router();
const db = require('../firebase');

// Claim daily reward
router.post('/claim', async (req, res) => {
    try {
        const { user_id, day } = req.body;
        if (!user_id || !day) return res.status(400).json({ error: 'Invalid data' });

        const userRef = db.collection('users').doc(user_id);
        const userSnap = await userRef.get();
        if (!userSnap.exists) return res.status(404).json({ error: 'User not found' });

        const userData = userSnap.data();
        const dailyCheck = userData.daily_check || [];

        if (dailyCheck.includes(day)) {
            return res.status(400).json({ error: 'Already claimed for this day' });
        }

        // Determine ticket reward
        let tickets = 1;
        if (day >= 6 && day <= 9) tickets = 2;
        else if (day === 10) tickets = 10;
        else if (day >= 11 && day <= 20) tickets = 2;
        else if (day >= 21 && day <= 29) tickets = 3;
        else if (day === 30) tickets = 15;

        // Update user
        await userRef.update({
            tickets: db.FieldValue.increment(tickets),
            daily_check: db.FieldValue.arrayUnion(day)
        });

        let message = `Day ${day} claimed: ${tickets} tickets`;
        if (day === 10) message += " | Verify button now available";

        res.json({ success: true, message, tickets });
    } catch (err) {
        console.error(err);
        res.status(500).json({ success: false, error: err.message });
    }
});

module.exports = router;
