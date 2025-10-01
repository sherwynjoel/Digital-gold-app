const axios = require('axios');
const { db } = require('../config/database');
const { cache } = require('../config/redis');
const { logger } = require('../utils/logger');

class GoldPriceService {
  constructor() {
    this.apiKey = process.env.GOLD_PRICE_API_KEY;
    this.apiUrl = process.env.GOLD_PRICE_API_URL || 'https://api.goldapi.io/api/XAU/INR';
    this.spreadPercentage = 0.5; // 0.5% spread
  }

  async getCurrentPrice() {
    try {
      // Check cache first
      const cachedPrice = await cache.get('gold_price_current');
      if (cachedPrice) {
        return cachedPrice;
      }

      // Fetch from API
      const response = await axios.get(this.apiUrl, {
        headers: {
          'x-access-token': this.apiKey
        },
        timeout: 10000
      });

      const spotPrice = response.data.price;
      const buyPrice = spotPrice * (1 + this.spreadPercentage / 100);
      const sellPrice = spotPrice * (1 - this.spreadPercentage / 100);

      const priceData = {
        spotPrice: parseFloat(spotPrice.toFixed(2)),
        buyPrice: parseFloat(buyPrice.toFixed(2)),
        sellPrice: parseFloat(sellPrice.toFixed(2)),
        currency: 'INR',
        source: 'goldapi.io',
        timestamp: new Date(),
        lastUpdated: new Date()
      };

      // Cache for 1 minute
      await cache.set('gold_price_current', priceData, 60);

      // Store in database
      await this.storePriceInDB(priceData);

      return priceData;
    } catch (error) {
      logger.error('Gold price API error:', error);
      
      // Fallback to last known price
      const lastPrice = await this.getLastKnownPrice();
      if (lastPrice) {
        return lastPrice;
      }
      
      throw new Error('Unable to fetch gold prices');
    }
  }

  async getLastKnownPrice() {
    try {
      const lastPrice = await db('gold_prices')
        .select('buy_price', 'sell_price', 'spot_price', 'currency', 'source', 'price_time')
        .orderBy('price_time', 'desc')
        .first();

      if (lastPrice) {
        return {
          spotPrice: parseFloat(lastPrice.spot_price),
          buyPrice: parseFloat(lastPrice.buy_price),
          sellPrice: parseFloat(lastPrice.sell_price),
          currency: lastPrice.currency,
          source: lastPrice.source,
          timestamp: lastPrice.price_time,
          lastUpdated: lastPrice.price_time
        };
      }

      return null;
    } catch (error) {
      logger.error('Error fetching last known price:', error);
      return null;
    }
  }

  async storePriceInDB(priceData) {
    try {
      await db('gold_prices').insert({
        buy_price: priceData.buyPrice,
        sell_price: priceData.sellPrice,
        spot_price: priceData.spotPrice,
        currency: priceData.currency,
        source: priceData.source,
        price_time: priceData.timestamp
      });
    } catch (error) {
      logger.error('Error storing price in database:', error);
    }
  }

  async getHistoricalPrices(days = 30) {
    try {
      const startDate = new Date();
      startDate.setDate(startDate.getDate() - days);

      const prices = await db('gold_prices')
        .select('buy_price', 'sell_price', 'spot_price', 'price_time')
        .where('price_time', '>=', startDate)
        .orderBy('price_time', 'asc');

      return prices.map(price => ({
        buyPrice: parseFloat(price.buy_price),
        sellPrice: parseFloat(price.sell_price),
        spotPrice: parseFloat(price.spot_price),
        timestamp: price.price_time
      }));
    } catch (error) {
      logger.error('Error fetching historical prices:', error);
      throw new Error('Unable to fetch historical prices');
    }
  }

  async calculateGoldAmount(investmentAmount, priceType = 'buy') {
    try {
      const currentPrice = await this.getCurrentPrice();
      const pricePerGram = priceType === 'buy' ? currentPrice.buyPrice : currentPrice.sellPrice;
      const grams = investmentAmount / pricePerGram;
      
      return {
        amount: investmentAmount,
        grams: parseFloat(grams.toFixed(6)),
        pricePerGram: pricePerGram,
        priceType,
        timestamp: currentPrice.timestamp
      };
    } catch (error) {
      logger.error('Error calculating gold amount:', error);
      throw new Error('Unable to calculate gold amount');
    }
  }

  async calculateInvestmentValue(grams, priceType = 'sell') {
    try {
      const currentPrice = await this.getCurrentPrice();
      const pricePerGram = priceType === 'buy' ? currentPrice.buyPrice : currentPrice.sellPrice;
      const value = grams * pricePerGram;
      
      return {
        grams,
        value: parseFloat(value.toFixed(2)),
        pricePerGram: pricePerGram,
        priceType,
        timestamp: currentPrice.timestamp
      };
    } catch (error) {
      logger.error('Error calculating investment value:', error);
      throw new Error('Unable to calculate investment value');
    }
  }

  async getPriceAlerts(userId) {
    try {
      // This would typically be stored in a separate alerts table
      const alerts = await db('price_alerts')
        .select('*')
        .where('user_id', userId)
        .where('is_active', true);

      return alerts;
    } catch (error) {
      logger.error('Error fetching price alerts:', error);
      return [];
    }
  }

  async createPriceAlert(userId, targetPrice, alertType = 'above') {
    try {
      const [alertId] = await db('price_alerts').insert({
        user_id: userId,
        target_price: targetPrice,
        alert_type: alertType,
        is_active: true,
        created_at: new Date()
      }).returning('id');

      return alertId;
    } catch (error) {
      logger.error('Error creating price alert:', error);
      throw new Error('Unable to create price alert');
    }
  }
}

module.exports = new GoldPriceService();
