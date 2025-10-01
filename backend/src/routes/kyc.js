const express = require('express');
const multer = require('multer');
const path = require('path');
const { body, validationResult } = require('express-validator');
const { authenticateToken } = require('../middleware/auth');
const { db } = require('../config/database');
const { validatePAN, validateAadhaar } = require('../utils/helpers');
const { logger } = require('../utils/logger');

const router = express.Router();

// Configure multer for file uploads
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, process.env.UPLOAD_PATH || './uploads');
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    cb(null, file.fieldname + '-' + uniqueSuffix + path.extname(file.originalname));
  }
});

const upload = multer({
  storage: storage,
  limits: {
    fileSize: parseInt(process.env.MAX_FILE_SIZE) || 5 * 1024 * 1024 // 5MB
  },
  fileFilter: (req, file, cb) => {
    const allowedTypes = /jpeg|jpg|png|pdf/;
    const extname = allowedTypes.test(path.extname(file.originalname).toLowerCase());
    const mimetype = allowedTypes.test(file.mimetype);

    if (mimetype && extname) {
      return cb(null, true);
    } else {
      cb(new Error('Only image files (JPEG, PNG) and PDF files are allowed'));
    }
  }
});

// Get KYC status
router.get('/status', authenticateToken, async (req, res) => {
  try {
    const userId = req.user.id;

    const kycDoc = await db('kyc_documents')
      .where('user_id', userId)
      .orderBy('created_at', 'desc')
      .first();

    if (!kycDoc) {
      return res.json({
        success: true,
        data: {
          status: 'not_started',
          message: 'KYC not initiated'
        }
      });
    }

    res.json({
      success: true,
      data: {
        status: kycDoc.status,
        rejectionReason: kycDoc.rejection_reason,
        verifiedAt: kycDoc.verified_at,
        expiresAt: kycDoc.expires_at,
        createdAt: kycDoc.created_at
      }
    });
  } catch (error) {
    logger.error('Get KYC status error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch KYC status'
    });
  }
});

// Submit KYC documents
router.post('/submit', [
  authenticateToken,
  upload.fields([
    { name: 'aadhaarFile', maxCount: 1 },
    { name: 'panFile', maxCount: 1 },
    { name: 'selfieFile', maxCount: 1 }
  ]),
  body('aadhaarNumber').isLength({ min: 12, max: 12 }).isNumeric().withMessage('Aadhaar number must be 12 digits'),
  body('panNumber').isLength({ min: 10, max: 10 }).withMessage('PAN number must be 10 characters')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        message: 'Validation failed',
        errors: errors.array()
      });
    }

    const userId = req.user.id;
    const { aadhaarNumber, panNumber } = req.body;

    // Validate PAN and Aadhaar format
    if (!validatePAN(panNumber)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid PAN number format'
      });
    }

    if (!validateAadhaar(aadhaarNumber)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid Aadhaar number format'
      });
    }

    // Check if files are uploaded
    if (!req.files || !req.files.aadhaarFile || !req.files.panFile || !req.files.selfieFile) {
      return res.status(400).json({
        success: false,
        message: 'All documents (Aadhaar, PAN, Selfie) are required'
      });
    }

    // Check if KYC is already in progress or verified
    const existingKYC = await db('kyc_documents')
      .where('user_id', userId)
      .whereIn('status', ['pending', 'verified'])
      .first();

    if (existingKYC) {
      return res.status(400).json({
        success: false,
        message: 'KYC already submitted or verified'
      });
    }

    // Create KYC document record
    const [kycDoc] = await db('kyc_documents').insert({
      user_id: userId,
      aadhaar_number: aadhaarNumber,
      pan_number: panNumber,
      aadhaar_file_path: req.files.aadhaarFile[0].path,
      pan_file_path: req.files.panFile[0].path,
      selfie_file_path: req.files.selfieFile[0].path,
      status: 'pending'
    }).returning('*');

    // TODO: Integrate with KYC service (Signzy, IDfy, etc.)
    // For now, we'll simulate the verification process
    // In production, this would be handled by a background job

    res.json({
      success: true,
      message: 'KYC documents submitted successfully',
      data: {
        kycId: kycDoc.id,
        status: kycDoc.status
      }
    });
  } catch (error) {
    logger.error('Submit KYC error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to submit KYC documents'
    });
  }
});

// Verify KYC (Admin function - for testing)
router.post('/verify/:kycId', [
  authenticateToken,
  body('status').isIn(['verified', 'rejected']).withMessage('Status must be verified or rejected'),
  body('rejectionReason').optional().isString().withMessage('Rejection reason must be a string')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        message: 'Validation failed',
        errors: errors.array()
      });
    }

    const { kycId } = req.params;
    const { status, rejectionReason } = req.body;

    // Check if user is admin (in production, use proper admin middleware)
    const user = await db('users')
      .select('role')
      .where('id', req.user.id)
      .first();

    if (user && user.role !== 'admin') {
      return res.status(403).json({
        success: false,
        message: 'Admin access required'
      });
    }

    // Update KYC status
    const updateData = {
      status,
      updated_at: new Date()
    };

    if (status === 'verified') {
      updateData.verified_at = new Date();
      updateData.expires_at = new Date(Date.now() + 365 * 24 * 60 * 60 * 1000); // 1 year
    } else if (status === 'rejected') {
      updateData.rejection_reason = rejectionReason;
    }

    await db('kyc_documents')
      .where('id', kycId)
      .update(updateData);

    // If verified, update user's KYC status
    if (status === 'verified') {
      const kycDoc = await db('kyc_documents')
        .where('id', kycId)
        .first();

      if (kycDoc) {
        await db('users')
          .where('id', kycDoc.user_id)
          .update({
            is_kyc_verified: true,
            updated_at: new Date()
          });
      }
    }

    res.json({
      success: true,
      message: `KYC ${status} successfully`
    });
  } catch (error) {
    logger.error('Verify KYC error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to verify KYC'
    });
  }
});

// Get KYC documents (Admin function)
router.get('/documents', authenticateToken, async (req, res) => {
  try {
    // Check if user is admin
    const user = await db('users')
      .select('role')
      .where('id', req.user.id)
      .first();

    if (user && user.role !== 'admin') {
      return res.status(403).json({
        success: false,
        message: 'Admin access required'
      });
    }

    const limit = parseInt(req.query.limit) || 20;
    const offset = parseInt(req.query.offset) || 0;
    const status = req.query.status;

    let query = db('kyc_documents')
      .select(
        'kyc_documents.*',
        'users.first_name',
        'users.last_name',
        'users.mobile',
        'users.email'
      )
      .leftJoin('users', 'kyc_documents.user_id', 'users.id')
      .orderBy('kyc_documents.created_at', 'desc')
      .limit(limit)
      .offset(offset);

    if (status) {
      query = query.where('kyc_documents.status', status);
    }

    const documents = await query;

    const total = await db('kyc_documents')
      .count('* as count')
      .first();

    res.json({
      success: true,
      data: {
        documents,
        total: parseInt(total.count),
        limit,
        offset
      }
    });
  } catch (error) {
    logger.error('Get KYC documents error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch KYC documents'
    });
  }
});

module.exports = router;
