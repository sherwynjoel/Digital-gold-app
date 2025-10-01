const { db } = require('../config/database');
const { logger } = require('../utils/logger');
const goldPriceService = require('./goldPriceService');
const transactionService = require('./transactionService');
const razorpayService = require('./razorpayService');
const { sendTransactionAlert } = require('./smsService');
const { generateRandomString } = require('../utils/helpers');

class SipService {
  async createSipPlan(userId, sipData) {
    try {
      const { amount, frequency, dayOfMonth, dayOfWeek, startDate, endDate, paymentMethod } = sipData;

      // Calculate next execution date
      const nextExecution = this.calculateNextExecution(frequency, dayOfMonth, dayOfWeek, startDate);

      // Create SIP plan
      const [sipPlan] = await db('sip_plans').insert({
        user_id: userId,
        amount: amount,
        frequency: frequency,
        day_of_month: dayOfMonth,
        day_of_week: dayOfWeek,
        start_date: startDate,
        end_date: endDate,
        payment_method: paymentMethod,
        next_execution_at: nextExecution,
        is_active: true
      }).returning('*');

      // Create UPI Autopay mandate if payment method is UPI
      if (paymentMethod === 'UPI') {
        const mandate = await this.createUPIMandate(userId, amount, sipPlan.id);
        
        await db('sip_plans')
          .where('id', sipPlan.id)
          .update({
            upi_autopay_id: mandate.id
          });
      }

      logger.info(`SIP plan created: ${sipPlan.id} for user: ${userId}`);
      return sipPlan;
    } catch (error) {
      logger.error('Create SIP plan error:', error);
      throw new Error('Failed to create SIP plan');
    }
  }

  async createUPIMandate(userId, amount, sipId) {
    try {
      const mandateData = {
        customerId: userId,
        amount: Math.round(amount * 100), // Convert to paise
        currency: 'INR',
        method: 'upi',
        notes: {
          sip_id: sipId,
          purpose: 'gold_sip'
        }
      };

      const mandate = await razorpayService.createUPIAutopay(mandateData);
      return mandate;
    } catch (error) {
      logger.error('Create UPI mandate error:', error);
      throw new Error('Failed to create UPI mandate');
    }
  }

  calculateNextExecution(frequency, dayOfMonth, dayOfWeek, startDate) {
    const start = new Date(startDate);
    const now = new Date();
    
    if (start > now) {
      return start;
    }

    let nextExecution = new Date(now);

    switch (frequency) {
      case 'daily':
        nextExecution.setDate(nextExecution.getDate() + 1);
        break;
      case 'weekly':
        const daysUntilNextWeek = (dayOfWeek - nextExecution.getDay() + 7) % 7;
        nextExecution.setDate(nextExecution.getDate() + (daysUntilNextWeek || 7));
        break;
      case 'monthly':
        nextExecution.setMonth(nextExecution.getMonth() + 1);
        nextExecution.setDate(dayOfMonth);
        break;
    }

    return nextExecution;
  }

  async executeSipPlans() {
    try {
      const now = new Date();
      
      // Get all active SIP plans that are due for execution
      const dueSipPlans = await db('sip_plans')
        .where('is_active', true)
        .where('next_execution_at', '<=', now)
        .whereNotNull('next_execution_at');

      logger.info(`Found ${dueSipPlans.length} SIP plans due for execution`);

      for (const sipPlan of dueSipPlans) {
        try {
          await this.executeSipPlan(sipPlan);
        } catch (error) {
          logger.error(`Failed to execute SIP plan ${sipPlan.id}:`, error);
          // Continue with other SIP plans
        }
      }
    } catch (error) {
      logger.error('Execute SIP plans error:', error);
    }
  }

  async executeSipPlan(sipPlan) {
    try {
      const { id, user_id, amount, payment_method, upi_autopay_id } = sipPlan;

      // Check if user has sufficient balance or process payment
      let paymentSuccess = false;
      let paymentId = null;

      if (payment_method === 'UPI' && upi_autopay_id) {
        // Process UPI Autopay
        const paymentResult = await this.processUPIPayment(upi_autopay_id, amount);
        paymentSuccess = paymentResult.success;
        paymentId = paymentResult.paymentId;
      } else {
        // For other payment methods, create a pending transaction
        paymentSuccess = true; // Will be handled by user
      }

      if (paymentSuccess) {
        // Create buy transaction
        const transaction = await transactionService.createBuyTransaction(
          user_id,
          amount,
          payment_method
        );

        // Process the transaction
        if (paymentId) {
          await transactionService.processBuyTransaction(
            transaction.transaction.id,
            paymentId,
            'sip_execution'
          );
        }

        // Update SIP plan
        await this.updateSipPlanAfterExecution(sipPlan);

        // Send notification
        const user = await db('users').where('id', user_id).first();
        if (user && user.mobile) {
          const message = `Your SIP investment of ₹${amount} has been executed successfully. Gold purchased: ${transaction.transaction.grams}g`;
          await sendTransactionAlert(user.mobile, message);
        }

        logger.info(`SIP plan ${id} executed successfully`);
      } else {
        logger.error(`Payment failed for SIP plan ${id}`);
      }
    } catch (error) {
      logger.error(`Execute SIP plan error for plan ${sipPlan.id}:`, error);
      throw error;
    }
  }

  async processUPIPayment(mandateId, amount) {
    try {
      // In a real implementation, this would process the UPI Autopay
      // For now, we'll simulate a successful payment
      const paymentId = generateRandomString(20);
      
      return {
        success: true,
        paymentId: paymentId
      };
    } catch (error) {
      logger.error('Process UPI payment error:', error);
      return {
        success: false,
        error: error.message
      };
    }
  }

