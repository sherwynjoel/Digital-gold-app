const express = require('express');
const { body, validationResult } = require('express-validator');
const { authenticateToken, requireKYC } = require('../middleware/auth');
const goldPriceService = require('../services/goldPriceService');
const { logger } = require('../utils/logger');

const router = express.Router();

// Get current gold prices
router.get('/prices', async (req, res) => {
  try {
    const prices = await goldPriceService.getCurrentPrice();
    
    res.json({
      success: true,
      data: prices
    });
  } catch (error) {
    logger.error('Get prices error:', error);
    res.status(500).json({
      success: false,
      message: 'Unable to fetch gold prices'
    });
  }
});

// Get historical prices
router.get('/prices/historical', [
  body('days').optional().isInt({ min: 1, max: 365 }).withMessage('Days must be between 1 and 365')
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

    const days = parseInt(req.query.days) || 30;
    const prices = await goldPriceService.getHistoricalPrices(days);
    
    res.json({
      success: true,
      data: prices
    });
  } catch (error) {
    logger.error('Get historical prices error:', error);
    res.status(500).json({
      success: false,
      message: 'Unable to fetch historical prices'
    });
  }
});

// Calculate gold amount for investment
router.post('/calculate', [
  body('amount').isFloat({ min: 1 }).withMessage('Amount must be greater than 0'),
  body('priceType').optional().isIn(['buy', 'sell']).withMessage('Price type must be buy or sell')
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

    const { amount, priceType = 'buy' } = req.body;
    const calculation = await goldPriceService.calculateGoldAmount(amount, priceType);
    
    res.json({
      success: true,
      data: calculation
    });
  } catch (error) {
    logger.error('Calculate gold amount error:', error);
    res.status(500).json({
      success: false,
      message: 'Unable to calculate gold amount'
    });
  }
});

// Calculate investment value
router.post('/value', [
  body('grams').isFloat({ min: 0.001 }).withMessage('Grams must be greater than 0'),
  body('priceType').optional().isIn(['buy', 'sell']).withMessage('Price type must be buy or sell')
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

    const { grams, priceType = 'sell' } = req.body;
    const calculation = await goldPriceService.calculateInvestmentValue(grams, priceType);
    
    res.json({
      success: true,
      data: calculation
    });
  } catch (error) {
    logger.error('Calculate investment value error:', error);
    res.status(500).json({
      success: false,
      message: 'Unable to calculate investment value'
    });
  }
});

// Get price alerts for user
router.get('/alerts', authenticateToken, async (req, res) => {
  try {
    const alerts = await goldPriceService.getPriceAlerts(req.user.id);
    
    res.json({
      success: true,
      data: alerts
    });
  } catch (error) {
    logger.error('Get price alerts error:', error);
    res.status(500).json({
      success: false,
      message: 'Unable to fetch price alerts'
    });
  }
});

// Create price alert
router.post('/alerts', [
  authenticateToken,
  body('targetPrice').isFloat({ min: 1 }).withMessage('Target price must be greater than 0'),
  body('alertType').isIn(['above', 'below']).withMessage('Alert type must be above or below')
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

    const { targetPrice, alertType } = req.body;
    const alertId = await goldPriceService.createPriceAlert(req.user.id, targetPrice, alertType);
    
    res.json({
      success: true,
      message: 'Price alert created successfully',
      data: { alertId }
    });
  } catch (error) {
    logger.error('Create price alert error:', error);
    res.status(500).json({
      success: false,
      message: 'Unable to create price alert'
    });
  }
});

// Get gold market status
router.get('/status', async (req, res) => {
  try {
    const currentPrice = await goldPriceService.getCurrentPrice();
    const isBusinessHours = require('../utils/helpers').isBusinessHours();
    
    res.json({
      success: true,
      data: {
        isMarketOpen: isBusinessHours,
        currentPrice: currentPrice.spotPrice,
        lastUpdated: currentPrice.timestamp,
        nextUpdate: new Date(Date.now() + 60000) // Next update in 1 minute
      }
    });
  } catch (error) {
    logger.error('Get market status error:', error);
    res.status(500).json({
      success: false,
      message: 'Unable to fetch market status'
    });
  }
});

module.exports = router;
