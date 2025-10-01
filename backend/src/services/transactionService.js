const { db } = require('../config/database');
const { logger } = require('../utils/logger');
const goldPriceService = require('./goldPriceService');
const razorpayService = require('./razorpayService');
const { generateTransactionId, calculateFees, calculateTax } = require('../utils/helpers');

class TransactionService {
  async createBuyTransaction(userId, amount, paymentMethod = 'UPI') {
    try {
      const transactionId = generateTransactionId();
      
      // Get current gold price
      const priceData = await goldPriceService.getCurrentPrice();
      const pricePerGram = priceData.buyPrice;
      
      // Calculate gold amount
      const grams = amount / pricePerGram;
      const fees = calculateFees(amount);
      const tax = calculateTax(amount);
      const totalAmount = amount + fees + tax;
      
      // Create transaction record
      const [transaction] = await db('transactions').insert({
        id: transactionId,
        user_id: userId,
        type: 'buy',
        status: 'pending',
        amount: amount,
        grams: grams,
        price_per_gram: pricePerGram,
        total_price: totalAmount,
        fees: fees,
        tax: tax,
        payment_method: paymentMethod,
        metadata: {
          spotPrice: priceData.spotPrice,
          buyPrice: priceData.buyPrice,
          sellPrice: priceData.sellPrice,
          timestamp: priceData.timestamp
        }
      }).returning('*');

      // Create Razorpay order
      const razorpayOrder = await razorpayService.createOrder({
        amount: Math.round(totalAmount * 100), // Convert to paise
        currency: 'INR',
        receipt: transactionId,
        notes: {
          transaction_id: transactionId,
          user_id: userId,
          type: 'buy_gold'
        }
      });

      // Update transaction with Razorpay order ID
      await db('transactions')
        .where('id', transactionId)
        .update({
          razorpay_order_id: razorpayOrder.id,
          payment_id: razorpayOrder.id
        });

      return {
        transaction,
        razorpayOrder
      };
    } catch (error) {
      logger.error('Create buy transaction error:', error);
      throw new Error('Failed to create buy transaction');
    }
  }

  async createSellTransaction(userId, grams, paymentMethod = 'UPI') {
    try {
      const transactionId = generateTransactionId();
      
      // Get current gold price
      const priceData = await goldPriceService.getCurrentPrice();
      const pricePerGram = priceData.sellPrice;
      
      // Calculate amounts
      const amount = grams * pricePerGram;
      const fees = calculateFees(amount);
      const tax = calculateTax(amount);
      const netAmount = amount - fees - tax;
      
      // Create transaction record
      const [transaction] = await db('transactions').insert({
        id: transactionId,
        user_id: userId,
        type: 'sell',
        status: 'pending',
        amount: netAmount,
        grams: grams,
        price_per_gram: pricePerGram,
        total_price: amount,
        fees: fees,
        tax: tax,
        payment_method: paymentMethod,
        metadata: {
          spotPrice: priceData.spotPrice,
          buyPrice: priceData.buyPrice,
          sellPrice: priceData.sellPrice,
          timestamp: priceData.timestamp
        }
      }).returning('*');

      return transaction;
    } catch (error) {
      logger.error('Create sell transaction error:', error);
      throw new Error('Failed to create sell transaction');
    }
  }

  async processBuyTransaction(transactionId, razorpayPaymentId, razorpaySignature) {
    try {
      // Verify Razorpay payment
      const isVerified = await razorpayService.verifyPayment(razorpayPaymentId, razorpaySignature);
      
      if (!isVerified) {
        await this.updateTransactionStatus(transactionId, 'failed', 'Payment verification failed');
        throw new Error('Payment verification failed');
      }

      // Get transaction details
      const transaction = await db('transactions')
        .where('id', transactionId)
        .first();

      if (!transaction) {
        throw new Error('Transaction not found');
      }

      // Update transaction status
      await this.updateTransactionStatus(transactionId, 'completed', null, {
        razorpay_payment_id: razorpayPaymentId,
        razorpay_signature: razorpaySignature,
        processed_at: new Date()
      });

      // Update user's gold holdings
      await this.updateGoldHoldings(transaction.user_id, transaction.grams, 'add');

      // Send confirmation SMS
      const { sendTransactionAlert } = require('./smsService');
      const user = await db('users').where('id', transaction.user_id).first();
      if (user && user.mobile) {
        const message = `Your gold purchase of ${transaction.grams}g for ₹${transaction.amount} has been completed successfully. Transaction ID: ${transactionId}`;
        await sendTransactionAlert(user.mobile, message);
      }

      return { success: true, transaction };
    } catch (error) {
      logger.error('Process buy transaction error:', error);
      throw error;
    }
  }

