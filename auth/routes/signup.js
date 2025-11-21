const express = require('express');
const bcrypt = require('bcrypt');
const db = require('../db');

const router = express.Router();

/**
 * POST /auth/signup
 * Register a new user
 */
router.post('/signup', (req, res) => {
  try {
    const { name, email, password, confirmPassword } = req.body;

    // Validation
    if (!name || !email || !password || !confirmPassword) {
      return res.status(400).json({ error: 'All fields are required' });
    }

    if (password !== confirmPassword) {
      return res.status(400).json({ error: 'Passwords do not match' });
    }

    if (password.length < 8) {
      return res.status(400).json({ error: 'Password must be at least 8 characters' });
    }

    // Check if email already exists
    db.query('SELECT email FROM users WHERE email = ?', [email], (err, existingUser) => {
      if (err) {
        console.error('Database error:', err);
        return res.status(500).json({ error: 'Internal server error' });
      }

      if (existingUser.length > 0) {
        return res.status(409).json({ error: 'Email already registered' });
      }

      // Hash password
      bcrypt.hash(password, 10, (hashErr, hashedPassword) => {
        if (hashErr) {
          console.error('Hash error:', hashErr);
          return res.status(500).json({ error: 'Internal server error' });
        }

        // Insert user into database
        db.query(
          'INSERT INTO users (name, email, password) VALUES (?, ?, ?)',
          [name, email, hashedPassword],
          (insertErr) => {
            if (insertErr) {
              console.error('Insert error:', insertErr);
              return res.status(500).json({ error: 'Failed to register user' });
            }

            res.status(201).json({
              success: true,
              message: 'User registered successfully. Please log in.',
            });
          }
        );
      });
    });
  } catch (error) {
    console.error('Signup error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

module.exports = router;
