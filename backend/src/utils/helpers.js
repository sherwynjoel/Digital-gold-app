const crypto = require('crypto');

// Generate random OTP
const generateRandomOTP = (length = 6) => {
  const digits = '0123456789';
  let otp = '';
  for (let i = 0; i < length; i++) {
    otp += digits[Math.floor(Math.random() * digits.length)];
  }
  return otp;
};

// Generate random string
const generateRandomString = (length = 32) => {
  return crypto.randomBytes(length).toString('hex');
};

// Generate transaction ID
const generateTransactionId = () => {
  const timestamp = Date.now().toString();
  const random = Math.random().toString(36).substring(2, 15);
  return `TXN_${timestamp}_${random}`.toUpperCase();
};

// Generate order ID
const generateOrderId = () => {
  const timestamp = Date.now().toString();
  const random = Math.random().toString(36).substring(2, 15);
  return `ORDER_${timestamp}_${random}`.toUpperCase();
};

// Encrypt data
const encrypt = (text, key = process.env.ENCRYPTION_KEY) => {
  const algorithm = 'aes-256-cbc';
  const iv = crypto.randomBytes(16);
  const cipher = crypto.createCipher(algorithm, key);
  let encrypted = cipher.update(text, 'utf8', 'hex');
  encrypted += cipher.final('hex');
  return iv.toString('hex') + ':' + encrypted;
};

// Decrypt data
const decrypt = (text, key = process.env.ENCRYPTION_KEY) => {
  const algorithm = 'aes-256-cbc';
  const textParts = text.split(':');
  const iv = Buffer.from(textParts.shift(), 'hex');
  const encryptedText = textParts.join(':');
  const decipher = crypto.createDecipher(algorithm, key);
  let decrypted = decipher.update(encryptedText, 'hex', 'utf8');
  decrypted += decipher.final('utf8');
  return decrypted;
};

// Hash PIN
const hashPIN = async (pin) => {
  const bcrypt = require('bcryptjs');
  return await bcrypt.hash(pin, 12);
};

// Verify PIN
const verifyPIN = async (pin, hashedPIN) => {
  const bcrypt = require('bcryptjs');
  return await bcrypt.compare(pin, hashedPIN);
};

// Format currency
const formatCurrency = (amount, currency = 'INR') => {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: currency,
    minimumFractionDigits: 2
  }).format(amount);
};

// Format date
const formatDate = (date, format = 'DD/MM/YYYY') => {
  const moment = require('moment');
  return moment(date).format(format);
};

// Calculate age from date of birth
const calculateAge = (dateOfBirth) => {
  const today = new Date();
  const birthDate = new Date(dateOfBirth);
  let age = today.getFullYear() - birthDate.getFullYear();
  const monthDiff = today.getMonth() - birthDate.getMonth();
  
  if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birthDate.getDate())) {
    age--;
  }
  
  return age;
};

// Validate PAN number
const validatePAN = (pan) => {
  const panRegex = /^[A-Z]{5}[0-9]{4}[A-Z]{1}$/;
  return panRegex.test(pan);
};

// Validate Aadhaar number
const validateAadhaar = (aadhaar) => {
  const aadhaarRegex = /^[0-9]{12}$/;
  return aadhaarRegex.test(aadhaar);
};

// Sanitize phone number
const sanitizePhoneNumber = (phone) => {
  return phone.replace(/\D/g, '');
};

// Generate device fingerprint
const generateDeviceFingerprint = (req) => {
  const userAgent = req.get('User-Agent') || '';
  const acceptLanguage = req.get('Accept-Language') || '';
  const acceptEncoding = req.get('Accept-Encoding') || '';
  
  const fingerprint = userAgent + acceptLanguage + acceptEncoding;
  return crypto.createHash('sha256').update(fingerprint).digest('hex');
};

// Calculate gold value
const calculateGoldValue = (grams, pricePerGram) => {
  return parseFloat((grams * pricePerGram).toFixed(2));
};

// Calculate fees
const calculateFees = (amount, feePercentage = 0.5) => {
  return parseFloat((amount * feePercentage / 100).toFixed(2));
};

// Calculate tax (GST)
const calculateTax = (amount, taxRate = 3) => {
  return parseFloat((amount * taxRate / 100).toFixed(2));
};

// Round to specified decimal places
const roundTo = (value, decimals = 2) => {
  return parseFloat(value.toFixed(decimals));
};

// Check if time is within business hours
const isBusinessHours = () => {
  const now = new Date();
  const hour = now.getHours();
  const day = now.getDay();
  
  // Monday to Friday, 9 AM to 6 PM
  return day >= 1 && day <= 5 && hour >= 9 && hour < 18;
};

// Get next business day
const getNextBusinessDay = (date = new Date()) => {
  const nextDay = new Date(date);
  nextDay.setDate(nextDay.getDate() + 1);
  
  while (nextDay.getDay() === 0 || nextDay.getDay() === 6) {
    nextDay.setDate(nextDay.getDate() + 1);
  }
  
  return nextDay;
};

module.exports = {
  generateRandomOTP,
  generateRandomString,
  generateTransactionId,
  generateOrderId,
  encrypt,
  decrypt,
  hashPIN,
  verifyPIN,
  formatCurrency,
  formatDate,
  calculateAge,
  validatePAN,
  validateAadhaar,
  sanitizePhoneNumber,
  generateDeviceFingerprint,
  calculateGoldValue,
  calculateFees,
  calculateTax,
  roundTo,
  isBusinessHours,
  getNextBusinessDay
};
