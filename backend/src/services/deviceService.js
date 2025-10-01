const { db } = require('../config/database');
const { logger } = require('../utils/logger');
const crypto = require('crypto');

class DeviceService {
  // Register a new device for user
  async registerDevice(userId, deviceData) {
    try {
      const {
        deviceId,
        deviceName,
        deviceType,
        osVersion,
        appVersion,
        deviceFingerprint,
        pushToken
      } = deviceData;

      // Check if device already exists
      const existingDevice = await db('user_devices')
        .where('user_id', userId)
        .where('device_id', deviceId)
        .first();

      if (existingDevice) {
        // Update existing device
        const [updatedDevice] = await db('user_devices')
          .where('id', existingDevice.id)
          .update({
            device_name: deviceName,
            device_type: deviceType,
            os_version: osVersion,
            app_version: appVersion,
            device_fingerprint: deviceFingerprint,
            push_token: pushToken,
            last_seen: new Date(),
            is_active: true,
            updated_at: new Date()
          })
          .returning('*');

        logger.info(`Device updated for user ${userId}: ${deviceId}`);
        return updatedDevice;
      } else {
        // Create new device
        const [newDevice] = await db('user_devices').insert({
          user_id: userId,
          device_id: deviceId,
          device_name: deviceName,
          device_type: deviceType,
          os_version: osVersion,
          app_version: appVersion,
          device_fingerprint: deviceFingerprint,
          push_token: pushToken,
          is_active: true,
          is_trusted: false, // New devices are not trusted by default
          last_seen: new Date()
        }).returning('*');

        logger.info(`New device registered for user ${userId}: ${deviceId}`);
        return newDevice;
      }
    } catch (error) {
      logger.error('Register device error:', error);
      throw new Error('Failed to register device');
    }
  }

  // Get user's devices
  async getUserDevices(userId) {
    try {
      const devices = await db('user_devices')
        .where('user_id', userId)
        .orderBy('last_seen', 'desc');

      return devices.map(device => ({
        ...device,
        is_current: false // This would be determined by comparing with current device
      }));
    } catch (error) {
      logger.error('Get user devices error:', error);
      throw new Error('Failed to fetch user devices');
    }
  }

  // Trust a device
  async trustDevice(deviceId, userId) {
    try {
      const [device] = await db('user_devices')
        .where('id', deviceId)
        .where('user_id', userId)
        .update({
          is_trusted: true,
          trusted_at: new Date(),
          updated_at: new Date()
        })
        .returning('*');

      if (!device) {
        throw new Error('Device not found');
      }

      logger.info(`Device trusted: ${deviceId}`);
      return device;
    } catch (error) {
      logger.error('Trust device error:', error);
      throw new Error('Failed to trust device');
    }
  }

  // Untrust a device
  async untrustDevice(deviceId, userId) {
    try {
      const [device] = await db('user_devices')
        .where('id', deviceId)
        .where('user_id', userId)
        .update({
          is_trusted: false,
          trusted_at: null,
          updated_at: new Date()
        })
        .returning('*');

      if (!device) {
        throw new Error('Device not found');
      }

      logger.info(`Device untrusted: ${deviceId}`);
      return device;
    } catch (error) {
      logger.error('Untrust device error:', error);
      throw new Error('Failed to untrust device');
    }
  }

  // Remove a device
  async removeDevice(deviceId, userId) {
    try {
      const [device] = await db('user_devices')
        .where('id', deviceId)
        .where('user_id', userId)
        .update({
          is_active: false,
          removed_at: new Date(),
          updated_at: new Date()
        })
        .returning('*');

      if (!device) {
        throw new Error('Device not found');
      }

      logger.info(`Device removed: ${deviceId}`);
      return device;
    } catch (error) {
      logger.error('Remove device error:', error);
      throw new Error('Failed to remove device');
    }
  }

  // Update device last seen
  async updateLastSeen(deviceId, userId) {
    try {
      await db('user_devices')
        .where('device_id', deviceId)
        .where('user_id', userId)
        .update({
          last_seen: new Date(),
          updated_at: new Date()
        });

      logger.debug(`Device last seen updated: ${deviceId}`);
    } catch (error) {
      logger.error('Update last seen error:', error);
      // Don't throw error for this as it's not critical
    }
  }

  // Check if device is trusted
  async isDeviceTrusted(deviceId, userId) {
    try {
      const device = await db('user_devices')
        .where('device_id', deviceId)
        .where('user_id', userId)
        .where('is_active', true)
        .first();

      return device ? device.is_trusted : false;
    } catch (error) {
      logger.error('Check device trusted error:', error);
      return false;
    }
  }

