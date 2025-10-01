const express = require('express');
const { body, validationResult } = require('express-validator');
const { authenticateToken, requireKYC } = require('../middleware/auth');
const transactionService = require('../services/transactionService');
const { logger } = require('../utils/logger');

const router = express.Router();

// Buy gold
router.post('/buy', [
  authenticateToken,
  requireKYC,
  body('amount').isFloat({ min: 100 }).withMessage('Minimum investment amount is ₹100'),
  body('paymentMethod').optional().isIn(['UPI', 'CARD', 'NETBANKING', 'WALLET']).withMessage('Invalid payment method')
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

    const { amount, paymentMethod = 'UPI' } = req.body;
    const userId = req.user.id;

    const result = await transactionService.createBuyTransaction(userId, amount, paymentMethod);

    res.json({
      success: true,
      message: 'Buy order created successfully',
      data: {
        transaction: result.transaction,
        paymentOrder: result.razorpayOrder
      }
    });
  } catch (error) {
    logger.error('Buy gold error:', error);
    res.status(500).json({
      success: false,
      message: error.message || 'Failed to create buy order'
    });
  }
});

// Sell gold
router.post('/sell', [
  authenticateToken,
  requireKYC,
  body('grams').isFloat({ min: 0.001 }).withMessage('Minimum sell amount is 0.001 grams'),
  body('paymentMethod').optional().isIn(['UPI', 'BANK_TRANSFER']).withMessage('Invalid payment method')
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

    const { grams, paymentMethod = 'UPI' } = req.body;
    const userId = req.user.id;

    const transaction = await transactionService.createSellTransaction(userId, grams, paymentMethod);

    res.json({
      success: true,
      message: 'Sell order created successfully',
      data: { transaction }
    });
  } catch (error) {
    logger.error('Sell gold error:', error);
    res.status(500).json({
      success: false,
      message: error.message || 'Failed to create sell order'
    });
  }
});

// Process buy transaction (webhook)
router.post('/buy/process', [
  body('transactionId').notEmpty().withMessage('Transaction ID required'),
  body('razorpayPaymentId').notEmpty().withMessage('Razorpay payment ID required'),
  body('razorpaySignature').notEmpty().withMessage('Razorpay signature required')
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

    const { transactionId, razorpayPaymentId, razorpaySignature } = req.body;

    const result = await transactionService.processBuyTransaction(
      transactionId,
      razorpayPaymentId,
      razorpaySignature
    );

    res.json({
      success: true,
      message: 'Buy transaction processed successfully',
      data: result
    });
  } catch (error) {
    logger.error('Process buy transaction error:', error);
    res.status(500).json({
      success: false,
      message: error.message || 'Failed to process buy transaction'
    });
  }
});

// Process sell transaction
router.post('/sell/process', [
  authenticateToken,
  body('transactionId').notEmpty().withMessage('Transaction ID required')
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

    const { transactionId } = req.body;
    const userId = req.user.id;

    // Verify transaction belongs to user
    const transaction = await transactionService.getTransactionById(transactionId, userId);
    if (!transaction) {
      return res.status(404).json({
        success: false,
        message: 'Transaction not found'
      });
    }

    const result = await transactionService.processSellTransaction(transactionId);

    res.json({
      success: true,
      message: 'Sell transaction processed successfully',
      data: result
    });
  } catch (error) {
    logger.error('Process sell transaction error:', error);
    res.status(500).json({
      success: false,
      message: error.message || 'Failed to process sell transaction'
    });
  }
});

// Get user transactions
router.get('/', [
  authenticateToken,
  body('limit').optional().isInt({ min: 1, max: 100 }).withMessage('Limit must be between 1 and 100'),
  body('offset').optional().isInt({ min: 0 }).withMessage('Offset must be non-negative')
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
    const limit = parseInt(req.query.limit) || 20;
    const offset = parseInt(req.query.offset) || 0;

    const result = await transactionService.getUserTransactions(userId, limit, offset);

    res.json({
      success: true,
      data: result
    });
  } catch (error) {
    logger.error('Get transactions error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch transactions'
    });
  }
});

// Get transaction by ID
router.get('/:transactionId', authenticateToken, async (req, res) => {
  try {
    const { transactionId } = req.params;
    const userId = req.user.id;

    const transaction = await transactionService.getTransactionById(transactionId, userId);

    if (!transaction) {
      return res.status(404).json({
        success: false,
        message: 'Transaction not found'
      });
    }

    res.json({
      success: true,
      data: transaction
    });
  } catch (error) {
    logger.error('Get transaction by ID error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch transaction'
    });
  }
});

// Cancel transaction
router.post('/:transactionId/cancel', authenticateToken, async (req, res) => {
  try {
    const { transactionId } = req.params;
    const userId = req.user.id;

    // Verify transaction belongs to user
    const transaction = await transactionService.getTransactionById(transactionId, userId);
    if (!transaction) {
      return res.status(404).json({
        success: false,
        message: 'Transaction not found'
      });
    }

    if (transaction.status !== 'pending') {
      return res.status(400).json({
        success: false,
        message: 'Only pending transactions can be cancelled'
      });
    }

    // Update transaction status
    await transactionService.updateTransactionStatus(transactionId, 'cancelled', 'Cancelled by user');

    res.json({
      success: true,
      message: 'Transaction cancelled successfully'
    });
  } catch (error) {
    logger.error('Cancel transaction error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to cancel transaction'
    });
  }
});

module.exports = router;
