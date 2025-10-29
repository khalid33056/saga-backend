const express = require('express');


const router = express.Router();
const db = require('../firebase');

// ✅ Get all users
router.get('/', async (req, res) => {
  try {
    const snapshot = await db.collection('users').get();
    if (snapshot.empty) return res.json([]);

    const users = snapshot.docs.map(doc => ({
      id: doc.id,
      ...doc.data()
    }));

    res.json(users);
  } catch (err) {
    console.error('Error fetching users:', err);
    res.status(500).json({ success: false, error: err.message });
  }
});

// ✅ Get single user by ID
router.get('/:user_id', async (req, res) => {
  try {
    const { user_id } = req.params;
    const userRef = db.collection('users').doc(user_id);
    const userSnap = await userRef.get();

    if (!userSnap.exists) {
      return res.status(404).json({ error: 'User not found' });
    }

    res.json({ success: true, user: userSnap.data() });
  } catch (err) {
    console.error(err);
    res.status(500).json({ success: false, error: err.message });
  }
});

module.exports = router;