  async processSellTransaction(transactionId) {
    try {
      // Get transaction details
      const transaction = await db('transactions')
        .where('id', transactionId)
        .first();

      if (!transaction) {
        throw new Error('Transaction not found');
      }

      // Check if user has sufficient gold holdings
      const holdings = await db('gold_holdings')
        .where('user_id', transaction.user_id)
        .first();

      if (!holdings || holdings.available_grams < transaction.grams) {
        await this.updateTransactionStatus(transactionId, 'failed', 'Insufficient gold holdings');
        throw new Error('Insufficient gold holdings');
      }

      // Update transaction status
      await this.updateTransactionStatus(transactionId, 'completed', null, {
        processed_at: new Date()
      });

      // Update user's gold holdings
      await this.updateGoldHoldings(transaction.user_id, transaction.grams, 'subtract');

      // TODO: Process payment to user's bank account
      // This would typically involve bank transfer or UPI payout

      // Send confirmation SMS
      const { sendTransactionAlert } = require('./smsService');
      const user = await db('users').where('id', transaction.user_id).first();
      if (user && user.mobile) {
        const message = `Your gold sale of ${transaction.grams}g for ₹${transaction.amount} has been completed successfully. Transaction ID: ${transactionId}`;
        await sendTransactionAlert(user.mobile, message);
      }

      return { success: true, transaction };
    } catch (error) {
      logger.error('Process sell transaction error:', error);
      throw error;
    }
  }

  async updateTransactionStatus(transactionId, status, failureReason = null, additionalData = {}) {
    try {
      const updateData = {
        status,
        updated_at: new Date(),
        ...additionalData
      };

      if (failureReason) {
        updateData.notes = failureReason;
      }

      await db('transactions')
        .where('id', transactionId)
        .update(updateData);

      logger.info(`Transaction ${transactionId} status updated to ${status}`);
    } catch (error) {
      logger.error('Update transaction status error:', error);
      throw error;
    }
  }

  async updateGoldHoldings(userId, grams, operation) {
    try {
      const holdings = await db('gold_holdings')
        .where('user_id', userId)
        .first();

      if (!holdings) {
        // Create new holdings record
        await db('gold_holdings').insert({
          user_id: userId,
          total_grams: operation === 'add' ? grams : 0,
          available_grams: operation === 'add' ? grams : 0,
          locked_grams: 0,
          last_updated_at: new Date()
        });
      } else {
        // Update existing holdings
        const newTotalGrams = operation === 'add' 
          ? holdings.total_grams + grams 
          : holdings.total_grams - grams;
        
        const newAvailableGrams = operation === 'add' 
          ? holdings.available_grams + grams 
          : holdings.available_grams - grams;

        await db('gold_holdings')
          .where('user_id', userId)
          .update({
            total_grams: newTotalGrams,
            available_grams: newAvailableGrams,
            last_updated_at: new Date()
          });
      }
    } catch (error) {
      logger.error('Update gold holdings error:', error);
      throw error;
    }
  }

  async getUserTransactions(userId, limit = 20, offset = 0) {
    try {
      const transactions = await db('transactions')
        .where('user_id', userId)
        .orderBy('created_at', 'desc')
        .limit(limit)
        .offset(offset);

      const total = await db('transactions')
        .where('user_id', userId)
        .count('* as count')
        .first();

      return {
        transactions,
        total: parseInt(total.count),
        limit,
        offset
      };
    } catch (error) {
      logger.error('Get user transactions error:', error);
      throw new Error('Failed to fetch transactions');
    }
  }

  async getTransactionById(transactionId, userId) {
    try {
      const transaction = await db('transactions')
        .where('id', transactionId)
        .where('user_id', userId)
        .first();

      return transaction;
    } catch (error) {
      logger.error('Get transaction by ID error:', error);
      throw new Error('Failed to fetch transaction');
    }
  }
}

module.exports = new TransactionService();
