const axios = require('axios');

require('dotenv').config();

class TONAPIService {
    constructor() {
        this.apiKey = process.env.TON_API_KEY;
        this.network = process.env.NETWORK || 'mainnet';
        this.merchantWallet = process.env.TON_MERCHANT_WALLET;
        this.apiBase = this.network === 'mainnet'
            ? 'https://tonapi.io/v1'
            : 'https://tonapi.io/v1';
    }

    async getTransaction(txHash) {
        try {
            const res = await axios.get(`${this.apiBase}/blockchain/transactions/${txHash}`, {
                headers: { 'Authorization': `Bearer ${this.apiKey}` }
            });
            return res.data;
        } catch (err) {
            console.error('Error fetching transaction:', err.message);
            throw err;
        }
    }

    async verifyPayment(txHash, expectedAmount) {
        try {
            const tx = await this.getTransaction(txHash);

            if (!tx.out_msgs || tx.out_msgs.length === 0)
                return { verified: false, message: 'No outgoing messages' };

            for (const msg of tx.out_msgs) {
                if (msg.destination === this.merchantWallet) {
                    const amount = parseFloat(msg.value) / 1e9;
                    if (Math.abs(amount - expectedAmount) < 0.01) {
                        return { verified: true, amount, hash: txHash };
                    } else {
                        return { verified: false, message: `Amount mismatch. Expected ${expectedAmount}, got ${amount}` };
                    }
                }
            }

            return { verified: false, message: 'No payment to merchant wallet found' };
        } catch (err) {
            return { verified: false, message: err.message };
        }
    }

    async getWalletBalance(walletAddress) {
        try {
            const res = await axios.get(`${this.apiBase}/account/getInfo?account=${walletAddress}`, {
                headers: { 'Authorization': `Bearer ${this.apiKey}` }
            });
            return parseFloat(res.data.balance) / 1e9;
        } catch (err) {
            console.error('Error fetching wallet balance:', err.message);
            throw err;
        }
    }
}

module.exports = new TONAPIService();
