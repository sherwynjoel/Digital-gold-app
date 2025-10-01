const { db } = require('../config/database');
const { logger } = require('../utils/logger');
const transactionService = require('./transactionService');
const { sendTransactionAlert } = require('./smsService');
const { generateRandomString } = require('../utils/helpers');

class RedemptionService {
  async getRedemptionCatalog(category = null, limit = 20, offset = 0) {
    try {
      let query = db('redemption_catalog')
        .where('is_available', true)
        .orderBy('created_at', 'desc')
        .limit(limit)
        .offset(offset);

      if (category) {
        query = query.where('category', category);
      }

      const items = await query;

      const total = await db('redemption_catalog')
        .where('is_available', true)
        .count('* as count')
        .first();

      return {
        items,
        total: parseInt(total.count),
        limit,
        offset
      };
    } catch (error) {
      logger.error('Get redemption catalog error:', error);
      throw new Error('Failed to fetch redemption catalog');
    }
  }

  async getCatalogItemById(itemId) {
    try {
      const item = await db('redemption_catalog')
        .where('id', itemId)
        .where('is_available', true)
        .first();

      return item;
    } catch (error) {
      logger.error('Get catalog item by ID error:', error);
      throw new Error('Failed to fetch catalog item');
    }
  }

  async createRedemptionRequest(userId, requestData) {
    try {
      const { catalogItemId, gramsRequested, deliveryAddress } = requestData;

      // Get catalog item
      const catalogItem = await this.getCatalogItemById(catalogItemId);
      if (!catalogItem) {
        throw new Error('Catalog item not found or unavailable');
      }

      // Check minimum redemption requirement
      if (gramsRequested < catalogItem.min_redemption_grams) {
        throw new Error(`Minimum redemption is ${catalogItem.min_redemption_grams}g`);
      }

      // Check user's gold holdings
      const holdings = await db('gold_holdings')
        .where('user_id', userId)
        .first();

      if (!holdings || holdings.available_grams < gramsRequested) {
        throw new Error('Insufficient gold holdings for redemption');
      }

      // Calculate total amount
      const pricePerGram = catalogItem.total_price / catalogItem.weight_grams;
      const totalAmount = gramsRequested * pricePerGram;
      const shippingCharges = this.calculateShippingCharges(gramsRequested, deliveryAddress);
      const insuranceCharges = this.calculateInsuranceCharges(totalAmount);

      // Create redemption request
      const [redemptionRequest] = await db('redemption_requests').insert({
        user_id: userId,
        catalog_item_id: catalogItemId,
        grams_requested: gramsRequested,
        total_amount: totalAmount,
        delivery_address: deliveryAddress.address,
        delivery_city: deliveryAddress.city,
        delivery_state: deliveryAddress.state,
        delivery_pincode: deliveryAddress.pincode,
        delivery_phone: deliveryAddress.phone,
        shipping_charges: shippingCharges,
        insurance_charges: insuranceCharges,
        status: 'pending'
      }).returning('*');

      // Lock the gold from user's holdings
      await this.lockGoldForRedemption(userId, gramsRequested);

      // Send notification
      const user = await db('users').where('id', userId).first();
      if (user && user.mobile) {
        const message = `Your redemption request for ${gramsRequested}g gold has been submitted. Request ID: ${redemptionRequest.id}`;
        await sendTransactionAlert(user.mobile, message);
      }

      logger.info(`Redemption request created: ${redemptionRequest.id} for user: ${userId}`);
      return redemptionRequest;
    } catch (error) {
      logger.error('Create redemption request error:', error);
      throw new Error(error.message || 'Failed to create redemption request');
    }
  }

  async lockGoldForRedemption(userId, grams) {
    try {
      await db('gold_holdings')
        .where('user_id', userId)
        .increment('locked_grams', grams)
        .decrement('available_grams', grams);
    } catch (error) {
      logger.error('Lock gold for redemption error:', error);
      throw new Error('Failed to lock gold for redemption');
    }
  }

  async unlockGoldForRedemption(userId, grams) {
    try {
      await db('gold_holdings')
        .where('user_id', userId)
        .decrement('locked_grams', grams)
        .increment('available_grams', grams);
    } catch (error) {
      logger.error('Unlock gold for redemption error:', error);
      throw new Error('Failed to unlock gold for redemption');
    }
  }

  calculateShippingCharges(grams, deliveryAddress) {
    // Base shipping charges based on weight and location
    let baseCharges = 0;
    
    if (grams <= 10) {
      baseCharges = 100;
    } else if (grams <= 50) {
      baseCharges = 200;
    } else if (grams <= 100) {
      baseCharges = 300;
    } else {
      baseCharges = 500;
    }

    // Add location-based charges
    const metroCities = ['MUMBAI', 'DELHI', 'BANGALORE', 'CHENNAI', 'KOLKATA', 'HYDERABAD', 'PUNE', 'AHMEDABAD'];
    if (metroCities.includes(deliveryAddress.city.toUpperCase())) {
      return baseCharges;
    } else {
      return baseCharges + 50; // Additional charges for non-metro cities
    }
  }

  calculateInsuranceCharges(totalAmount) {
    // Insurance charges: 0.5% of total amount, minimum ₹50
    const insuranceRate = 0.005;
    const calculatedCharges = totalAmount * insuranceRate;
    return Math.max(calculatedCharges, 50);
  }

