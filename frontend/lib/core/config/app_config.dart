class AppConfig {
  static const String appName = 'Gold Investment';
  static const String appVersion = '1.0.0';
  
  // API Configuration
  static const String baseUrl = 'http://localhost:3000/api';
  static const String apiVersion = 'v1';
  
  // API Endpoints
  static const String authEndpoint = '$baseUrl/auth';
  static const String userEndpoint = '$baseUrl/user';
  static const String goldEndpoint = '$baseUrl/gold';
  static const String transactionEndpoint = '$baseUrl/transactions';
  static const String kycEndpoint = '$baseUrl/kyc';
  static const String adminEndpoint = '$baseUrl/admin';
  
  // App Configuration
  static const int otpTimeoutSeconds = 300; // 5 minutes
  static const int sessionTimeoutMinutes = 30;
  static const int maxRetryAttempts = 3;
  
  // Gold Configuration
  static const double minInvestmentAmount = 100.0;
  static const double maxInvestmentAmount = 1000000.0;
  static const double minSellAmount = 0.001;
  static const double goldSpreadPercentage = 0.5;
  static const double feesPercentage = 0.5;
  static const double taxPercentage = 3.0;
  
  // UI Configuration
  static const double defaultPadding = 16.0;
  static const double defaultRadius = 12.0;
  static const double defaultElevation = 2.0;
  
  // Animation Durations
  static const Duration shortAnimation = Duration(milliseconds: 200);
  static const Duration mediumAnimation = Duration(milliseconds: 300);
  static const Duration longAnimation = Duration(milliseconds: 500);
  
  // Storage Keys
  static const String tokenKey = 'auth_token';
  static const String refreshTokenKey = 'refresh_token';
  static const String userKey = 'user_data';
  static const String pinKey = 'user_pin';
  static const String biometricKey = 'biometric_enabled';
  static const String themeKey = 'theme_mode';
  static const String languageKey = 'language';
  
  // Notification Channels
  static const String transactionChannel = 'transactions';
  static const String priceAlertChannel = 'price_alerts';
  static const String generalChannel = 'general';
  
  // Error Messages
  static const String networkError = 'Network error. Please check your connection.';
  static const String serverError = 'Server error. Please try again later.';
  static const String unknownError = 'An unknown error occurred.';
  static const String sessionExpired = 'Session expired. Please login again.';
  static const String invalidCredentials = 'Invalid credentials.';
  static const String kycRequired = 'KYC verification required to continue.';
  
  // Success Messages
  static const String loginSuccess = 'Login successful';
  static const String registrationSuccess = 'Registration successful';
  static const String otpSent = 'OTP sent successfully';
  static const String otpVerified = 'OTP verified successfully';
  static const String profileUpdated = 'Profile updated successfully';
  static const String transactionSuccess = 'Transaction completed successfully';
  
  // Validation Messages
  static const String mobileRequired = 'Mobile number is required';
  static const String mobileInvalid = 'Please enter a valid mobile number';
  static const String otpRequired = 'OTP is required';
  static const String otpInvalid = 'Please enter a valid 6-digit OTP';
  static const String pinRequired = 'PIN is required';
  static const String pinInvalid = 'PIN must be 4-6 digits';
  static const String amountRequired = 'Amount is required';
  static const String amountInvalid = 'Please enter a valid amount';
  static const String gramsRequired = 'Grams is required';
  static const String gramsInvalid = 'Please enter valid grams';
}
