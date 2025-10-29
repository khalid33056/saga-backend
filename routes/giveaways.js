const express = require('express');
const router = express.Router();
const db = require('../firebase');
const tonService = require('../ton-api-service');

const MAX_MEMBERS = 3000;
const TOTAL_TICKETS = 100000;
const BULLISH_TICKETS = 65000;
const BEARISH_TICKETS = 35000;

// Join giveaway
router.post('/join', async (req, res) => {
    try {
        const { user_id, team, txHash } = req.body;
        if (!user_id || !team || !txHash) return res.status(400).json({ error: 'Invalid data' });

        // Verify payment 0.5 TON
        const verification = await tonService.verifyPayment(txHash, 0.5);
        if (!verification.verified) return res.status(400).json({ success: false, message: verification.message });

        const giveawayRef = db.collection('giveaways').doc('current');
        const giveawaySnap = await giveawayRef.get();

        let data = giveawaySnap.exists ? giveawaySnap.data() : { members: [], teams: { bullish: [], bearish: [] } };
        if (data.members.length >= MAX_MEMBERS) return res.status(400).json({ error: 'Giveaway full' });

        // Add user to team
        data.members.push(user_id);
        if (team.toLowerCase() === 'bullish') data.teams.bullish.push(user_id);
        else data.teams.bearish.push(user_id);

        await giveawayRef.set(data);

        res.json({ success: true, message: `Joined ${team} team successfully` });
    } catch (err) {
        console.error(err);
        res.status(500).json({ success: false, error: err.message });
    }
});

// End giveaway & distribute tickets (admin only)
router.post('/end', async (req, res) => {
    try {
        const { winningTeam } = req.body; // 'bullish' or 'bearish'
        const giveawayRef = db.collection('giveaways').doc('current');
        const giveawaySnap = await giveawayRef.get();

        if (!giveawaySnap.exists) return res.status(400).json({ error: 'No active giveaway' });

        const data = giveawaySnap.data();
        const winningMembers = data.teams[winningTeam.toLowerCase()] || [];
        const losingMembers = data.members.filter(id => !winningMembers.includes(id));

        const winningTickets = BULLISH_TICKETS;
        const losingTickets = BEARISH_TICKETS;

        const perWinner = winningMembers.length > 0 ? Math.floor(winningTickets / winningMembers.length) : 0;
        const perLoser = losingMembers.length > 0 ? Math.floor(losingTickets / losingMembers.length) : 0;

        // Update users tickets
        for (const uid of winningMembers) {
            await db.collection('users').doc(uid).update({ tickets: db.FieldValue.increment(perWinner) });
        }
        for (const uid of losingMembers) {
            await db.collection('users').doc(uid).update({ tickets: db.FieldValue.increment(perLoser) });
        }

        // Reset giveaway
        await giveawayRef.delete();

        res.json({ success: true, message: 'Giveaway ended & tickets distributed' });
    } catch (err) {
        console.error(err);
        res.status(500).json({ success: false, error: err.message });
    }
});

module.exports = router;