  async getUserRedemptionRequests(userId, limit = 20, offset = 0) {
    try {
      const requests = await db('redemption_requests')
        .select(
          'redemption_requests.*',
          'redemption_catalog.name as item_name',
          'redemption_catalog.weight_grams as item_weight',
          'redemption_catalog.image_url as item_image'
        )
        .leftJoin('redemption_catalog', 'redemption_requests.catalog_item_id', 'redemption_catalog.id')
        .where('redemption_requests.user_id', userId)
        .orderBy('redemption_requests.created_at', 'desc')
        .limit(limit)
        .offset(offset);

      const total = await db('redemption_requests')
        .where('user_id', userId)
        .count('* as count')
        .first();

      return {
        requests,
        total: parseInt(total.count),
        limit,
        offset
      };
    } catch (error) {
      logger.error('Get user redemption requests error:', error);
      throw new Error('Failed to fetch redemption requests');
    }
  }

  async getRedemptionRequestById(requestId, userId) {
    try {
      const request = await db('redemption_requests')
        .select(
          'redemption_requests.*',
          'redemption_catalog.name as item_name',
          'redemption_catalog.description as item_description',
          'redemption_catalog.weight_grams as item_weight',
          'redemption_catalog.purity as item_purity',
          'redemption_catalog.image_url as item_image',
          'redemption_catalog.images as item_images'
        )
        .leftJoin('redemption_catalog', 'redemption_requests.catalog_item_id', 'redemption_catalog.id')
        .where('redemption_requests.id', requestId)
        .where('redemption_requests.user_id', userId)
        .first();

      return request;
    } catch (error) {
      logger.error('Get redemption request by ID error:', error);
      throw new Error('Failed to fetch redemption request');
    }
  }

  async updateRedemptionStatus(requestId, status, adminUserId, notes = null) {
    try {
      const updateData = {
        status,
        updated_at: new Date()
      };

      if (notes) {
        updateData.notes = notes;
      }

      if (status === 'shipped') {
        updateData.shipped_at = new Date();
        updateData.tracking_number = generateRandomString(12);
        updateData.courier_name = 'BlueDart'; // Default courier
      } else if (status === 'delivered') {
        updateData.delivered_at = new Date();
      }

      await db('redemption_requests')
        .where('id', requestId)
        .update(updateData);

      // If cancelled, unlock the gold
      if (status === 'cancelled') {
        const request = await db('redemption_requests')
          .where('id', requestId)
          .first();

        if (request) {
          await this.unlockGoldForRedemption(request.user_id, request.grams_requested);
        }
      }

      // Send notification to user
      const request = await db('redemption_requests')
        .select('redemption_requests.*', 'users.mobile')
        .leftJoin('users', 'redemption_requests.user_id', 'users.id')
        .where('redemption_requests.id', requestId)
        .first();

      if (request && request.mobile) {
        let message = '';
        switch (status) {
          case 'processing':
            message = `Your redemption request ${requestId} is now being processed.`;
            break;
          case 'shipped':
            message = `Your gold has been shipped! Tracking number: ${updateData.tracking_number}`;
            break;
          case 'delivered':
            message = `Your gold redemption has been delivered successfully.`;
            break;
          case 'cancelled':
            message = `Your redemption request ${requestId} has been cancelled.`;
            break;
        }

        if (message) {
          await sendTransactionAlert(request.mobile, message);
        }
      }

      return true;
    } catch (error) {
      logger.error('Update redemption status error:', error);
      throw new Error('Failed to update redemption status');
    }
  }

  async cancelRedemptionRequest(requestId, userId) {
    try {
      const request = await db('redemption_requests')
        .where('id', requestId)
        .where('user_id', userId)
        .first();

      if (!request) {
        throw new Error('Redemption request not found');
      }

      if (request.status !== 'pending') {
        throw new Error('Only pending requests can be cancelled');
      }

      // Unlock the gold
      await this.unlockGoldForRedemption(userId, request.grams_requested);

      // Update status
      await db('redemption_requests')
        .where('id', requestId)
        .update({
          status: 'cancelled',
          updated_at: new Date()
        });

      return true;
    } catch (error) {
      logger.error('Cancel redemption request error:', error);
      throw new Error(error.message || 'Failed to cancel redemption request');
    }
  }

  async getRedemptionCategories() {
    try {
      const categories = await db('redemption_catalog')
        .select('category')
        .where('is_available', true)
        .groupBy('category')
        .orderBy('category');

      return categories.map(cat => cat.category);
    } catch (error) {
      logger.error('Get redemption categories error:', error);
      throw new Error('Failed to fetch redemption categories');
    }
  }

  async getRedemptionStatistics() {
    try {
      const stats = await db('redemption_requests')
        .select(
          db.raw('COUNT(*) as total_requests'),
          db.raw('COUNT(CASE WHEN status = ? THEN 1 END) as pending', ['pending']),
          db.raw('COUNT(CASE WHEN status = ? THEN 1 END) as processing', ['processing']),
          db.raw('COUNT(CASE WHEN status = ? THEN 1 END) as shipped', ['shipped']),
          db.raw('COUNT(CASE WHEN status = ? THEN 1 END) as delivered', ['delivered']),
          db.raw('SUM(CASE WHEN status = ? THEN grams_requested ELSE 0 END) as total_grams', ['delivered']),
          db.raw('SUM(CASE WHEN status = ? THEN total_amount ELSE 0 END) as total_value', ['delivered'])
        )
        .first();

      return stats;
    } catch (error) {
      logger.error('Get redemption statistics error:', error);
      throw new Error('Failed to fetch redemption statistics');
    }
  }
}

module.exports = new RedemptionService();
