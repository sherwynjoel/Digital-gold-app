const express = require('express');
const { body, validationResult } = require('express-validator');
const { authenticateToken, requireAdmin } = require('../middleware/auth');
const { db } = require('../config/database');
const { logger } = require('../utils/logger');

const router = express.Router();

// Get dashboard statistics
router.get('/dashboard', [authenticateToken, requireAdmin], async (req, res) => {
  try {
    // Get user statistics
    const userStats = await db('users')
      .select(
        db.raw('COUNT(*) as total_users'),
        db.raw('COUNT(CASE WHEN is_verified = true THEN 1 END) as verified_users'),
        db.raw('COUNT(CASE WHEN is_kyc_verified = true THEN 1 END) as kyc_verified_users'),
        db.raw('COUNT(CASE WHEN created_at >= NOW() - INTERVAL \'30 days\' THEN 1 END) as new_users_30d')
      )
      .first();

    // Get transaction statistics
    const transactionStats = await db('transactions')
      .select(
        db.raw('COUNT(*) as total_transactions'),
        db.raw('COUNT(CASE WHEN status = \'completed\' THEN 1 END) as completed_transactions'),
        db.raw('COUNT(CASE WHEN type = \'buy\' AND status = \'completed\' THEN 1 END) as buy_transactions'),
        db.raw('COUNT(CASE WHEN type = \'sell\' AND status = \'completed\' THEN 1 END) as sell_transactions'),
        db.raw('SUM(CASE WHEN type = \'buy\' AND status = \'completed\' THEN amount ELSE 0 END) as total_buy_amount'),
        db.raw('SUM(CASE WHEN type = \'sell\' AND status = \'completed\' THEN amount ELSE 0 END) as total_sell_amount')
      )
      .first();

    // Get gold holdings statistics
    const holdingsStats = await db('gold_holdings')
      .select(
        db.raw('SUM(total_grams) as total_gold_grams'),
        db.raw('SUM(current_value) as total_current_value'),
        db.raw('SUM(total_invested) as total_invested'),
        db.raw('AVG(average_buy_price) as avg_buy_price')
      )
      .first();

    // Get recent transactions
    const recentTransactions = await db('transactions')
      .select(
        'transactions.*',
        'users.first_name',
        'users.last_name',
        'users.mobile'
      )
      .leftJoin('users', 'transactions.user_id', 'users.id')
      .orderBy('transactions.created_at', 'desc')
      .limit(10);

    res.json({
      success: true,
      data: {
        users: userStats,
        transactions: transactionStats,
        holdings: holdingsStats,
        recentTransactions
      }
    });
  } catch (error) {
    logger.error('Get admin dashboard error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch dashboard data'
    });
  }
});

// Get all users
router.get('/users', [authenticateToken, requireAdmin], async (req, res) => {
  try {
    const limit = parseInt(req.query.limit) || 20;
    const offset = parseInt(req.query.offset) || 0;
    const search = req.query.search;
    const status = req.query.status;

    let query = db('users')
      .select(
        'id',
        'mobile',
        'email',
        'first_name',
        'last_name',
        'is_verified',
        'is_kyc_verified',
        'is_active',
        'created_at',
        'last_login_at'
      )
      .orderBy('created_at', 'desc')
      .limit(limit)
      .offset(offset);

    if (search) {
      query = query.where(function() {
        this.where('mobile', 'like', `%${search}%`)
            .orWhere('email', 'like', `%${search}%`)
            .orWhere('first_name', 'like', `%${search}%`)
            .orWhere('last_name', 'like', `%${search}%`);
      });
    }

    if (status) {
      if (status === 'active') {
        query = query.where('is_active', true);
      } else if (status === 'inactive') {
        query = query.where('is_active', false);
      } else if (status === 'verified') {
        query = query.where('is_verified', true);
      } else if (status === 'kyc_verified') {
        query = query.where('is_kyc_verified', true);
      }
    }

    const users = await query;

    const total = await db('users')
      .count('* as count')
      .first();

    res.json({
      success: true,
      data: {
        users,
        total: parseInt(total.count),
        limit,
        offset
      }
    });
  } catch (error) {
    logger.error('Get users error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch users'
    });
  }
});

// Get user details
router.get('/users/:userId', [authenticateToken, requireAdmin], async (req, res) => {
  try {
    const { userId } = req.params;

    const user = await db('users')
      .select('*')
      .where('id', userId)
      .first();

    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found'
      });
    }

    // Get user's gold holdings
    const holdings = await db('gold_holdings')
      .where('user_id', userId)
      .first();

    // Get user's transactions
    const transactions = await db('transactions')
      .where('user_id', userId)
      .orderBy('created_at', 'desc')
      .limit(20);

    // Get KYC documents
    const kycDoc = await db('kyc_documents')
      .where('user_id', userId)
      .orderBy('created_at', 'desc')
      .first();

    res.json({
      success: true,
      data: {
        user,
        holdings,
        transactions,
        kyc: kycDoc
      }
    });
  } catch (error) {
    logger.error('Get user details error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch user details'
    });
  }
});

