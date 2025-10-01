const crypto = require('crypto');
const { logger } = require('../utils/logger');
const { db } = require('../config/database');

// Device fingerprinting middleware
const deviceFingerprint = (req, res, next) => {
  try {
    const userAgent = req.get('User-Agent') || '';
    const acceptLanguage = req.get('Accept-Language') || '';
    const acceptEncoding = req.get('Accept-Encoding') || '';
    const xForwardedFor = req.get('X-Forwarded-For') || '';
    
    const fingerprint = crypto
      .createHash('sha256')
      .update(userAgent + acceptLanguage + acceptEncoding + xForwardedFor)
      .digest('hex');
    
    req.deviceFingerprint = fingerprint;
    next();
  } catch (error) {
    logger.error('Device fingerprinting error:', error);
    next();
  }
};

// Device binding middleware
const deviceBinding = async (req, res, next) => {
  try {
    const userId = req.user?.id;
    const deviceId = req.headers['x-device-id'];
    const deviceFingerprint = req.deviceFingerprint;
    
    if (!userId || !deviceId) {
      return next();
    }
    
    // Check if device is registered for this user
    const user = await db('users')
      .select('device_id', 'id')
      .where('id', userId)
      .first();
    
    if (user && user.device_id && user.device_id !== deviceId) {
      // Device mismatch - log security event
      await logSecurityEvent(userId, 'DEVICE_MISMATCH', {
        expectedDevice: user.device_id,
        actualDevice: deviceId,
        fingerprint: deviceFingerprint,
        ip: req.ip,
        userAgent: req.get('User-Agent')
      });
      
      return res.status(403).json({
        success: false,
        message: 'Device not authorized. Please login from registered device.',
        code: 'DEVICE_MISMATCH'
      });
    }
    
    next();
  } catch (error) {
    logger.error('Device binding error:', error);
    next();
  }
};

// Audit logging middleware
const auditLog = (action) => {
  return async (req, res, next) => {
    const originalSend = res.send;
    
    res.send = function(data) {
      // Log the audit event
      logAuditEvent(req, res, action, data);
      originalSend.call(this, data);
    };
    
    next();
  };
};

// Log security events
const logSecurityEvent = async (userId, eventType, details) => {
  try {
    await db('security_events').insert({
      user_id: userId,
      event_type: eventType,
      details: JSON.stringify(details),
      ip_address: details.ip,
      user_agent: details.userAgent,
      created_at: new Date()
    });
    
    logger.warn(`Security event: ${eventType} for user ${userId}`, details);
  } catch (error) {
    logger.error('Failed to log security event:', error);
  }
};

// Log audit events
const logAuditEvent = async (req, res, action, responseData) => {
  try {
    const userId = req.user?.id;
    const requestData = {
      method: req.method,
      url: req.originalUrl,
      body: req.body,
      query: req.query,
      params: req.params,
      headers: {
        'user-agent': req.get('User-Agent'),
        'x-device-id': req.get('X-Device-Id'),
        'x-forwarded-for': req.get('X-Forwarded-For')
      }
    };
    
    const responseData = {
      statusCode: res.statusCode,
      success: responseData?.success || false
    };
    
    await db('audit_logs').insert({
      user_id: userId,
      action: action,
      request_data: JSON.stringify(requestData),
      response_data: JSON.stringify(responseData),
      ip_address: req.ip,
      user_agent: req.get('User-Agent'),
      device_fingerprint: req.deviceFingerprint,
      created_at: new Date()
    });
  } catch (error) {
    logger.error('Failed to log audit event:', error);
  }
};

// Input sanitization middleware
const sanitizeInput = (req, res, next) => {
  try {
    // Sanitize string inputs
    const sanitizeString = (str) => {
      if (typeof str !== 'string') return str;
      return str
        .replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, '')
        .replace(/<[^>]*>/g, '')
        .trim();
    };
    
    // Recursively sanitize object
    const sanitizeObject = (obj) => {
      if (Array.isArray(obj)) {
        return obj.map(sanitizeObject);
      } else if (obj && typeof obj === 'object') {
        const sanitized = {};
        for (const key in obj) {
          sanitized[key] = sanitizeObject(obj[key]);
        }
        return sanitized;
      } else {
        return sanitizeString(obj);
      }
    };
    
    if (req.body) {
      req.body = sanitizeObject(req.body);
    }
    
    if (req.query) {
      req.query = sanitizeObject(req.query);
    }
    
    if (req.params) {
      req.params = sanitizeObject(req.params);
    }
    
    next();
  } catch (error) {
    logger.error('Input sanitization error:', error);
    next();
  }
};

// Rate limiting per user
const userRateLimit = (windowMs = 15 * 60 * 1000, maxRequests = 100) => {
  const requests = new Map();
  
  return (req, res, next) => {
    const userId = req.user?.id || req.ip;
    const now = Date.now();
    const windowStart = now - windowMs;
    
    if (!requests.has(userId)) {
      requests.set(userId, []);
    }
    
    const userRequests = requests.get(userId);
    
    // Remove old requests
    const validRequests = userRequests.filter(time => time > windowStart);
    requests.set(userId, validRequests);
    
    if (validRequests.length >= maxRequests) {
      return res.status(429).json({
        success: false,
        message: 'Too many requests. Please try again later.',
        retryAfter: Math.ceil(windowMs / 1000)
      });
    }
    
    validRequests.push(now);
    next();
  };
};

// Security headers middleware
const securityHeaders = (req, res, next) => {
  // Prevent clickjacking
  res.setHeader('X-Frame-Options', 'DENY');
  
  // Prevent MIME type sniffing
  res.setHeader('X-Content-Type-Options', 'nosniff');
  
  // Enable XSS protection
  res.setHeader('X-XSS-Protection', '1; mode=block');
  
  // Strict Transport Security
  if (req.secure || req.get('X-Forwarded-Proto') === 'https') {
    res.setHeader('Strict-Transport-Security', 'max-age=31536000; includeSubDomains');
  }
  
  // Content Security Policy
  res.setHeader('Content-Security-Policy', 
    "default-src 'self'; " +
    "script-src 'self' 'unsafe-inline' 'unsafe-eval'; " +
    "style-src 'self' 'unsafe-inline'; " +
    "img-src 'self' data: https:; " +
    "font-src 'self' data:; " +
    "connect-src 'self' https:; " +
    "frame-ancestors 'none';"
  );
  
  // Referrer Policy
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  
  // Permissions Policy
  res.setHeader('Permissions-Policy', 
    'camera=(), microphone=(), geolocation=(), payment=()'
  );
  
  next();
};

// Session security middleware
const sessionSecurity = (req, res, next) => {
  // Regenerate session ID on login
  if (req.path === '/api/auth/login' && req.method === 'POST') {
    // Session regeneration would be handled by session store
  }
  
  // Check for session fixation
  if (req.session && req.session.isNew) {
    req.session.regenerate((err) => {
      if (err) {
        logger.error('Session regeneration error:', err);
      }
    });
  }
  
  next();
};

module.exports = {
  deviceFingerprint,
  deviceBinding,
  auditLog,
  logSecurityEvent,
  logAuditEvent,
  sanitizeInput,
  userRateLimit,
  securityHeaders,
  sessionSecurity
};
