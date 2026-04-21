const express = require('express');
const cors = require('cors');
const dotenv = require('dotenv');

dotenv.config();

const app = express();

// Middleware
app.use(cors());
app.use(express.json());

// Routes
app.use('/api/auth', require('./routes/authRoutes'));
// app.use('/api/users', require('./routes/userRoutes'));
app.use('/api/rewards', require('./routes/rewardRoutes'));
// app.use('/api/transactions', require('./routes/transactionRoutes'));

app.get('/', (req, res) => {
  res.json({ message: 'Loyalty Point Agent API is running...' });
});

module.exports = app;
