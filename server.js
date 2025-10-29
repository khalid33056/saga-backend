const express = require('express');


const bodyParser = require('body-parser');
const cors = require('cors');
require('dotenv').config();
const db = require('./firebase'); // Firebase instance

// Import Routes
const authRoutes = require('./routes/auth');
const userRoutes = require('./routes/users');
const transactionRoutes = require('./routes/transactions');
const referralRoutes = require('./routes/referrals');
const dailyCheckRoutes = require('./routes/dailyCheck');
const giveawaysRoutes = require('./routes/giveaways');
const packagesRoutes = require('./routes/packages');
const taskRoutes = require('./routes/tasks'); // Tasks route

const app = express();
const PORT = process.env.PORT || 8080;

// Middleware
app.use(cors());
app.use(bodyParser.json());

// Routes
app.use('/api/auth', authRoutes);
app.use('/api/users', userRoutes);
app.use('/api/transactions', transactionRoutes);
app.use('/api/referrals', referralRoutes);
app.use('/api/dailyCheck', dailyCheckRoutes);
app.use('/api/giveaways', giveawaysRoutes);
app.use('/api/packages', packagesRoutes);
app.use('/api/tasks', taskRoutes); // Tasks API

// Root
app.get('/', (req, res) => {
    res.send('Reward Saga Real Mainnet Backend is running!');
});

// Database connection test route
app.get('/api/test-db', async (req, res) => {
    try {
        const usersRef = db.collection('users'); // Example collection
        const snapshot = await usersRef.limit(1).get();

        if (snapshot.empty) {
            return res.json({
                success: true,
                message: 'Database connected, but no users found yet.'
            });
        } else {
            const userData = snapshot.docs[0].data();
            return res.json({
                success: true,
                message: 'Database connected.',
                sampleUser: userData
            });
        }
    } catch (err) {
        console.error(err);
        return res.status(500).json({
            success: false,
            message: 'Database connection failed.',
            error: err.message
        });
    }
});

// Start server
app.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
});