  // Get device by ID
  async getDeviceById(deviceId, userId) {
    try {
      const device = await db('user_devices')
        .where('device_id', deviceId)
        .where('user_id', userId)
        .where('is_active', true)
        .first();

      if (!device) {
        throw new Error('Device not found');
      }

      return device;
    } catch (error) {
      logger.error('Get device by ID error:', error);
      throw new Error('Failed to fetch device');
    }
  }

  // Generate device fingerprint
  generateDeviceFingerprint(deviceData) {
    const {
      userAgent,
      screenResolution,
      timezone,
      language,
      platform
    } = deviceData;

    const fingerprintData = [
      userAgent,
      screenResolution,
      timezone,
      language,
      platform
    ].join('|');

    return crypto
      .createHash('sha256')
      .update(fingerprintData)
      .digest('hex');
  }

  // Validate device fingerprint
  async validateDeviceFingerprint(deviceId, userId, currentFingerprint) {
    try {
      const device = await this.getDeviceById(deviceId, userId);
      
      if (!device.device_fingerprint) {
        // First time setup, trust the device
        await this.trustDevice(device.id, userId);
        return true;
      }

      // Check if fingerprint matches
      const isValid = device.device_fingerprint === currentFingerprint;
      
      if (!isValid) {
        logger.warn(`Device fingerprint mismatch for device ${deviceId}`);
      }

      return isValid;
    } catch (error) {
      logger.error('Validate device fingerprint error:', error);
      return false;
    }
  }

  // Get device statistics
  async getDeviceStatistics(userId) {
    try {
      const stats = await db('user_devices')
        .where('user_id', userId)
        .select(
          db.raw('COUNT(*) as total_devices'),
          db.raw('COUNT(CASE WHEN is_active = true THEN 1 END) as active_devices'),
          db.raw('COUNT(CASE WHEN is_trusted = true THEN 1 END) as trusted_devices'),
          db.raw('COUNT(CASE WHEN device_type = ? THEN 1 END) as mobile_devices', ['mobile']),
          db.raw('COUNT(CASE WHEN device_type = ? THEN 1 END) as tablet_devices', ['tablet']),
          db.raw('COUNT(CASE WHEN device_type = ? THEN 1 END) as desktop_devices', ['desktop'])
        )
        .first();

      return stats;
    } catch (error) {
      logger.error('Get device statistics error:', error);
      throw new Error('Failed to fetch device statistics');
    }
  }

  // Clean up inactive devices
  async cleanupInactiveDevices(daysInactive = 90) {
    try {
      const cutoffDate = new Date();
      cutoffDate.setDate(cutoffDate.getDate() - daysInactive);

      const [removedCount] = await db('user_devices')
        .where('last_seen', '<', cutoffDate)
        .where('is_active', true)
        .update({
          is_active: false,
          removed_at: new Date(),
          updated_at: new Date()
        });

      logger.info(`Cleaned up ${removedCount} inactive devices`);
      return removedCount;
    } catch (error) {
      logger.error('Cleanup inactive devices error:', error);
      throw new Error('Failed to cleanup inactive devices');
    }
  }

  // Send security alert for new device
  async sendNewDeviceAlert(userId, deviceData) {
    try {
      // This would integrate with notification service
      const alertData = {
        userId,
        deviceName: deviceData.deviceName,
        deviceType: deviceData.deviceType,
        timestamp: new Date(),
        message: `New device "${deviceData.deviceName}" accessed your account`
      };

      // TODO: Send push notification or email
      logger.info(`New device alert sent for user ${userId}: ${deviceData.deviceName}`);
      return alertData;
    } catch (error) {
      logger.error('Send new device alert error:', error);
      // Don't throw error as this is not critical
    }
  }

  // Get device activity log
  async getDeviceActivityLog(userId, limit = 50, offset = 0) {
    try {
      const activities = await db('device_activities')
        .where('user_id', userId)
        .orderBy('created_at', 'desc')
        .limit(limit)
        .offset(offset);

      return activities;
    } catch (error) {
      logger.error('Get device activity log error:', error);
      throw new Error('Failed to fetch device activity log');
    }
  }

  // Log device activity
  async logDeviceActivity(userId, deviceId, activity) {
    try {
      await db('device_activities').insert({
        user_id: userId,
        device_id: deviceId,
        activity_type: activity.type,
        activity_description: activity.description,
        ip_address: activity.ipAddress,
        user_agent: activity.userAgent,
        created_at: new Date()
      });

      logger.debug(`Device activity logged: ${activity.type} for device ${deviceId}`);
    } catch (error) {
      logger.error('Log device activity error:', error);
      // Don't throw error as this is not critical
    }
  }
}

module.exports = new DeviceService();
