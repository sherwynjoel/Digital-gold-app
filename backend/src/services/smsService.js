const twilio = require('twilio');
const { logger } = require('../utils/logger');

// Only initialize Twilio if credentials are provided
let client = null;
if (process.env.TWILIO_ACCOUNT_SID && process.env.TWILIO_AUTH_TOKEN) {
  client = twilio(
    process.env.TWILIO_ACCOUNT_SID,
    process.env.TWILIO_AUTH_TOKEN
  );
}

const sendOTP = async (mobile, otp) => {
  try {
    if (!client) {
      logger.warn('Twilio not configured, OTP not sent', { mobile, otp });
      return { success: true, messageId: 'mock-sms-id', message: 'SMS service not configured' };
    }
    
    const message = `Your OTP for Gold Investment App is ${otp}. Valid for 5 minutes. Do not share this OTP with anyone.`;
    
    const result = await client.messages.create({
      body: message,
      from: process.env.TWILIO_PHONE_NUMBER,
      to: `+91${mobile}`
    });

    logger.info(`SMS sent to ${mobile}: ${result.sid}`);
    return { success: true, messageId: result.sid };
  } catch (error) {
    logger.error('SMS sending failed:', error);
    throw new Error('Failed to send SMS');
  }
};

const sendTransactionAlert = async (mobile, message) => {
  try {
    if (!client) {
      logger.warn('Twilio not configured, transaction alert not sent', { mobile, message });
      return { success: true, messageId: 'mock-sms-id', message: 'SMS service not configured' };
    }
    
    const result = await client.messages.create({
      body: message,
      from: process.env.TWILIO_PHONE_NUMBER,
      to: `+91${mobile}`
    });

    logger.info(`Transaction alert sent to ${mobile}: ${result.sid}`);
    return { success: true, messageId: result.sid };
  } catch (error) {
    logger.error('Transaction alert sending failed:', error);
    throw new Error('Failed to send transaction alert');
  }
};

const sendPriceAlert = async (mobile, message) => {
  try {
    if (!client) {
      logger.warn('Twilio not configured, price alert not sent', { mobile, message });
      return { success: true, messageId: 'mock-sms-id', message: 'SMS service not configured' };
    }
    
    const result = await client.messages.create({
      body: message,
      from: process.env.TWILIO_PHONE_NUMBER,
      to: `+91${mobile}`
    });

    logger.info(`Price alert sent to ${mobile}: ${result.sid}`);
    return { success: true, messageId: result.sid };
  } catch (error) {
    logger.error('Price alert sending failed:', error);
    throw new Error('Failed to send price alert');
  }
};

module.exports = {
  sendOTP,
  sendTransactionAlert,
  sendPriceAlert
};
