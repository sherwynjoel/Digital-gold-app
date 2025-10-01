const Razorpay = require('razorpay');
const crypto = require('crypto');
const { logger } = require('../utils/logger');

const razorpay = new Razorpay({
  key_id: process.env.RAZORPAY_KEY_ID,
  key_secret: process.env.RAZORPAY_KEY_SECRET
});

class RazorpayService {
  async createOrder(orderData) {
    try {
      const options = {
        amount: orderData.amount,
        currency: orderData.currency || 'INR',
        receipt: orderData.receipt,
        notes: orderData.notes || {}
      };

      const order = await razorpay.orders.create(options);
      
      logger.info(`Razorpay order created: ${order.id}`);
      return order;
    } catch (error) {
      logger.error('Razorpay order creation error:', error);
      throw new Error('Failed to create payment order');
    }
  }

  async verifyPayment(razorpayPaymentId, razorpaySignature, orderId) {
    try {
      const body = orderId + '|' + razorpayPaymentId;
      const expectedSignature = crypto
        .createHmac('sha256', process.env.RAZORPAY_KEY_SECRET)
        .update(body.toString())
        .digest('hex');

      const isAuthentic = expectedSignature === razorpaySignature;
      
      if (isAuthentic) {
        logger.info(`Payment verified: ${razorpayPaymentId}`);
        return true;
      } else {
        logger.error(`Payment verification failed: ${razorpayPaymentId}`);
        return false;
      }
    } catch (error) {
      logger.error('Payment verification error:', error);
      return false;
    }
  }

  async capturePayment(paymentId, amount) {
    try {
      const payment = await razorpay.payments.capture(paymentId, amount);
      
      logger.info(`Payment captured: ${paymentId}`);
      return payment;
    } catch (error) {
      logger.error('Payment capture error:', error);
      throw new Error('Failed to capture payment');
    }
  }

  async refundPayment(paymentId, amount, notes = {}) {
    try {
      const refund = await razorpay.payments.refund(paymentId, {
        amount: amount,
        notes: notes
      });
      
      logger.info(`Payment refunded: ${paymentId}`);
      return refund;
    } catch (error) {
      logger.error('Payment refund error:', error);
      throw new Error('Failed to refund payment');
    }
  }

  async getPaymentDetails(paymentId) {
    try {
      const payment = await razorpay.payments.fetch(paymentId);
      return payment;
    } catch (error) {
      logger.error('Get payment details error:', error);
      throw new Error('Failed to fetch payment details');
    }
  }

  async getOrderDetails(orderId) {
    try {
      const order = await razorpay.orders.fetch(orderId);
      return order;
    } catch (error) {
      logger.error('Get order details error:', error);
      throw new Error('Failed to fetch order details');
    }
  }

  async createRefund(refundData) {
    try {
      const refund = await razorpay.refunds.create({
        payment_id: refundData.paymentId,
        amount: refundData.amount,
        notes: refundData.notes || {}
      });
      
      logger.info(`Refund created: ${refund.id}`);
      return refund;
    } catch (error) {
      logger.error('Create refund error:', error);
      throw new Error('Failed to create refund');
    }
  }

  async getRefundDetails(refundId) {
    try {
      const refund = await razorpay.refunds.fetch(refundId);
      return refund;
    } catch (error) {
      logger.error('Get refund details error:', error);
      throw new Error('Failed to fetch refund details');
    }
  }

  async createUPIAutopay(autopayData) {
    try {
      // This would typically involve creating a UPI Autopay mandate
      // Implementation depends on Razorpay's UPI Autopay API
      const mandate = await razorpay.mandates.create({
        customer_id: autopayData.customerId,
        amount: autopayData.amount,
        currency: 'INR',
        method: 'upi',
        notes: autopayData.notes || {}
      });
      
      logger.info(`UPI Autopay created: ${mandate.id}`);
      return mandate;
    } catch (error) {
      logger.error('Create UPI Autopay error:', error);
      throw new Error('Failed to create UPI Autopay');
    }
  }

  async cancelUPIAutopay(mandateId) {
    try {
      const mandate = await razorpay.mandates.cancel(mandateId);
      
      logger.info(`UPI Autopay cancelled: ${mandateId}`);
      return mandate;
    } catch (error) {
      logger.error('Cancel UPI Autopay error:', error);
      throw new Error('Failed to cancel UPI Autopay');
    }
  }
}

module.exports = new RazorpayService();
