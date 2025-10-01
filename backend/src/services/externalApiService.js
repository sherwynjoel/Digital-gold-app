const axios = require('axios');
const { logger } = require('../utils/logger');

class ExternalApiService {
  constructor() {
    this.timeout = 10000; // 10 seconds timeout
    this.retryAttempts = 3;
    this.retryDelay = 1000; // 1 second
  }

  // Gold Price API Integration
  async getGoldPrices() {
    try {
      const apis = [
        this.getGoldPriceFromAPI1,
        this.getGoldPriceFromAPI2,
        this.getGoldPriceFromAPI3
      ];

      for (const api of apis) {
        try {
          const prices = await api();
          if (prices) {
            logger.info('Gold prices fetched successfully');
            return prices;
          }
        } catch (error) {
          logger.warn(`Gold price API failed: ${error.message}`);
          continue;
        }
      }

      throw new Error('All gold price APIs failed');
    } catch (error) {
      logger.error('Get gold prices error:', error);
      throw new Error('Failed to fetch gold prices');
    }
  }

  // API 1: Primary Gold Price API
  async getGoldPriceFromAPI1() {
    const response = await this.makeRequest({
      method: 'GET',
      url: process.env.GOLD_PRICE_API_URL,
      headers: {
        'Authorization': `Bearer ${process.env.GOLD_PRICE_API_KEY}`,
        'Content-Type': 'application/json'
      }
    });

    return {
      buy_price_per_gram: response.data.buy_price,
      sell_price_per_gram: response.data.sell_price,
      timestamp: new Date(),
      source: 'API1'
    };
  }

  // API 2: Backup Gold Price API
  async getGoldPriceFromAPI2() {
    const response = await this.makeRequest({
      method: 'GET',
      url: 'https://api.goldapi.io/api/XAU/INR',
      headers: {
        'x-access-token': process.env.GOLD_API2_KEY,
        'Content-Type': 'application/json'
      }
    });

    const price = response.data.price;
    const spread = price * 0.02; // 2% spread

    return {
      buy_price_per_gram: price + spread,
      sell_price_per_gram: price - spread,
      timestamp: new Date(),
      source: 'API2'
    };
  }

  // API 3: Fallback Gold Price API
  async getGoldPriceFromAPI3() {
    const response = await this.makeRequest({
      method: 'GET',
      url: 'https://api.metals.live/v1/spot/gold',
      headers: {
        'Content-Type': 'application/json'
      }
    });

    const price = response.data.price * 82; // Convert USD to INR
    const spread = price * 0.015; // 1.5% spread

    return {
      buy_price_per_gram: price + spread,
      sell_price_per_gram: price - spread,
      timestamp: new Date(),
      source: 'API3'
    };
  }

  // SMS Service Integration (Twilio)
  async sendSMS(to, message) {
    try {
      const response = await this.makeRequest({
        method: 'POST',
        url: `https://api.twilio.com/2010-04-01/Accounts/${process.env.TWILIO_ACCOUNT_SID}/Messages.json`,
        headers: {
          'Authorization': `Basic ${Buffer.from(`${process.env.TWILIO_ACCOUNT_SID}:${process.env.TWILIO_AUTH_TOKEN}`).toString('base64')}`,
          'Content-Type': 'application/x-www-form-urlencoded'
        },
        data: new URLSearchParams({
          To: to,
          From: process.env.TWILIO_PHONE_NUMBER,
          Body: message
        })
      });

      logger.info(`SMS sent to ${to}: ${response.data.sid}`);
      return response.data;
    } catch (error) {
      logger.error('Send SMS error:', error);
      throw new Error('Failed to send SMS');
    }
  }

  // WhatsApp Integration
  async sendWhatsApp(to, message) {
    try {
      const response = await this.makeRequest({
        method: 'POST',
        url: 'https://graph.facebook.com/v17.0/1234567890/messages',
        headers: {
          'Authorization': `Bearer ${process.env.WHATSAPP_ACCESS_TOKEN}`,
          'Content-Type': 'application/json'
        },
        data: {
          messaging_product: 'whatsapp',
          to: to,
          type: 'text',
          text: { body: message }
        }
      });

      logger.info(`WhatsApp message sent to ${to}: ${response.data.messages[0].id}`);
      return response.data;
    } catch (error) {
      logger.error('Send WhatsApp error:', error);
      throw new Error('Failed to send WhatsApp message');
    }
  }

  // Email Service Integration (SendGrid)
  async sendEmail(to, subject, htmlContent, textContent) {
    try {
      const response = await this.makeRequest({
        method: 'POST',
        url: 'https://api.sendgrid.com/v3/mail/send',
        headers: {
          'Authorization': `Bearer ${process.env.SENDGRID_API_KEY}`,
          'Content-Type': 'application/json'
        },
        data: {
          personalizations: [{
            to: [{ email: to }],
            subject: subject
          }],
          from: { email: process.env.FROM_EMAIL },
          content: [
            { type: 'text/plain', value: textContent },
            { type: 'text/html', value: htmlContent }
          ]
        }
      });

      logger.info(`Email sent to ${to}: ${response.headers['x-message-id']}`);
      return response.data;
    } catch (error) {
      logger.error('Send email error:', error);
      throw new Error('Failed to send email');
    }
  }

