const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { body, validationResult } = require('express-validator');
const { db } = require('../config/database');
const { cache } = require('../config/redis');
const { logger } = require('../utils/logger');
const { sendOTP, verifyOTP } = require('../services/smsService');
const { generateRandomOTP } = require('../utils/helpers');

const router = express.Router();

// Generate JWT token
const generateToken = (userId) => {
  return jwt.sign({ userId }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRES_IN || '24h'
  });
};

// Generate refresh token
const generateRefreshToken = (userId) => {
  return jwt.sign({ userId }, process.env.REFRESH_TOKEN_SECRET, {
    expiresIn: '7d'
  });
};

// Register user
router.post('/register', [
  body('mobile').isMobilePhone('en-IN').withMessage('Valid mobile number required'),
  body('firstName').trim().isLength({ min: 2, max: 50 }).withMessage('First name must be 2-50 characters'),
  body('lastName').trim().isLength({ min: 2, max: 50 }).withMessage('Last name must be 2-50 characters'),
  body('email').optional().isEmail().withMessage('Valid email required'),
  body('dateOfBirth').optional().isISO8601().withMessage('Valid date of birth required'),
  body('gender').optional().isIn(['male', 'female', 'other']).withMessage('Valid gender required')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        message: 'Validation failed',
        errors: errors.array()
      });
    }

    const { mobile, firstName, lastName, email, dateOfBirth, gender } = req.body;

    // Check if user already exists
    const existingUser = await db('users').where('mobile', mobile).first();
    if (existingUser) {
      return res.status(409).json({
        success: false,
        message: 'User already exists with this mobile number'
      });
    }

    // Generate temporary password
    const tempPassword = generateRandomOTP(8);
    const passwordHash = await bcrypt.hash(tempPassword, 12);

    // Create user
    const [userId] = await db('users').insert({
      mobile,
      first_name: firstName,
      last_name: lastName,
      email,
      date_of_birth: dateOfBirth,
      gender,
      password_hash: passwordHash,
      is_verified: false
    }).returning('id');

    // Send OTP for verification
    const otp = generateRandomOTP(6);
    await sendOTP(mobile, otp);
    
    // Store OTP in cache
    await cache.set(`otp:${mobile}`, otp, 300); // 5 minutes

    logger.info(`User registered: ${mobile}`);

    res.status(201).json({
      success: true,
      message: 'User registered successfully. Please verify OTP.',
      data: {
        userId: userId.id,
        mobile,
        tempPassword // Remove this in production
      }
    });

  } catch (error) {
    logger.error('Registration error:', error);
    res.status(500).json({
      success: false,
      message: 'Registration failed'
    });
  }
});

// Verify OTP
router.post('/verify-otp', [
  body('mobile').isMobilePhone('en-IN').withMessage('Valid mobile number required'),
  body('otp').isLength({ min: 6, max: 6 }).withMessage('OTP must be 6 digits')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        message: 'Validation failed',
        errors: errors.array()
      });
    }

    const { mobile, otp } = req.body;

    // Verify OTP
    const isValidOTP = await verifyOTP(mobile, otp);
    if (!isValidOTP) {
      return res.status(400).json({
        success: false,
        message: 'Invalid or expired OTP'
      });
    }

    // Update user as verified
    await db('users')
      .where('mobile', mobile)
      .update({ is_verified: true });

    // Get user details
    const user = await db('users')
      .select('id', 'mobile', 'email', 'first_name', 'last_name', 'is_verified')
      .where('mobile', mobile)
      .first();

    // Generate tokens
    const token = generateToken(user.id);
    const refreshToken = generateRefreshToken(user.id);

    // Store refresh token in cache
    await cache.set(`refresh_token:${user.id}`, refreshToken, 7 * 24 * 60 * 60); // 7 days

    logger.info(`User verified: ${mobile}`);

    res.json({
      success: true,
      message: 'OTP verified successfully',
      data: {
        user,
        token,
        refreshToken
      }
    });

  } catch (error) {
    logger.error('OTP verification error:', error);
    res.status(500).json({
      success: false,
      message: 'OTP verification failed'
    });
  }
});

