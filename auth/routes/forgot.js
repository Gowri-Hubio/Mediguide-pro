const express = require('express');
const db = require('../db');
const { sendOtpEmail } = require('../email');
require('dotenv').config();

const router = express.Router();

// Generate 6-digit OTP
const generateOtp = () => {
  return Math.floor(100000 + Math.random() * 900000).toString();
};

/**
 * POST /auth/forgot
 * Request password reset OTP
 */
router.post('/forgot', (req, res) => {
  try {
    const { email } = req.body;

    // Validation
    if (!email) {
      return res.status(400).json({ error: 'Email is required' });
    }

    // Check if user exists
    db.query(
      'SELECT id, email FROM users WHERE email = ?',
      [email],
      (err, users) => {
        if (err) {
          console.error('Database error:', err);
          return res.status(500).json({ error: 'Internal server error' });
        }

        if (users.length === 0) {
          // Don't reveal if email exists (security best practice)
          return res.status(200).json({
            success: true,
            message: 'If email exists, OTP has been sent',
          });
        }

        // Generate OTP
        const otp = generateOtp();

        // Set expiry time to 10 minutes from now
        const expiryTime = new Date(Date.now() + 10 * 60 * 1000);

        // Update user with OTP and expiry
        db.query(
          'UPDATE users SET reset_code = ?, reset_code_expiry = ? WHERE email = ?',
          [otp, expiryTime, email],
          (updateErr) => {
            if (updateErr) {
              console.error('Update error:', updateErr);
              return res.status(500).json({ error: 'Failed to save OTP' });
            }

            // Send OTP email
            sendOtpEmail(email, otp, (emailErr, result) => {
              if (emailErr || !result) {
                console.error('Email error:', emailErr);
                return res.status(500).json({ error: 'Failed to send OTP email' });
              }

              res.status(200).json({
                success: true,
                message: 'OTP sent successfully to your email',
              });
            });
          }
        );
      }
    );
  } catch (error) {
    console.error('Forgot password error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

module.exports = router;
