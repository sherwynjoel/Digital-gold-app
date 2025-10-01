const axios = require('axios');
const { db } = require('../config/database');
const { logger } = require('../utils/logger');
const { validatePAN, validateAadhaar } = require('../utils/helpers');

class KycService {
  constructor() {
    this.signzyApiKey = process.env.SIGNZY_API_KEY;
    this.signzyApiSecret = process.env.SIGNZY_API_SECRET;
    this.signzyBaseUrl = 'https://api.signzy.com/api/v2';
  }

  async submitKycDocuments(userId, kycData) {
    try {
      const { aadhaarNumber, panNumber, aadhaarFile, panFile, selfieFile } = kycData;

      // Validate document numbers
      if (!validatePAN(panNumber)) {
        throw new Error('Invalid PAN number format');
      }

      if (!validateAadhaar(aadhaarNumber)) {
        throw new Error('Invalid Aadhaar number format');
      }

      // Create KYC record
      const [kycDoc] = await db('kyc_documents').insert({
        user_id: userId,
        aadhaar_number: aadhaarNumber,
        pan_number: panNumber,
        aadhaar_file_path: aadhaarFile.path,
        pan_file_path: panFile.path,
        selfie_file_path: selfieFile.path,
        status: 'pending'
      }).returning('*');

      // Submit to Signzy for verification
      const verificationResult = await this.submitToSignzy(kycDoc.id, kycData);

      // Update KYC record with external ID
      await db('kyc_documents')
        .where('id', kycDoc.id)
        .update({
          external_kyc_id: verificationResult.verificationId,
          verification_data: verificationResult
        });

      return kycDoc;
    } catch (error) {
      logger.error('KYC submission error:', error);
      throw new Error('Failed to submit KYC documents');
    }
  }

  async submitToSignzy(kycId, kycData) {
    try {
      const payload = {
        aadhaarNumber: kycData.aadhaarNumber,
        panNumber: kycData.panNumber,
        documents: {
          aadhaar: kycData.aadhaarFile,
          pan: kycData.panFile,
          selfie: kycData.selfieFile
        }
      };

      const response = await axios.post(
        `${this.signzyBaseUrl}/kyc/verify`,
        payload,
        {
          headers: {
            'Authorization': `Bearer ${this.signzyApiKey}`,
            'Content-Type': 'application/json'
          }
        }
      );

      return {
        verificationId: response.data.verificationId,
        status: response.data.status,
        message: response.data.message
      };
    } catch (error) {
      logger.error('Signzy API error:', error);
      throw new Error('KYC verification service unavailable');
    }
  }

  async checkKycStatus(kycId) {
    try {
      const kycDoc = await db('kyc_documents')
        .where('id', kycId)
        .first();

      if (!kycDoc || !kycDoc.external_kyc_id) {
        throw new Error('KYC document not found');
      }

      // Check status with Signzy
      const response = await axios.get(
        `${this.signzyBaseUrl}/kyc/status/${kycDoc.external_kyc_id}`,
        {
          headers: {
            'Authorization': `Bearer ${this.signzyApiKey}`
          }
        }
      );

      const status = response.data.status;
      let kycStatus = 'pending';

      switch (status) {
        case 'VERIFIED':
          kycStatus = 'verified';
          break;
        case 'REJECTED':
          kycStatus = 'rejected';
          break;
        case 'PENDING':
          kycStatus = 'pending';
          break;
        default:
          kycStatus = 'pending';
      }

      // Update KYC status
      await db('kyc_documents')
        .where('id', kycId)
        .update({
          status: kycStatus,
          verification_data: response.data,
          verified_at: kycStatus === 'verified' ? new Date() : null
        });

      // Update user KYC status
      if (kycStatus === 'verified') {
        await db('users')
          .where('id', kycDoc.user_id)
          .update({
            is_kyc_verified: true,
            updated_at: new Date()
          });
      }

      return {
        status: kycStatus,
        verificationData: response.data
      };
    } catch (error) {
      logger.error('KYC status check error:', error);
      throw new Error('Failed to check KYC status');
    }
  }

  async getKycDocuments(userId) {
    try {
      const kycDocs = await db('kyc_documents')
        .where('user_id', userId)
        .orderBy('created_at', 'desc');

      return kycDocs;
    } catch (error) {
      logger.error('Get KYC documents error:', error);
      throw new Error('Failed to fetch KYC documents');
    }
  }

  async getKycDocumentById(kycId, userId) {
    try {
      const kycDoc = await db('kyc_documents')
        .where('id', kycId)
        .where('user_id', userId)
        .first();

      return kycDoc;
    } catch (error) {
      logger.error('Get KYC document by ID error:', error);
      throw new Error('Failed to fetch KYC document');
    }
  }

  async updateKycStatus(kycId, status, rejectionReason = null) {
    try {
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

      // Update user KYC status if verified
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

      return true;
    } catch (error) {
      logger.error('Update KYC status error:', error);
      throw new Error('Failed to update KYC status');
    }
  }

  async getKycStatistics() {
    try {
      const stats = await db('kyc_documents')
        .select(
          db.raw('COUNT(*) as total'),
          db.raw('COUNT(CASE WHEN status = ? THEN 1 END) as pending', ['pending']),
          db.raw('COUNT(CASE WHEN status = ? THEN 1 END) as verified', ['verified']),
          db.raw('COUNT(CASE WHEN status = ? THEN 1 END) as rejected', ['rejected'])
        )
        .first();

      return stats;
    } catch (error) {
      logger.error('Get KYC statistics error:', error);
      throw new Error('Failed to fetch KYC statistics');
    }
  }
}

module.exports = new KycService();