// Resend OTP
router.post('/resend-otp', [
  body('mobile').isMobilePhone('en-IN').withMessage('Valid mobile number required')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        message: 'Validation failed',
        errors: errors.array()
      });
    }

    const { mobile } = req.body;

    // Check if user exists
    const user = await db('users').where('mobile', mobile).first();
    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found'
      });
    }

    // Generate and send OTP
    const otp = generateRandomOTP(6);
    await sendOTP(mobile, otp);
    
    // Store OTP in cache
    await cache.set(`otp:${mobile}`, otp, 300); // 5 minutes

    logger.info(`OTP resent to: ${mobile}`);

    res.json({
      success: true,
      message: 'OTP sent successfully'
    });

  } catch (error) {
    logger.error('Resend OTP error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to resend OTP'
    });
  }
});

// Login
router.post('/login', [
  body('mobile').isMobilePhone('en-IN').withMessage('Valid mobile number required'),
  body('password').isLength({ min: 6 }).withMessage('Password must be at least 6 characters')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        message: 'Validation failed',
        errors: errors.array()
      });
    }

    const { mobile, password, deviceId } = req.body;

    // Find user
    const user = await db('users')
      .select('id', 'mobile', 'email', 'first_name', 'last_name', 'password_hash', 'is_verified', 'is_active')
      .where('mobile', mobile)
      .first();

    if (!user) {
      return res.status(401).json({
        success: false,
        message: 'Invalid credentials'
      });
    }

    if (!user.is_active) {
      return res.status(401).json({
        success: false,
        message: 'Account is deactivated'
      });
    }

    // Verify password
    const isValidPassword = await bcrypt.compare(password, user.password_hash);
    if (!isValidPassword) {
      return res.status(401).json({
        success: false,
        message: 'Invalid credentials'
      });
    }

    // Update device ID and last login
    await db('users')
      .where('id', user.id)
      .update({
        device_id: deviceId,
        last_login_at: new Date()
      });

    // Generate tokens
    const token = generateToken(user.id);
    const refreshToken = generateRefreshToken(user.id);

    // Store refresh token in cache
    await cache.set(`refresh_token:${user.id}`, refreshToken, 7 * 24 * 60 * 60); // 7 days

    // Remove password from response
    delete user.password_hash;

    logger.info(`User logged in: ${mobile}`);

    res.json({
      success: true,
      message: 'Login successful',
      data: {
        user,
        token,
        refreshToken
      }
    });

  } catch (error) {
    logger.error('Login error:', error);
    res.status(500).json({
      success: false,
      message: 'Login failed'
    });
  }
});

// Refresh token
router.post('/refresh-token', [
  body('refreshToken').notEmpty().withMessage('Refresh token required')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        message: 'Validation failed',
        errors: errors.array()
      });
    }

    const { refreshToken } = req.body;

    // Verify refresh token
    const decoded = jwt.verify(refreshToken, process.env.REFRESH_TOKEN_SECRET);
    
    // Check if refresh token exists in cache
    const storedToken = await cache.get(`refresh_token:${decoded.userId}`);
    if (!storedToken || storedToken !== refreshToken) {
      return res.status(401).json({
        success: false,
        message: 'Invalid refresh token'
      });
    }

    // Generate new tokens
    const newToken = generateToken(decoded.userId);
    const newRefreshToken = generateRefreshToken(decoded.userId);

    // Update refresh token in cache
    await cache.set(`refresh_token:${decoded.userId}`, newRefreshToken, 7 * 24 * 60 * 60);

    res.json({
      success: true,
      message: 'Token refreshed successfully',
      data: {
        token: newToken,
        refreshToken: newRefreshToken
      }
    });

  } catch (error) {
    logger.error('Token refresh error:', error);
    res.status(401).json({
      success: false,
      message: 'Invalid refresh token'
    });
  }
});

// Logout
router.post('/logout', async (req, res) => {
  try {
    const authHeader = req.headers['authorization'];
    const token = authHeader && authHeader.split(' ')[1];

    if (token) {
      const decoded = jwt.decode(token);
      if (decoded && decoded.userId) {
        // Remove refresh token from cache
        await cache.del(`refresh_token:${decoded.userId}`);
      }
    }

    res.json({
      success: true,
      message: 'Logout successful'
    });

  } catch (error) {
    logger.error('Logout error:', error);
    res.status(500).json({
      success: false,
      message: 'Logout failed'
    });
  }
});

module.exports = router;
