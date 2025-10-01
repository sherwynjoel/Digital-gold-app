const { db } = require('../config/database');
const { logger } = require('../utils/logger');

class RedemptionCatalogService {
  // Add new product to catalog
  async addProduct(productData) {
    try {
      const {
        name,
        description,
        weightGrams,
        purity,
        makingCharges,
        category,
        imageUrl,
        images,
        stockQuantity,
        minRedemptionGrams
      } = productData;

      const totalPrice = this.calculateTotalPrice(weightGrams, purity, makingCharges);

      const [product] = await db('redemption_catalog').insert({
        name,
        description,
        weight_grams: weightGrams,
        purity,
        making_charges: makingCharges,
        total_price: totalPrice,
        category,
        image_url: imageUrl,
        images: JSON.stringify(images || []),
        stock_quantity: stockQuantity || 0,
        min_redemption_grams: minRedemptionGrams || 1,
        is_available: true
      }).returning('*');

      logger.info(`Product added to catalog: ${product.id}`);
      return product;
    } catch (error) {
      logger.error('Add product to catalog error:', error);
      throw new Error('Failed to add product to catalog');
    }
  }

  // Update product
  async updateProduct(productId, updateData) {
    try {
      const allowedUpdates = [
        'name', 'description', 'weight_grams', 'purity', 'making_charges',
        'category', 'image_url', 'images', 'stock_quantity', 'min_redemption_grams', 'is_available'
      ];

      const filteredUpdates = {};
      for (const key of allowedUpdates) {
        if (updateData[key] !== undefined) {
          filteredUpdates[key] = updateData[key];
        }
      }

      if (Object.keys(filteredUpdates).length === 0) {
        throw new Error('No valid updates provided');
      }

      // Recalculate price if weight or charges changed
      if (filteredUpdates.weight_grams || filteredUpdates.purity || filteredUpdates.making_charges) {
        const product = await db('redemption_catalog').where('id', productId).first();
        if (product) {
          const newWeight = filteredUpdates.weight_grams || product.weight_grams;
          const newPurity = filteredUpdates.purity || product.purity;
          const newCharges = filteredUpdates.making_charges || product.making_charges;
          
          filteredUpdates.total_price = this.calculateTotalPrice(newWeight, newPurity, newCharges);
        }
      }

      filteredUpdates.updated_at = new Date();

      const [updatedProduct] = await db('redemption_catalog')
        .where('id', productId)
        .update(filteredUpdates)
        .returning('*');

      if (!updatedProduct) {
        throw new Error('Product not found');
      }

      logger.info(`Product updated: ${productId}`);
      return updatedProduct;
    } catch (error) {
      logger.error('Update product error:', error);
      throw new Error('Failed to update product');
    }
  }

  // Get products with filters
  async getProducts(filters = {}) {
    try {
      const {
        category,
        minWeight,
        maxWeight,
        minPrice,
        maxPrice,
        isAvailable = true,
        limit = 20,
        offset = 0,
        sortBy = 'created_at',
        sortOrder = 'desc'
      } = filters;

      let query = db('redemption_catalog')
        .where('is_available', isAvailable);

      if (category) {
        query = query.where('category', category);
      }

      if (minWeight) {
        query = query.where('weight_grams', '>=', minWeight);
      }

      if (maxWeight) {
        query = query.where('weight_grams', '<=', maxWeight);
      }

      if (minPrice) {
        query = query.where('total_price', '>=', minPrice);
      }

      if (maxPrice) {
        query = query.where('total_price', '<=', maxPrice);
      }

      const products = await query
        .orderBy(sortBy, sortOrder)
        .limit(limit)
        .offset(offset);

      const total = await db('redemption_catalog')
        .where('is_available', isAvailable)
        .count('* as count')
        .first();

      return {
        products: products.map(product => ({
          ...product,
          images: product.images ? JSON.parse(product.images) : []
        })),
        total: parseInt(total.count),
        limit,
        offset
      };
    } catch (error) {
      logger.error('Get products error:', error);
      throw new Error('Failed to fetch products');
    }
  }

  // Get product by ID
  async getProductById(productId) {
    try {
      const product = await db('redemption_catalog')
        .where('id', productId)
        .where('is_available', true)
        .first();

      if (!product) {
        throw new Error('Product not found');
      }

      return {
        ...product,
        images: product.images ? JSON.parse(product.images) : []
      };
    } catch (error) {
      logger.error('Get product by ID error:', error);
      throw new Error('Failed to fetch product');
    }
  }

  // Get categories
  async getCategories() {
    try {
      const categories = await db('redemption_catalog')
        .select('category')
        .where('is_available', true)
        .groupBy('category')
        .orderBy('category');

      return categories.map(cat => cat.category);
    } catch (error) {
      logger.error('Get categories error:', error);
      throw new Error('Failed to fetch categories');
    }
  }

