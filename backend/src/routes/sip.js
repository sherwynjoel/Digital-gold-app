const express = require('express');
const { body, validationResult } = require('express-validator');
const { authenticateToken, requireKYC } = require('../middleware/auth');
const sipService = require('../services/sipService');
const { logger } = require('../utils/logger');

const router = express.Router();

// Create SIP plan
router.post('/create', [
  authenticateToken,
  requireKYC,
  body('amount').isFloat({ min: 100 }).withMessage('Minimum SIP amount is ₹100'),
  body('frequency').isIn(['daily', 'weekly', 'monthly']).withMessage('Invalid frequency'),
  body('dayOfMonth').optional().isInt({ min: 1, max: 31 }).withMessage('Day of month must be 1-31'),
  body('dayOfWeek').optional().isInt({ min: 0, max: 6 }).withMessage('Day of week must be 0-6'),
  body('startDate').isISO8601().withMessage('Valid start date required'),
  body('endDate').optional().isISO8601().withMessage('Valid end date required'),
  body('paymentMethod').isIn(['UPI', 'CARD', 'NETBANKING']).withMessage('Invalid payment method')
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
    const sipData = {
      ...req.body,
      dayOfMonth: req.body.dayOfMonth || 1,
      dayOfWeek: req.body.dayOfWeek || 1
    };

    const sipPlan = await sipService.createSipPlan(userId, sipData);

    res.json({
      success: true,
      message: 'SIP plan created successfully',
      data: sipPlan
    });
  } catch (error) {
    logger.error('Create SIP plan error:', error);
    res.status(500).json({
      success: false,
      message: error.message || 'Failed to create SIP plan'
    });
  }
});

// Get user SIP plans
router.get('/', authenticateToken, async (req, res) => {
  try {
    const userId = req.user.id;
    const sipPlans = await sipService.getUserSipPlans(userId);

    res.json({
      success: true,
      data: sipPlans
    });
  } catch (error) {
    logger.error('Get SIP plans error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch SIP plans'
    });
  }
});

// Get SIP plan by ID
router.get('/:sipId', authenticateToken, async (req, res) => {
  try {
    const { sipId } = req.params;
    const userId = req.user.id;

    const sipPlan = await sipService.getSipPlanById(sipId, userId);

    if (!sipPlan) {
      return res.status(404).json({
        success: false,
        message: 'SIP plan not found'
      });
    }

    res.json({
      success: true,
      data: sipPlan
    });
  } catch (error) {
    logger.error('Get SIP plan by ID error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch SIP plan'
    });
  }
});

// Update SIP plan
router.put('/:sipId', [
  authenticateToken,
  body('amount').optional().isFloat({ min: 100 }).withMessage('Minimum SIP amount is ₹100'),
  body('frequency').optional().isIn(['daily', 'weekly', 'monthly']).withMessage('Invalid frequency'),
  body('dayOfMonth').optional().isInt({ min: 1, max: 31 }).withMessage('Day of month must be 1-31'),
  body('dayOfWeek').optional().isInt({ min: 0, max: 6 }).withMessage('Day of week must be 0-6'),
  body('endDate').optional().isISO8601().withMessage('Valid end date required')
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

    const { sipId } = req.params;
    const userId = req.user.id;

    await sipService.updateSipPlan(sipId, userId, req.body);

    res.json({
      success: true,
      message: 'SIP plan updated successfully'
    });
  } catch (error) {
    logger.error('Update SIP plan error:', error);
    res.status(500).json({
      success: false,
      message: error.message || 'Failed to update SIP plan'
    });
  }
});

// Pause SIP plan
router.post('/:sipId/pause', authenticateToken, async (req, res) => {
  try {
    const { sipId } = req.params;
    const userId = req.user.id;

    await sipService.pauseSipPlan(sipId, userId);

    res.json({
      success: true,
      message: 'SIP plan paused successfully'
    });
  } catch (error) {
    logger.error('Pause SIP plan error:', error);
    res.status(500).json({
      success: false,
      message: error.message || 'Failed to pause SIP plan'
    });
  }
});

// Resume SIP plan
router.post('/:sipId/resume', authenticateToken, async (req, res) => {
  try {
    const { sipId } = req.params;
    const userId = req.user.id;

    await sipService.resumeSipPlan(sipId, userId);

    res.json({
      success: true,
      message: 'SIP plan resumed successfully'
    });
  } catch (error) {
    logger.error('Resume SIP plan error:', error);
    res.status(500).json({
      success: false,
      message: error.message || 'Failed to resume SIP plan'
    });
  }
});

// Cancel SIP plan
router.post('/:sipId/cancel', authenticateToken, async (req, res) => {
  try {
    const { sipId } = req.params;
    const userId = req.user.id;

    await sipService.cancelSipPlan(sipId, userId);

    res.json({
      success: true,
      message: 'SIP plan cancelled successfully'
    });
  } catch (error) {
    logger.error('Cancel SIP plan error:', error);
    res.status(500).json({
      success: false,
      message: error.message || 'Failed to cancel SIP plan'
    });
  }
});

// Get SIP statistics
router.get('/stats/overview', authenticateToken, async (req, res) => {
  try {
    const userId = req.user.id;
    const stats = await sipService.getSipStatistics(userId);

    res.json({
      success: true,
      data: stats
    });
  } catch (error) {
    logger.error('Get SIP statistics error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch SIP statistics'
    });
  }
});

module.exports = router;
