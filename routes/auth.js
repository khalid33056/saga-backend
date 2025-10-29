const express = require('express');
const router = express.Router();
const db = require('../firebase');

router.post('/login', async (req, res) => {
    try {
        const { telegram_id, username } = req.body;

        if (!telegram_id || !username) return res.status(400).json({ error: 'Invalid data' });

        const userRef = db.collection('users').doc(telegram_id);
        const userSnap = await userRef.get();

        if (!userSnap.exists) {
            await userRef.set({
                username,
                user_id: telegram_id,
                tickets: 0,
                profit: 0,
                referrals: [],
                invited_by: null,
                tasks_completed: [],
                daily_check: [],
                joined_at: new Date()
            });
        }

        const userData = (await userRef.get()).data();
        res.json({ success: true, user: userData });
    } catch (err) {
        console.error(err);
        res.status(500).json({ success: false, error: err.message });
    }
});

module.exports = router;
