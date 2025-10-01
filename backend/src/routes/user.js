const express = require('express');
const { body, validationResult } = require('express-validator');
const { authenticateToken } = require('../middleware/auth');
const { db } = require('../config/database');
const { hashPIN, verifyPIN, formatCurrency } = require('../utils/helpers');
const { logger } = require('../utils/logger');

const router = express.Router();

// Get user profile
router.get('/profile', authenticateToken, async (req, res) => {
  try {
    const userId = req.user.id;
    
    const user = await db('users')
      .select('id', 'mobile', 'email', 'first_name', 'last_name', 'date_of_birth', 'gender', 'is_verified', 'is_kyc_verified', 'created_at')
      .where('id', userId)
      .first();

    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found'
      });
    }

    res.json({
      success: true,
      data: user
    });
  } catch (error) {
    logger.error('Get user profile error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch user profile'
    });
  }
});

// Update user profile
router.put('/profile', [
  authenticateToken,
  body('firstName').optional().trim().isLength({ min: 2, max: 50 }).withMessage('First name must be 2-50 characters'),
  body('lastName').optional().trim().isLength({ min: 2, max: 50 }).withMessage('Last name must be 2-50 characters'),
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

    const userId = req.user.id;
    const { firstName, lastName, email, dateOfBirth, gender } = req.body;

    const updateData = {};
    if (firstName) updateData.first_name = firstName;
    if (lastName) updateData.last_name = lastName;
    if (email) updateData.email = email;
    if (dateOfBirth) updateData.date_of_birth = dateOfBirth;
    if (gender) updateData.gender = gender;
    updateData.updated_at = new Date();

    await db('users')
      .where('id', userId)
      .update(updateData);

    res.json({
      success: true,
      message: 'Profile updated successfully'
    });
  } catch (error) {
    logger.error('Update user profile error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to update profile'
    });
  }
});

// Set PIN
router.post('/pin', [
  authenticateToken,
  body('pin').isLength({ min: 4, max: 6 }).isNumeric().withMessage('PIN must be 4-6 digits')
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

    const userId = req.user.id;
    const { pin } = req.body;

    const pinHash = await hashPIN(pin);

    await db('users')
      .where('id', userId)
      .update({
        pin_hash: pinHash,
        updated_at: new Date()
      });

    res.json({
      success: true,
      message: 'PIN set successfully'
    });
  } catch (error) {
    logger.error('Set PIN error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to set PIN'
    });
  }
});

// Verify PIN
router.post('/pin/verify', [
  authenticateToken,
  body('pin').isLength({ min: 4, max: 6 }).isNumeric().withMessage('PIN must be 4-6 digits')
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

    const userId = req.user.id;
    const { pin } = req.body;

    const user = await db('users')
      .select('pin_hash')
      .where('id', userId)
      .first();

    if (!user || !user.pin_hash) {
      return res.status(400).json({
        success: false,
        message: 'PIN not set'
      });
    }

    const isValidPIN = await verifyPIN(pin, user.pin_hash);

    if (!isValidPIN) {
      return res.status(401).json({
        success: false,
        message: 'Invalid PIN'
      });
    }

    res.json({
      success: true,
      message: 'PIN verified successfully'
    });
  } catch (error) {
    logger.error('Verify PIN error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to verify PIN'
    });
  }
});

// Get gold holdings
router.get('/holdings', authenticateToken, async (req, res) => {
  try {
    const userId = req.user.id;

    const holdings = await db('gold_holdings')
      .where('user_id', userId)
      .first();

    if (!holdings) {
      return res.json({
        success: true,
        data: {
          totalGrams: 0,
          availableGrams: 0,
          lockedGrams: 0,
          currentValue: 0,
          totalInvested: 0,
          unrealizedPnl: 0
        }
      });
    }

    // Get current gold price for value calculation
    const goldPriceService = require('../services/goldPriceService');
    const currentPrice = await goldPriceService.getCurrentPrice();
    const currentValue = holdings.total_grams * currentPrice.sellPrice;

    res.json({
      success: true,
      data: {
        totalGrams: parseFloat(holdings.total_grams),
        availableGrams: parseFloat(holdings.available_grams),
        lockedGrams: parseFloat(holdings.locked_grams),
        currentValue: parseFloat(currentValue.toFixed(2)),
        totalInvested: parseFloat(holdings.total_invested),
        unrealizedPnl: parseFloat((currentValue - holdings.total_invested).toFixed(2)),
        averageBuyPrice: parseFloat(holdings.average_buy_price),
        lastUpdated: holdings.last_updated_at
      }
    });
  } catch (error) {
    logger.error('Get holdings error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch holdings'
    });
  }
});

