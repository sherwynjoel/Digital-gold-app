const express = require('express');
const { authenticateToken, authorizeRoles } = require('../middleware/auth');
const externalApiService = require('../services/externalApiService');
const { logger } = require('../utils/logger');

const router = express.Router();

// Health check for all external APIs
router.get('/health', async (req, res) => {
  try {
    const healthStatus = await externalApiService.healthCheck();
    
    const allHealthy = healthStatus.every(api => api.status === 'healthy');
    
    res.status(allHealthy ? 200 : 503).json({
      success: allHealthy,
      message: allHealthy ? 'All APIs healthy' : 'Some APIs unhealthy',
      apis: healthStatus,
      timestamp: new Date()
    });
  } catch (error) {
    logger.error('Health check error:', error);
    res.status(500).json({
      success: false,
      message: 'Health check failed',
      error: error.message
    });
  }
});

// Send SMS
router.post('/sms/send', authenticateToken, async (req, res) => {
  try {
    const { to, message } = req.body;
    
    if (!to || !message) {
      return res.status(400).json({
        success: false,
        message: 'Phone number and message are required'
      });
    }

    const result = await externalApiService.sendSMS(to, message);
    
    res.json({
      success: true,
      message: 'SMS sent successfully',
      data: result
    });
  } catch (error) {
    logger.error('Send SMS error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to send SMS',
      error: error.message
    });
  }
});

// Send WhatsApp message
router.post('/whatsapp/send', authenticateToken, async (req, res) => {
  try {
    const { to, message } = req.body;
    
    if (!to || !message) {
      return res.status(400).json({
        success: false,
        message: 'Phone number and message are required'
      });
    }

    const result = await externalApiService.sendWhatsApp(to, message);
    
    res.json({
      success: true,
      message: 'WhatsApp message sent successfully',
      data: result
    });
  } catch (error) {
    logger.error('Send WhatsApp error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to send WhatsApp message',
      error: error.message
    });
  }
});

// Send email
router.post('/email/send', authenticateToken, async (req, res) => {
  try {
    const { to, subject, htmlContent, textContent } = req.body;
    
    if (!to || !subject || !htmlContent || !textContent) {
      return res.status(400).json({
        success: false,
        message: 'All email fields are required'
      });
    }

    const result = await externalApiService.sendEmail(to, subject, htmlContent, textContent);
    
    res.json({
      success: true,
      message: 'Email sent successfully',
      data: result
    });
  } catch (error) {
    logger.error('Send email error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to send email',
      error: error.message
    });
  }
});

// Send push notification
router.post('/push/send', authenticateToken, async (req, res) => {
  try {
    const { deviceToken, title, body, data } = req.body;
    
    if (!deviceToken || !title || !body) {
      return res.status(400).json({
        success: false,
        message: 'Device token, title, and body are required'
      });
    }

    const result = await externalApiService.sendPushNotification(deviceToken, title, body, data);
    
    res.json({
      success: true,
      message: 'Push notification sent successfully',
      data: result
    });
  } catch (error) {
    logger.error('Send push notification error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to send push notification',
      error: error.message
    });
  }
});

// Verify KYC
router.post('/kyc/verify', authenticateToken, async (req, res) => {
  try {
    const { aadhaarNumber, panNumber, documents } = req.body;
    
    if (!aadhaarNumber || !panNumber || !documents) {
      return res.status(400).json({
        success: false,
        message: 'Aadhaar number, PAN number, and documents are required'
      });
    }

    const result = await externalApiService.verifyKYC({
      aadhaarNumber,
      panNumber,
      aadhaarDocument: documents.aadhaar,
      panDocument: documents.pan,
      selfieDocument: documents.selfie
    });
    
    res.json({
      success: true,
      message: 'KYC verification initiated',
      data: result
    });
  } catch (error) {
    logger.error('KYC verification error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to verify KYC',
      error: error.message
    });
  }
});

// Create Razorpay order
router.post('/payment/create-order', authenticateToken, async (req, res) => {
  try {
    const { amount, currency, receipt } = req.body;
    
    if (!amount || !receipt) {
      return res.status(400).json({
        success: false,
        message: 'Amount and receipt are required'
      });
    }

    const result = await externalApiService.createRazorpayOrder(amount, currency, receipt);
    
    res.json({
      success: true,
      message: 'Payment order created successfully',
      data: result
    });
  } catch (error) {
    logger.error('Create payment order error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to create payment order',
      error: error.message
    });
  }
});

// Store gold in vault
router.post('/vault/store', authenticateToken, async (req, res) => {
  try {
    const { grams, purity, vaultLocation, certificateNumber } = req.body;
    
    if (!grams || !purity || !vaultLocation) {
      return res.status(400).json({
        success: false,
        message: 'Grams, purity, and vault location are required'
      });
    }

    const result = await externalApiService.storeGoldInVault({
      userId: req.user.id,
      grams,
      purity,
      vaultLocation,
      certificateNumber
    });
    
    res.json({
      success: true,
      message: 'Gold stored in vault successfully',
      data: result
    });
  } catch (error) {
    logger.error('Store gold in vault error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to store gold in vault',
      error: error.message
    });
  }
});

// Get API usage statistics (Admin only)
router.get('/usage/stats', authenticateToken, authorizeRoles('admin'), async (req, res) => {
  try {
    const { startDate, endDate, apiName } = req.query;
    
    // This would fetch API usage statistics from database
    const stats = {
      totalRequests: 1000,
      successfulRequests: 950,
      failedRequests: 50,
      averageResponseTime: 250,
      apis: [
        { name: 'Gold Price API', requests: 500, success: 95 },
        { name: 'SMS Service', requests: 200, success: 98 },
        { name: 'Email Service', requests: 150, success: 92 },
        { name: 'KYC Service', requests: 100, success: 88 },
        { name: 'Payment Gateway', requests: 50, success: 96 }
      ]
    };
    
    res.json({
      success: true,
      data: stats
    });
  } catch (error) {
    logger.error('Get API usage stats error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch API usage statistics',
      error: error.message
    });
  }
});

// Test API integration (Admin only)
router.post('/test/:apiName', authenticateToken, authorizeRoles('admin'), async (req, res) => {
  try {
    const { apiName } = req.params;
    const testData = req.body;
    
    let result;
    
    switch (apiName) {
      case 'sms':
        result = await externalApiService.sendSMS(testData.to, testData.message);
        break;
      case 'whatsapp':
        result = await externalApiService.sendWhatsApp(testData.to, testData.message);
        break;
      case 'email':
        result = await externalApiService.sendEmail(testData.to, testData.subject, testData.htmlContent, testData.textContent);
        break;
      case 'push':
        result = await externalApiService.sendPushNotification(testData.deviceToken, testData.title, testData.body, testData.data);
        break;
      case 'kyc':
        result = await externalApiService.verifyKYC(testData);
        break;
      case 'payment':
        result = await externalApiService.createRazorpayOrder(testData.amount, testData.currency, testData.receipt);
        break;
      case 'vault':
        result = await externalApiService.storeGoldInVault(testData);
        break;
      default:
        return res.status(400).json({
          success: false,
          message: 'Invalid API name'
        });
    }
    
    res.json({
      success: true,
      message: `${apiName} API test successful`,
      data: result
    });
  } catch (error) {
    logger.error(`Test ${req.params.apiName} API error:`, error);
    res.status(500).json({
      success: false,
      message: `Failed to test ${req.params.apiName} API`,
      error: error.message
    });
  }
});

module.exports = router;
