const express = require('express');
const router = express.Router();
const db = require('../firebase'); // Firebase initialized

// All available tasks
const TASKS = [
    { id: 'join_channel', name: 'Join Telegram Channel', reward: 5 },
    { id: 'join_community', name: 'Join Community', reward: 5 },
    { id: 'join_twitter', name: 'Join Twitter', reward: 5 },
    { id: 'join_quotex', name: 'Join Quotex', reward: 5 },
    { id: 'join_telegram_group', name: 'Join Telegram Group', reward: 5 },
    { id: 'promo_code', name: 'Enter Promo Code', reward: 20 }
];

// GET /api/tasks → List all tasks
router.get('/', async (req, res) => {
    try {
        res.json({ success: true, tasks: TASKS });
    } catch (error) {
        res.status(500).json({ success: false, error: error.message });
    }
});

// POST /api/tasks/complete → Complete a task
router.post('/complete', async (req, res) => {
    try {
        const { user_id, task_id, promo_code } = req.body;

        if (!user_id || !task_id) {
            return res.status(400).json({ success: false, error: 'Missing required fields' });
        }

        // Find task
        const task = TASKS.find(t => t.id === task_id);
        if (!task) {
            return res.status(400).json({ success: false, error: 'Task not found' });
        }

        // Promo code validation
        if (task_id === 'promo_code') {
            if (promo_code !== 'rewardsaga20') {
                return res.status(400).json({ success: false, error: 'Invalid promo code' });
            }
        }

        // Get user from Firebase
        const userRef = db.collection('users').doc(user_id);
        const userDoc = await userRef.get();
        if (!userDoc.exists) {
            return res.status(404).json({ success: false, error: 'User not found' });
        }

        // Update tickets
        const currentTickets = userDoc.data().tickets || 0;
        await userRef.update({ tickets: currentTickets + task.reward });

        res.json({
            success: true,
            reward: task.reward,
            message: `Task "${task.name}" completed! You earned ${task.reward} tickets.`,
        });

    } catch (error) {
        res.status(500).json({ success: false, error: error.message });
    }
});

module.exports = router;