// Get portfolio summary
router.get('/portfolio', authenticateToken, async (req, res) => {
  try {
    const userId = req.user.id;

    // Get holdings
    const holdings = await db('gold_holdings')
      .where('user_id', userId)
      .first();

    // Get transaction summary
    const transactionSummary = await db('transactions')
      .where('user_id', userId)
      .where('status', 'completed')
      .select(
        db.raw('SUM(CASE WHEN type = ? THEN amount ELSE 0 END) as total_invested', ['buy']),
        db.raw('SUM(CASE WHEN type = ? THEN amount ELSE 0 END) as total_sold', ['sell']),
        db.raw('SUM(CASE WHEN type = ? THEN grams ELSE 0 END) as total_grams_bought', ['buy']),
        db.raw('SUM(CASE WHEN type = ? THEN grams ELSE 0 END) as total_grams_sold', ['sell'])
      )
      .first();

    // Get current gold price
    const goldPriceService = require('../services/goldPriceService');
    const currentPrice = await goldPriceService.getCurrentPrice();
    
    const currentValue = holdings ? holdings.total_grams * currentPrice.sellPrice : 0;
    const totalInvested = parseFloat(transactionSummary.total_invested || 0);
    const totalSold = parseFloat(transactionSummary.total_sold || 0);
    const unrealizedPnl = currentValue - (totalInvested - totalSold);

    res.json({
      success: true,
      data: {
        holdings: {
          totalGrams: holdings ? parseFloat(holdings.total_grams) : 0,
          availableGrams: holdings ? parseFloat(holdings.available_grams) : 0,
          lockedGrams: holdings ? parseFloat(holdings.locked_grams) : 0
        },
        financial: {
          totalInvested: totalInvested,
          totalSold: totalSold,
          currentValue: parseFloat(currentValue.toFixed(2)),
          unrealizedPnl: parseFloat(unrealizedPnl.toFixed(2)),
          realizedPnl: totalSold - (totalInvested - (holdings ? holdings.total_grams * (holdings.average_buy_price || 0) : 0))
        },
        currentPrice: {
          buyPrice: currentPrice.buyPrice,
          sellPrice: currentPrice.sellPrice,
          spotPrice: currentPrice.spotPrice,
          lastUpdated: currentPrice.timestamp
        }
      }
    });
  } catch (error) {
    logger.error('Get portfolio error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch portfolio'
    });
  }
});

// Update device token for push notifications
router.post('/device-token', [
  authenticateToken,
  body('fcmToken').notEmpty().withMessage('FCM token required')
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

    const userId = req.user.id;
    const { fcmToken } = req.body;

    await db('users')
      .where('id', userId)
      .update({
        fcm_token: fcmToken,
        updated_at: new Date()
      });

    res.json({
      success: true,
      message: 'Device token updated successfully'
    });
  } catch (error) {
    logger.error('Update device token error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to update device token'
    });
  }
});

// Delete account
router.delete('/account', [
  authenticateToken,
  body('pin').isLength({ min: 4, max: 6 }).isNumeric().withMessage('PIN required for account deletion')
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

    const userId = req.user.id;
    const { pin } = req.body;

    // Verify PIN
    const user = await db('users')
      .select('pin_hash')
      .where('id', userId)
      .first();

    if (!user || !user.pin_hash) {
      return res.status(400).json({
        success: false,
        message: 'PIN not set'
      });
    }

    const isValidPIN = await verifyPIN(pin, user.pin_hash);
    if (!isValidPIN) {
      return res.status(401).json({
        success: false,
        message: 'Invalid PIN'
      });
    }

    // Check if user has any active holdings
    const holdings = await db('gold_holdings')
      .where('user_id', userId)
      .first();

    if (holdings && holdings.total_grams > 0) {
      return res.status(400).json({
        success: false,
        message: 'Cannot delete account with active gold holdings. Please sell all gold first.'
      });
    }

    // Deactivate account instead of deleting
    await db('users')
      .where('id', userId)
      .update({
        is_active: false,
        updated_at: new Date()
      });

    res.json({
      success: true,
      message: 'Account deactivated successfully'
    });
  } catch (error) {
    logger.error('Delete account error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to delete account'
    });
  }
});

module.exports = router;
