const express = require('express');
const bcrypt = require('bcrypt');
const db = require('../db');
require('dotenv').config();

const router = express.Router();

/**
 * POST /auth/reset
 * Reset password with OTP verification
 */
router.post('/reset', (req, res) => {
  try {
    const { email, otp, newPassword, confirmPassword } = req.body;

    // Validation
    if (!email || !otp || !newPassword || !confirmPassword) {
      return res.status(400).json({ error: 'All fields are required' });
    }

    if (newPassword !== confirmPassword) {
      return res.status(400).json({ error: 'Passwords do not match' });
    }

    if (newPassword.length < 8) {
      return res.status(400).json({ error: 'Password must be at least 8 characters' });
    }

    // Find user and verify OTP
    db.query(
      'SELECT id, reset_code, reset_code_expiry FROM users WHERE email = ?',
      [email],
      (err, users) => {
        if (err) {
          console.error('Database error:', err);
          return res.status(500).json({ error: 'Internal server error' });
        }

        if (users.length === 0) {
          return res.status(401).json({ error: 'Invalid email' });
        }

        const user = users[0];

        // Check if OTP is correct
        if (user.reset_code !== otp) {
          return res.status(401).json({ error: 'Invalid OTP' });
        }

        // Check if OTP is expired
        const now = new Date();
        if (new Date(user.reset_code_expiry) < now) {
          return res.status(401).json({ error: 'OTP has expired' });
        }

        // Hash new password
        bcrypt.hash(newPassword, 10, (hashErr, hashedPassword) => {
          if (hashErr) {
            console.error('Hash error:', hashErr);
            return res.status(500).json({ error: 'Internal server error' });
          }

          // Update password and clear OTP
          db.query(
            'UPDATE users SET password = ?, reset_code = NULL, reset_code_expiry = NULL WHERE email = ?',
            [hashedPassword, email],
            (updateErr) => {
              if (updateErr) {
                console.error('Update error:', updateErr);
                return res.status(500).json({ error: 'Failed to update password' });
              }

              res.status(200).json({
                success: true,
                message: 'Password reset successfully. Please log in.',
              });
            }
          );
        });
      }
    );
  } catch (error) {
    console.error('Reset password error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

module.exports = router;