  // Push Notification Service (Firebase)
  async sendPushNotification(deviceToken, title, body, data = {}) {
    try {
      const response = await this.makeRequest({
        method: 'POST',
        url: 'https://fcm.googleapis.com/fcm/send',
        headers: {
          'Authorization': `key=${process.env.FIREBASE_SERVER_KEY}`,
          'Content-Type': 'application/json'
        },
        data: {
          to: deviceToken,
          notification: {
            title: title,
            body: body
          },
          data: data
        }
      });

      logger.info(`Push notification sent: ${response.data.message_id}`);
      return response.data;
    } catch (error) {
      logger.error('Send push notification error:', error);
      throw new Error('Failed to send push notification');
    }
  }

  // KYC Verification Service (Signzy)
  async verifyKYC(kycData) {
    try {
      const response = await this.makeRequest({
        method: 'POST',
        url: 'https://api.signzy.com/api/v2/kyc/verify',
        headers: {
          'Authorization': `Bearer ${process.env.SIGNZY_API_KEY}`,
          'Content-Type': 'application/json'
        },
        data: {
          aadhaarNumber: kycData.aadhaarNumber,
          panNumber: kycData.panNumber,
          documents: {
            aadhaar: kycData.aadhaarDocument,
            pan: kycData.panDocument,
            selfie: kycData.selfieDocument
          }
        }
      });

      logger.info(`KYC verification initiated: ${response.data.verificationId}`);
      return response.data;
    } catch (error) {
      logger.error('KYC verification error:', error);
      throw new Error('Failed to verify KYC');
    }
  }

  // Payment Gateway Integration (Razorpay)
  async createRazorpayOrder(amount, currency = 'INR', receipt) {
    try {
      const response = await this.makeRequest({
        method: 'POST',
        url: 'https://api.razorpay.com/v1/orders',
        headers: {
          'Authorization': `Basic ${Buffer.from(`${process.env.RAZORPAY_KEY_ID}:${process.env.RAZORPAY_KEY_SECRET}`).toString('base64')}`,
          'Content-Type': 'application/json'
        },
        data: {
          amount: amount * 100, // Convert to paise
          currency: currency,
          receipt: receipt,
          payment_capture: 1
        }
      });

      logger.info(`Razorpay order created: ${response.data.id}`);
      return response.data;
    } catch (error) {
      logger.error('Create Razorpay order error:', error);
      throw new Error('Failed to create payment order');
    }
  }

  // Vault Integration
  async storeGoldInVault(vaultData) {
    try {
      const response = await this.makeRequest({
        method: 'POST',
        url: process.env.VAULT_API_URL + '/store',
        headers: {
          'Authorization': `Bearer ${process.env.VAULT_API_KEY}`,
          'Content-Type': 'application/json'
        },
        data: {
          userId: vaultData.userId,
          grams: vaultData.grams,
          purity: vaultData.purity,
          vaultLocation: vaultData.vaultLocation,
          certificateNumber: vaultData.certificateNumber
        }
      });

      logger.info(`Gold stored in vault: ${response.data.storageId}`);
      return response.data;
    } catch (error) {
      logger.error('Store gold in vault error:', error);
      throw new Error('Failed to store gold in vault');
    }
  }

  // Generic API request method with retry logic
  async makeRequest(config) {
    let lastError;
    
    for (let attempt = 1; attempt <= this.retryAttempts; attempt++) {
      try {
        const response = await axios({
          ...config,
          timeout: this.timeout,
          validateStatus: (status) => status < 500 // Don't retry on 4xx errors
        });

        return response;
      } catch (error) {
        lastError = error;
        
        if (attempt < this.retryAttempts) {
          logger.warn(`API request attempt ${attempt} failed, retrying...`);
          await this.delay(this.retryDelay * attempt);
        }
      }
    }

    throw lastError;
  }

  // Delay utility
  delay(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
  }

  // Health check for external APIs
  async healthCheck() {
    const apis = [
      { name: 'Gold Price API', check: () => this.getGoldPrices() },
      { name: 'SMS Service', check: () => this.sendSMS('+919999999999', 'Health check') },
      { name: 'Email Service', check: () => this.sendEmail('test@example.com', 'Health check', 'Test', 'Test') },
      { name: 'KYC Service', check: () => this.verifyKYC({ aadhaarNumber: '123456789012', panNumber: 'ABCDE1234F' }) }
    ];

    const results = [];
    
    for (const api of apis) {
      try {
        await api.check();
        results.push({ name: api.name, status: 'healthy' });
      } catch (error) {
        results.push({ name: api.name, status: 'unhealthy', error: error.message });
      }
    }

    return results;
  }

  // Rate limiting helper
  async checkRateLimit(apiName, userId) {
    // This would integrate with Redis for rate limiting
    // Implementation depends on your rate limiting strategy
    return true;
  }

  // API usage tracking
  async trackApiUsage(apiName, userId, success) {
    try {
      // This would log API usage for monitoring and billing
      logger.info(`API usage tracked: ${apiName} for user ${userId}, success: ${success}`);
    } catch (error) {
      logger.error('Track API usage error:', error);
    }
  }
}

module.exports = new ExternalApiService();
