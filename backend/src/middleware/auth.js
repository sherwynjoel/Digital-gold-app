const jwt = require('jsonwebtoken');
const { db } = require('../config/database');
const { logger } = require('../utils/logger');

const authenticateToken = async (req, res, next) => {
  try {
    const authHeader = req.headers['authorization'];
    const token = authHeader && authHeader.split(' ')[1];

    if (!token) {
      return res.status(401).json({
        success: false,
        message: 'Access token required'
      });
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    
    // Get user from database
    const user = await db('users')
      .select('id', 'mobile', 'email', 'first_name', 'last_name', 'is_active', 'is_verified')
      .where('id', decoded.userId)
      .first();

    if (!user) {
      return res.status(401).json({
        success: false,
        message: 'User not found'
      });
    }

    if (!user.is_active) {
      return res.status(401).json({
        success: false,
        message: 'Account is deactivated'
      });
    }

    req.user = user;
    next();
  } catch (error) {
    logger.error('Authentication error:', error);
    
    if (error.name === 'JsonWebTokenError') {
      return res.status(401).json({
        success: false,
        message: 'Invalid token'
      });
    }
    
    if (error.name === 'TokenExpiredError') {
      return res.status(401).json({
        success: false,
        message: 'Token expired'
      });
    }

    return res.status(500).json({
      success: false,
      message: 'Authentication failed'
    });
  }
};

const requireKYC = async (req, res, next) => {
  try {
    const userId = req.user.id;
    
    const kycStatus = await db('kyc_documents')
      .select('status')
      .where('user_id', userId)
      .orderBy('created_at', 'desc')
      .first();

    if (!kycStatus || kycStatus.status !== 'verified') {
      return res.status(403).json({
        success: false,
        message: 'KYC verification required',
        code: 'KYC_REQUIRED'
      });
    }

    next();
  } catch (error) {
    logger.error('KYC check error:', error);
    return res.status(500).json({
      success: false,
      message: 'KYC verification check failed'
    });
  }
};

const requireAdmin = async (req, res, next) => {
  try {
    const userId = req.user.id;
    
    const user = await db('users')
      .select('role')
      .where('id', userId)
      .first();

    if (!user || user.role !== 'admin') {
      return res.status(403).json({
        success: false,
        message: 'Admin access required'
      });
    }

    next();
  } catch (error) {
    logger.error('Admin check error:', error);
    return res.status(500).json({
      success: false,
      message: 'Admin verification failed'
    });
  }
};

module.exports = {
  authenticateToken,
  requireKYC,
  requireAdmin
};