  // Update stock quantity
  async updateStock(productId, quantityChange, operation = 'subtract') {
    try {
      const product = await db('redemption_catalog')
        .where('id', productId)
        .first();

      if (!product) {
        throw new Error('Product not found');
      }

      const newQuantity = operation === 'subtract' 
        ? product.stock_quantity - quantityChange
        : product.stock_quantity + quantityChange;

      if (newQuantity < 0) {
        throw new Error('Insufficient stock');
      }

      await db('redemption_catalog')
        .where('id', productId)
        .update({
          stock_quantity: newQuantity,
          updated_at: new Date()
        });

      logger.info(`Stock updated for product ${productId}: ${newQuantity}`);
      return newQuantity;
    } catch (error) {
      logger.error('Update stock error:', error);
      throw new Error('Failed to update stock');
    }
  }

  // Search products
  async searchProducts(searchTerm, filters = {}) {
    try {
      const {
        category,
        limit = 20,
        offset = 0
      } = filters;

      let query = db('redemption_catalog')
        .where('is_available', true)
        .where(function() {
          this.where('name', 'ilike', `%${searchTerm}%`)
              .orWhere('description', 'ilike', `%${searchTerm}%`)
              .orWhere('category', 'ilike', `%${searchTerm}%`);
        });

      if (category) {
        query = query.where('category', category);
      }

      const products = await query
        .orderBy('created_at', 'desc')
        .limit(limit)
        .offset(offset);

      const total = await db('redemption_catalog')
        .where('is_available', true)
        .where(function() {
          this.where('name', 'ilike', `%${searchTerm}%`)
              .orWhere('description', 'ilike', `%${searchTerm}%`)
              .orWhere('category', 'ilike', `%${searchTerm}%`);
        })
        .count('* as count')
        .first();

      return {
        products: products.map(product => ({
          ...product,
          images: product.images ? JSON.parse(product.images) : []
        })),
        total: parseInt(total.count),
        limit,
        offset
      };
    } catch (error) {
      logger.error('Search products error:', error);
      throw new Error('Failed to search products');
    }
  }

  // Get featured products
  async getFeaturedProducts(limit = 6) {
    try {
      const products = await db('redemption_catalog')
        .where('is_available', true)
        .where('stock_quantity', '>', 0)
        .orderBy('created_at', 'desc')
        .limit(limit);

      return products.map(product => ({
        ...product,
        images: product.images ? JSON.parse(product.images) : []
      }));
    } catch (error) {
      logger.error('Get featured products error:', error);
      throw new Error('Failed to fetch featured products');
    }
  }

  // Get product statistics
  async getProductStatistics() {
    try {
      const stats = await db('redemption_catalog')
        .select(
          db.raw('COUNT(*) as total_products'),
          db.raw('COUNT(CASE WHEN is_available = true THEN 1 END) as available_products'),
          db.raw('COUNT(CASE WHEN stock_quantity > 0 THEN 1 END) as in_stock_products'),
          db.raw('AVG(total_price) as average_price'),
          db.raw('MIN(total_price) as min_price'),
          db.raw('MAX(total_price) as max_price')
        )
        .first();

      const categoryStats = await db('redemption_catalog')
        .select('category')
        .count('* as count')
        .where('is_available', true)
        .groupBy('category')
        .orderBy('count', 'desc');

      return {
        ...stats,
        categoryBreakdown: categoryStats
      };
    } catch (error) {
      logger.error('Get product statistics error:', error);
      throw new Error('Failed to fetch product statistics');
    }
  }

  // Calculate total price
  calculateTotalPrice(weightGrams, purity, makingCharges) {
    // Get current gold price (this would be fetched from gold price service)
    const currentGoldPrice = 65000; // This should be fetched from gold price service
    
    // Calculate base price
    const basePrice = weightGrams * currentGoldPrice;
    
    // Apply purity factor
    const purityFactor = purity / 100;
    const adjustedPrice = basePrice * purityFactor;
    
    // Add making charges
    const totalPrice = adjustedPrice + makingCharges;
    
    return Math.round(totalPrice * 100) / 100; // Round to 2 decimal places
  }

  // Delete product (soft delete)
  async deleteProduct(productId) {
    try {
      const [deletedProduct] = await db('redemption_catalog')
        .where('id', productId)
        .update({
          is_available: false,
          updated_at: new Date()
        })
        .returning('*');

      if (!deletedProduct) {
        throw new Error('Product not found');
      }

      logger.info(`Product deleted: ${productId}`);
      return deletedProduct;
    } catch (error) {
      logger.error('Delete product error:', error);
      throw new Error('Failed to delete product');
    }
  }

  // Bulk update products
  async bulkUpdateProducts(updates) {
    try {
      const results = [];
      
      for (const update of updates) {
        const { productId, ...updateData } = update;
        const result = await this.updateProduct(productId, updateData);
        results.push(result);
      }

      logger.info(`Bulk updated ${results.length} products`);
      return results;
    } catch (error) {
      logger.error('Bulk update products error:', error);
      throw new Error('Failed to bulk update products');
    }
  }
}

module.exports = new RedemptionCatalogService();
