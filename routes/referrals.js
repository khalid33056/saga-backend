const express = require('express');
const router = express.Router();
const db = require('../firebase');

router.post('/register', async (req, res) => {
    try {
        const { new_user_id, referrer_id } = req.body;
        const newUserRef = db.collection('users').doc(new_user_id);
        const referrerRef = db.collection('users').doc(referrer_id);

        const newUserSnap = await newUserRef.get();
        if (!newUserSnap.exists) return res.status(404).json({ error: 'New user not found' });

        const referrerSnap = await referrerRef.get();
        if (!referrerSnap.exists) return res.status(404).json({ error: 'Referrer not found' });

        await newUserRef.update({ invited_by: referrer_id });
        await referrerRef.update({ 
            tickets: db.FieldValue.increment(1),
            referrals: db.FieldValue.arrayUnion(new_user_id)
        });

        const referralCount = referrerSnap.data().referrals.length + 1;
        let bonusTickets = 0;
        if (referralCount === 3) bonusTickets = 5;
        else if (referralCount === 5) bonusTickets = 15;
        else if (referralCount === 10) bonusTickets = 25;

        if (bonusTickets > 0) await referrerRef.update({ tickets: db.FieldValue.increment(bonusTickets) });

        res.json({ success: true, message: 'Referral registered', bonusTickets });
    } catch (err) {
        console.error(err);
        res.status(500).json({ success: false, error: err.message });
    }
});

module.exports = router;
