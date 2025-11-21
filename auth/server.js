const express = require('express');
const cors = require('cors');
const dotenv = require('dotenv');

// Load environment variables FIRST
dotenv.config();

const app = express();
const PORT = process.env.AUTH_PORT || 5001;

// Middleware
app.use(cors({
  origin: process.env.FRONTEND_URL || 'http://localhost:3001',
  credentials: true,
}));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Routes (loaded BEFORE db to avoid blocking)
const signupRoute = require('./routes/signup');
const loginRoute = require('./routes/login');
const forgotRoute = require('./routes/forgot');
const resetRoute = require('./routes/reset');

app.use('/auth', signupRoute);
app.use('/auth', loginRoute);
app.use('/auth', forgotRoute);
app.use('/auth', resetRoute);

// Health check endpoint
app.get('/health', (req, res) => {
  res.status(200).json({ status: 'Auth server is running' });
});

// Error handling middleware
app.use((err, req, res, next) => {
  console.error('Error:', err);
  res.status(500).json({ error: 'Internal server error' });
});

// 404 handler
app.use((req, res) => {
  res.status(404).json({ error: 'Route not found' });
});

// Start server IMMEDIATELY without waiting for db
const server = app.listen(PORT, () => {
  console.log(`\n🔐 Auth Server running on http://localhost:${PORT}`);
  console.log(`Frontend URL: ${process.env.FRONTEND_URL || 'http://localhost:3001'}`);
  console.log(`📧 Make sure Gmail App Password is set in .env file\n`);
});

// Load db connection after server starts (non-blocking)
const db = require('./db');

module.exports = app;
