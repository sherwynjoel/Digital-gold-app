const express = require('express');
const { body, validationResult } = require('express-validator');
const { authenticateToken, requireKYC } = require('../middleware/auth');
const redemptionService = require('../services/redemptionService');
const { logger } = require('../utils/logger');

const router = express.Router();

// Get redemption catalog
router.get('/catalog', async (req, res) => {
  try {
    const category = req.query.category;
    const limit = parseInt(req.query.limit) || 20;
    const offset = parseInt(req.query.offset) || 0;

    const catalog = await redemptionService.getRedemptionCatalog(category, limit, offset);

    res.json({
      success: true,
      data: catalog
    });
  } catch (error) {
    logger.error('Get redemption catalog error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch redemption catalog'
    });
  }
});

// Get catalog item by ID
router.get('/catalog/:itemId', async (req, res) => {
  try {
    const { itemId } = req.params;
    const item = await redemptionService.getCatalogItemById(itemId);

    if (!item) {
      return res.status(404).json({
        success: false,
        message: 'Catalog item not found'
      });
    }

    res.json({
      success: true,
      data: item
    });
  } catch (error) {
    logger.error('Get catalog item error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch catalog item'
    });
  }
});

// Get redemption categories
router.get('/categories', async (req, res) => {
  try {
    const categories = await redemptionService.getRedemptionCategories();

    res.json({
      success: true,
      data: categories
    });
  } catch (error) {
    logger.error('Get redemption categories error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch categories'
    });
  }
});

// Create redemption request
router.post('/request', [
  authenticateToken,
  requireKYC,
  body('catalogItemId').notEmpty().withMessage('Catalog item ID required'),
  body('gramsRequested').isFloat({ min: 0.001 }).withMessage('Grams must be greater than 0'),
  body('deliveryAddress.address').notEmpty().withMessage('Delivery address required'),
  body('deliveryAddress.city').notEmpty().withMessage('City required'),
  body('deliveryAddress.state').notEmpty().withMessage('State required'),
  body('deliveryAddress.pincode').isLength({ min: 6, max: 6 }).withMessage('Valid pincode required'),
  body('deliveryAddress.phone').isMobilePhone('en-IN').withMessage('Valid phone number required')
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
    const requestData = {
      catalogItemId: req.body.catalogItemId,
      gramsRequested: req.body.gramsRequested,
      deliveryAddress: req.body.deliveryAddress
    };

    const redemptionRequest = await redemptionService.createRedemptionRequest(userId, requestData);

    res.json({
      success: true,
      message: 'Redemption request created successfully',
      data: redemptionRequest
    });
  } catch (error) {
    logger.error('Create redemption request error:', error);
    res.status(500).json({
      success: false,
      message: error.message || 'Failed to create redemption request'
    });
  }
});

// Get user redemption requests
router.get('/requests', authenticateToken, async (req, res) => {
  try {
    const userId = req.user.id;
    const limit = parseInt(req.query.limit) || 20;
    const offset = parseInt(req.query.offset) || 0;

    const requests = await redemptionService.getUserRedemptionRequests(userId, limit, offset);

    res.json({
      success: true,
      data: requests
    });
  } catch (error) {
    logger.error('Get user redemption requests error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch redemption requests'
    });
  }
});

// Get redemption request by ID
router.get('/requests/:requestId', authenticateToken, async (req, res) => {
  try {
    const { requestId } = req.params;
    const userId = req.user.id;

    const request = await redemptionService.getRedemptionRequestById(requestId, userId);

    if (!request) {
      return res.status(404).json({
        success: false,
        message: 'Redemption request not found'
      });
    }

    res.json({
      success: true,
      data: request
    });
  } catch (error) {
    logger.error('Get redemption request by ID error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch redemption request'
    });
  }
});

// Cancel redemption request
router.post('/requests/:requestId/cancel', authenticateToken, async (req, res) => {
  try {
    const { requestId } = req.params;
    const userId = req.user.id;

    await redemptionService.cancelRedemptionRequest(requestId, userId);

    res.json({
      success: true,
      message: 'Redemption request cancelled successfully'
    });
  } catch (error) {
    logger.error('Cancel redemption request error:', error);
    res.status(500).json({
      success: false,
      message: error.message || 'Failed to cancel redemption request'
    });
  }
});

// Admin: Update redemption status
router.put('/requests/:requestId/status', [
  authenticateToken,
  body('status').isIn(['pending', 'processing', 'shipped', 'delivered', 'cancelled', 'returned']).withMessage('Invalid status'),
  body('notes').optional().isString().withMessage('Notes must be a string')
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

    // Check if user is admin
    const user = await db('users').where('id', req.user.id).first();
    if (!user || user.role !== 'admin') {
      return res.status(403).json({
        success: false,
        message: 'Admin access required'
      });
    }

    const { requestId } = req.params;
    const { status, notes } = req.body;

    await redemptionService.updateRedemptionStatus(requestId, status, req.user.id, notes);

    res.json({
      success: true,
      message: 'Redemption status updated successfully'
    });
  } catch (error) {
    logger.error('Update redemption status error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to update redemption status'
    });
  }
});

// Admin: Get redemption statistics
router.get('/admin/statistics', authenticateToken, async (req, res) => {
  try {
    // Check if user is admin
    const user = await db('users').where('id', req.user.id).first();
    if (!user || user.role !== 'admin') {
      return res.status(403).json({
        success: false,
        message: 'Admin access required'
      });
    }

    const stats = await redemptionService.getRedemptionStatistics();

    res.json({
      success: true,
      data: stats
    });
  } catch (error) {
    logger.error('Get redemption statistics error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch redemption statistics'
    });
  }
});

module.exports = router;