  async updateSipPlanAfterExecution(sipPlan) {
    try {
      const nextExecution = this.calculateNextExecution(
        sipPlan.frequency,
        sipPlan.day_of_month,
        sipPlan.day_of_week,
        sipPlan.start_date
      );

      const updateData = {
        completed_installments: sipPlan.completed_installments + 1,
        last_executed_at: new Date(),
        next_execution_at: nextExecution,
        updated_at: new Date()
      };

      // Check if SIP plan should be completed
      if (sipPlan.total_installments && 
          updateData.completed_installments >= sipPlan.total_installments) {
        updateData.is_active = false;
        updateData.next_execution_at = null;
      }

      // Check if end date reached
      if (sipPlan.end_date && new Date() >= new Date(sipPlan.end_date)) {
        updateData.is_active = false;
        updateData.next_execution_at = null;
      }

      await db('sip_plans')
        .where('id', sipPlan.id)
        .update(updateData);
    } catch (error) {
      logger.error('Update SIP plan after execution error:', error);
      throw error;
    }
  }

  async getUserSipPlans(userId) {
    try {
      const sipPlans = await db('sip_plans')
        .where('user_id', userId)
        .orderBy('created_at', 'desc');

      return sipPlans;
    } catch (error) {
      logger.error('Get user SIP plans error:', error);
      throw new Error('Failed to fetch SIP plans');
    }
  }

  async getSipPlanById(sipId, userId) {
    try {
      const sipPlan = await db('sip_plans')
        .where('id', sipId)
        .where('user_id', userId)
        .first();

      return sipPlan;
    } catch (error) {
      logger.error('Get SIP plan by ID error:', error);
      throw new Error('Failed to fetch SIP plan');
    }
  }

  async updateSipPlan(sipId, userId, updateData) {
    try {
      const allowedUpdates = ['amount', 'frequency', 'day_of_month', 'day_of_week', 'end_date'];
      const filteredUpdates = {};

      for (const key of allowedUpdates) {
        if (updateData[key] !== undefined) {
          filteredUpdates[key] = updateData[key];
        }
      }

      if (Object.keys(filteredUpdates).length === 0) {
        throw new Error('No valid updates provided');
      }

      filteredUpdates.updated_at = new Date();

      // Recalculate next execution if frequency or timing changed
      if (filteredUpdates.frequency || filteredUpdates.day_of_month || filteredUpdates.day_of_week) {
        const sipPlan = await db('sip_plans').where('id', sipId).first();
        if (sipPlan) {
          filteredUpdates.next_execution_at = this.calculateNextExecution(
            filteredUpdates.frequency || sipPlan.frequency,
            filteredUpdates.day_of_month || sipPlan.day_of_month,
            filteredUpdates.day_of_week || sipPlan.day_of_week,
            sipPlan.start_date
          );
        }
      }

      await db('sip_plans')
        .where('id', sipId)
        .where('user_id', userId)
        .update(filteredUpdates);

      return true;
    } catch (error) {
      logger.error('Update SIP plan error:', error);
      throw new Error('Failed to update SIP plan');
    }
  }

  async pauseSipPlan(sipId, userId) {
    try {
      await db('sip_plans')
        .where('id', sipId)
        .where('user_id', userId)
        .update({
          is_active: false,
          updated_at: new Date()
        });

      return true;
    } catch (error) {
      logger.error('Pause SIP plan error:', error);
      throw new Error('Failed to pause SIP plan');
    }
  }

  async resumeSipPlan(sipId, userId) {
    try {
      const sipPlan = await db('sip_plans')
        .where('id', sipId)
        .where('user_id', userId)
        .first();

      if (!sipPlan) {
        throw new Error('SIP plan not found');
      }

      const nextExecution = this.calculateNextExecution(
        sipPlan.frequency,
        sipPlan.day_of_month,
        sipPlan.day_of_week,
        sipPlan.start_date
      );

      await db('sip_plans')
        .where('id', sipId)
        .where('user_id', userId)
        .update({
          is_active: true,
          next_execution_at: nextExecution,
          updated_at: new Date()
        });

      return true;
    } catch (error) {
      logger.error('Resume SIP plan error:', error);
      throw new Error('Failed to resume SIP plan');
    }
  }

  async cancelSipPlan(sipId, userId) {
    try {
      await db('sip_plans')
        .where('id', sipId)
        .where('user_id', userId)
        .update({
          is_active: false,
          next_execution_at: null,
          updated_at: new Date()
        });

      // Cancel UPI mandate if exists
      const sipPlan = await db('sip_plans').where('id', sipId).first();
      if (sipPlan && sipPlan.upi_autopay_id) {
        try {
          await razorpayService.cancelUPIAutopay(sipPlan.upi_autopay_id);
        } catch (error) {
          logger.error('Cancel UPI mandate error:', error);
        }
      }

      return true;
    } catch (error) {
      logger.error('Cancel SIP plan error:', error);
      throw new Error('Failed to cancel SIP plan');
    }
  }

  async getSipStatistics(userId) {
    try {
      const stats = await db('sip_plans')
        .where('user_id', userId)
        .select(
          db.raw('COUNT(*) as total_plans'),
          db.raw('COUNT(CASE WHEN is_active = true THEN 1 END) as active_plans'),
          db.raw('SUM(CASE WHEN is_active = true THEN amount ELSE 0 END) as monthly_investment'),
          db.raw('SUM(completed_installments * amount) as total_invested')
        )
        .first();

      return stats;
    } catch (error) {
      logger.error('Get SIP statistics error:', error);
      throw new Error('Failed to fetch SIP statistics');
    }
  }
}

module.exports = new SipService();
