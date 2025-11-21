const express = require('express');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const db = require('../db');
require('dotenv').config();

const router = express.Router();

/**
 * POST /auth/login
 * Login user and return JWT token
 */
router.post('/login', (req, res) => {
  try {
    const { email, password } = req.body;

    // Validation
    if (!email || !password) {
      return res.status(400).json({ error: 'Email and password are required' });
    }

    // Check if user exists
    db.query(
      'SELECT id, name, email, password FROM users WHERE email = ?',
      [email],
      (err, users) => {
        if (err) {
          console.error('Database error:', err);
          return res.status(500).json({ error: 'Internal server error' });
        }

        if (users.length === 0) {
          return res.status(401).json({ error: 'Invalid email or password' });
        }

        const user = users[0];

        // Compare password
        bcrypt.compare(password, user.password, (compareErr, passwordMatch) => {
          if (compareErr) {
            console.error('Compare error:', compareErr);
            return res.status(500).json({ error: 'Internal server error' });
          }

          if (!passwordMatch) {
            return res.status(401).json({ error: 'Invalid email or password' });
          }

          // Generate JWT token
          const token = jwt.sign(
            { id: user.id, email: user.email, name: user.name },
            process.env.JWT_SECRET || 'your-secret-key-change-in-production',
            { expiresIn: '7d' }
          );

          res.status(200).json({
            success: true,
            message: 'Login successful',
            token,
            user: {
              id: user.id,
              name: user.name,
              email: user.email,
            },
          });
        });
      }
    );
  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

module.exports = router;