// Update user status
router.put('/users/:userId/status', [
  authenticateToken,
  requireAdmin,
  body('isActive').isBoolean().withMessage('isActive must be a boolean')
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

    const { userId } = req.params;
    const { isActive } = req.body;

    await db('users')
      .where('id', userId)
      .update({
        is_active: isActive,
        updated_at: new Date()
      });

    res.json({
      success: true,
      message: `User ${isActive ? 'activated' : 'deactivated'} successfully`
    });
  } catch (error) {
    logger.error('Update user status error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to update user status'
    });
  }
});

// Get all transactions
router.get('/transactions', [authenticateToken, requireAdmin], async (req, res) => {
  try {
    const limit = parseInt(req.query.limit) || 20;
    const offset = parseInt(req.query.offset) || 0;
    const type = req.query.type;
    const status = req.query.status;
    const startDate = req.query.startDate;
    const endDate = req.query.endDate;

    let query = db('transactions')
      .select(
        'transactions.*',
        'users.first_name',
        'users.last_name',
        'users.mobile'
      )
      .leftJoin('users', 'transactions.user_id', 'users.id')
      .orderBy('transactions.created_at', 'desc')
      .limit(limit)
      .offset(offset);

    if (type) {
      query = query.where('transactions.type', type);
    }

    if (status) {
      query = query.where('transactions.status', status);
    }

    if (startDate) {
      query = query.where('transactions.created_at', '>=', startDate);
    }

    if (endDate) {
      query = query.where('transactions.created_at', '<=', endDate);
    }

    const transactions = await query;

    const total = await db('transactions')
      .count('* as count')
      .first();

    res.json({
      success: true,
      data: {
        transactions,
        total: parseInt(total.count),
        limit,
        offset
      }
    });
  } catch (error) {
    logger.error('Get transactions error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch transactions'
    });
  }
});

// Get gold holdings summary
router.get('/holdings', [authenticateToken, requireAdmin], async (req, res) => {
  try {
    const holdings = await db('gold_holdings')
      .select(
        'gold_holdings.*',
        'users.first_name',
        'users.last_name',
        'users.mobile'
      )
      .leftJoin('users', 'gold_holdings.user_id', 'users.id')
      .where('gold_holdings.total_grams', '>', 0)
      .orderBy('gold_holdings.total_grams', 'desc');

    const totalStats = await db('gold_holdings')
      .select(
        db.raw('SUM(total_grams) as total_gold_grams'),
        db.raw('SUM(current_value) as total_current_value'),
        db.raw('SUM(total_invested) as total_invested'),
        db.raw('COUNT(*) as total_holders')
      )
      .first();

    res.json({
      success: true,
      data: {
        holdings,
        totalStats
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

// Get system settings
router.get('/settings', [authenticateToken, requireAdmin], async (req, res) => {
  try {
    // This would typically fetch from a settings table
    const settings = {
      goldSpreadPercentage: 0.5,
      minInvestmentAmount: 100,
      maxInvestmentAmount: 1000000,
      minSellAmount: 0.001,
      feesPercentage: 0.5,
      taxPercentage: 3,
      kycRequired: true,
      maintenanceMode: false
    };

    res.json({
      success: true,
      data: settings
    });
  } catch (error) {
    logger.error('Get settings error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch settings'
    });
  }
});

// Update system settings
router.put('/settings', [
  authenticateToken,
  requireAdmin,
  body('goldSpreadPercentage').optional().isFloat({ min: 0, max: 10 }).withMessage('Spread must be between 0 and 10'),
  body('minInvestmentAmount').optional().isFloat({ min: 1 }).withMessage('Min investment must be at least 1'),
  body('maxInvestmentAmount').optional().isFloat({ min: 1 }).withMessage('Max investment must be at least 1'),
  body('minSellAmount').optional().isFloat({ min: 0.001 }).withMessage('Min sell amount must be at least 0.001'),
  body('feesPercentage').optional().isFloat({ min: 0, max: 10 }).withMessage('Fees must be between 0 and 10'),
  body('taxPercentage').optional().isFloat({ min: 0, max: 20 }).withMessage('Tax must be between 0 and 20'),
  body('kycRequired').optional().isBoolean().withMessage('KYC required must be boolean'),
  body('maintenanceMode').optional().isBoolean().withMessage('Maintenance mode must be boolean')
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

    // In production, this would update a settings table
    // For now, we'll just return success

    res.json({
      success: true,
      message: 'Settings updated successfully'
    });
  } catch (error) {
    logger.error('Update settings error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to update settings'
    });
  }
});

module.exports = router;
