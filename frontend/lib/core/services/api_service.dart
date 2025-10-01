import 'package:dio/dio.dart';
import 'package:flutter/foundation.dart';
import '../config/app_config.dart';
import 'storage_service.dart';

class ApiService {
  static final Dio _dio = Dio();
  // ignore: unused_field
  static String? _authToken;
  
  static void init() {
    _dio.options.baseUrl = AppConfig.baseUrl;
    _dio.options.connectTimeout = const Duration(seconds: 30);
    _dio.options.receiveTimeout = const Duration(seconds: 30);
    _dio.options.sendTimeout = const Duration(seconds: 30);
    
    // Add interceptors
    _dio.interceptors.add(_AuthInterceptor());
    _dio.interceptors.add(_LogInterceptor());
    _dio.interceptors.add(_ErrorInterceptor());
    
    // Load stored token
    _authToken = StorageService.getAuthToken();
  }
  
  static void setAuthToken(String token) {
    _authToken = token;
    StorageService.setAuthToken(token);
  }
  
  static void clearAuthToken() {
    _authToken = null;
    StorageService.remove(AppConfig.tokenKey);
  }
  
  // Auth endpoints
  static Future<ApiResponse> register(Map<String, dynamic> data) async {
    return _post('/auth/register', data);
  }
  
  static Future<ApiResponse> verifyOtp(Map<String, dynamic> data) async {
    return _post('/auth/verify-otp', data);
  }
  
  static Future<ApiResponse> resendOtp(Map<String, dynamic> data) async {
    return _post('/auth/resend-otp', data);
  }
  
  static Future<ApiResponse> login(Map<String, dynamic> data) async {
    return _post('/auth/login', data);
  }
  
  static Future<ApiResponse> refreshToken(Map<String, dynamic> data) async {
    return _post('/auth/refresh-token', data);
  }
  
  static Future<ApiResponse> logout() async {
    return _post('/auth/logout', {});
  }
  
  // User endpoints
  static Future<ApiResponse> getUserProfile() async {
    return _get('/user/profile');
  }
  
  static Future<ApiResponse> updateUserProfile(Map<String, dynamic> data) async {
    return _put('/user/profile', data);
  }
  
  static Future<ApiResponse> setPin(Map<String, dynamic> data) async {
    return _post('/user/pin', data);
  }
  
  static Future<ApiResponse> verifyPin(Map<String, dynamic> data) async {
    return _post('/user/pin/verify', data);
  }
  
  static Future<ApiResponse> getUserHoldings() async {
    return _get('/user/holdings');
  }
  
  static Future<ApiResponse> getPortfolio() async {
    return _get('/user/portfolio');
  }
  
  static Future<ApiResponse> updateDeviceToken(Map<String, dynamic> data) async {
    return _post('/user/device-token', data);
  }
  
  // Gold endpoints
  static Future<ApiResponse> getGoldPrices() async {
    return _get('/gold/prices');
  }
  
  static Future<ApiResponse> getHistoricalPrices({int? days}) async {
    final queryParams = days != null ? {'days': days} : null;
    return _get('/gold/prices/historical', queryParams: queryParams);
  }
  
  static Future<ApiResponse> calculateGoldAmount(Map<String, dynamic> data) async {
    return _post('/gold/calculate', data);
  }
  
  static Future<ApiResponse> calculateInvestmentValue(Map<String, dynamic> data) async {
    return _post('/gold/value', data);
  }
  
  static Future<ApiResponse> getPriceAlerts() async {
    return _get('/gold/alerts');
  }
  
  static Future<ApiResponse> createPriceAlert(Map<String, dynamic> data) async {
    return _post('/gold/alerts', data);
  }
  
  static Future<ApiResponse> getMarketStatus() async {
    return _get('/gold/status');
  }
  
  // Transaction endpoints
  static Future<ApiResponse> buyGold(Map<String, dynamic> data) async {
    return _post('/transactions/buy', data);
  }
  
  static Future<ApiResponse> sellGold(Map<String, dynamic> data) async {
    return _post('/transactions/sell', data);
  }
  
  static Future<ApiResponse> processBuyTransaction(Map<String, dynamic> data) async {
    return _post('/transactions/buy/process', data);
  }
  
  static Future<ApiResponse> processSellTransaction(Map<String, dynamic> data) async {
    return _post('/transactions/sell/process', data);
  }
  
  static Future<ApiResponse> getTransactions({int? limit, int? offset}) async {
    final queryParams = <String, dynamic>{};
    if (limit != null) queryParams['limit'] = limit;
    if (offset != null) queryParams['offset'] = offset;
    return _get('/transactions', queryParams: queryParams);
  }
  
  static Future<ApiResponse> getTransactionById(String transactionId) async {
    return _get('/transactions/$transactionId');
  }
  
  static Future<ApiResponse> cancelTransaction(String transactionId) async {
    return _post('/transactions/$transactionId/cancel', {});
  }
  
  // KYC endpoints
  static Future<ApiResponse> getKycStatus() async {
    return _get('/kyc/status');
  }
  
  static Future<ApiResponse> submitKycDocuments(FormData data) async {
    return _postFormData('/kyc/submit', data);
  }
  
  // Generic HTTP methods
  static Future<ApiResponse> _get(String endpoint, {Map<String, dynamic>? queryParams}) async {
    try {
      final response = await _dio.get(
        endpoint,
        queryParameters: queryParams,
      );
      return _handleResponse(response);
    } on DioException catch (e) {
      return _handleError(e);
    }
  }
  
  static Future<ApiResponse> _post(String endpoint, Map<String, dynamic> data) async {
    try {
      final response = await _dio.post(
        endpoint,
        data: data,
      );
      return _handleResponse(response);
    } on DioException catch (e) {
      return _handleError(e);
    }
  }
  
  static Future<ApiResponse> _put(String endpoint, Map<String, dynamic> data) async {
    try {
      final response = await _dio.put(
        endpoint,
        data: data,
      );
      return _handleResponse(response);
    } on DioException catch (e) {
      return _handleError(e);
    }
  }
  
  static Future<ApiResponse> _postFormData(String endpoint, FormData data) async {
    try {
      final response = await _dio.post(
        endpoint,
        data: data,
      );
      return _handleResponse(response);
    } on DioException catch (e) {
      return _handleError(e);
    }
  }
  
  static ApiResponse _handleResponse(Response response) {
    return ApiResponse(
      success: response.statusCode == 200,
      statusCode: response.statusCode ?? 0,
      data: response.data,
      message: response.data['message'] ?? 'Success',
    );
  }
  
  static ApiResponse _handleError(DioException error) {
    String message = AppConfig.unknownError;
    int statusCode = 0;
    dynamic data;
    
    if (error.response != null) {
      statusCode = error.response!.statusCode ?? 0;
      data = error.response!.data;
      message = data['message'] ?? _getErrorMessage(statusCode);
    } else if (error.type == DioExceptionType.connectionTimeout ||
               error.type == DioExceptionType.receiveTimeout ||
               error.type == DioExceptionType.sendTimeout) {
      message = AppConfig.networkError;
    } else if (error.type == DioExceptionType.connectionError) {
      message = AppConfig.networkError;
    }
    
    return ApiResponse(
      success: false,
      statusCode: statusCode,
      data: data,
      message: message,
    );
  }
  
  static String _getErrorMessage(int statusCode) {
    switch (statusCode) {
      case 400:
        return 'Bad Request';
      case 401:
        return AppConfig.sessionExpired;
      case 403:
        return 'Access Denied';
      case 404:
        return 'Not Found';
      case 500:
        return AppConfig.serverError;
      default:
        return AppConfig.unknownError;
    }
  }
}

class ApiResponse {
  final bool success;
  final int statusCode;
  final dynamic data;
  final String message;
  
  ApiResponse({
    required this.success,
    required this.statusCode,
    required this.data,
    required this.message,
  });
}

// Interceptors
class _AuthInterceptor extends Interceptor {
  @override
  void onRequest(RequestOptions options, RequestInterceptorHandler handler) {
    final token = StorageService.getAuthToken();
    if (token != null) {
      options.headers['Authorization'] = 'Bearer $token';
    }
    handler.next(options);
  }
}

class _LogInterceptor extends Interceptor {
  @override
  void onRequest(RequestOptions options, RequestInterceptorHandler handler) {
    if (kDebugMode) {
      print('🚀 REQUEST[${options.method}] => PATH: ${options.path}');
      print('Headers: ${options.headers}');
      print('Data: ${options.data}');
    }
    handler.next(options);
  }
  
  @override
  void onResponse(Response response, ResponseInterceptorHandler handler) {
    if (kDebugMode) {
      print('✅ RESPONSE[${response.statusCode}] => PATH: ${response.requestOptions.path}');
      print('Data: ${response.data}');
    }
    handler.next(response);
  }
  
  @override
  void onError(DioException err, ErrorInterceptorHandler handler) {
    if (kDebugMode) {
      print('❌ ERROR[${err.response?.statusCode}] => PATH: ${err.requestOptions.path}');
      print('Message: ${err.message}');
    }
    handler.next(err);
  }
}

class _ErrorInterceptor extends Interceptor {
  @override
  void onError(DioException err, ErrorInterceptorHandler handler) {
    if (err.response?.statusCode == 401) {
      // Token expired, clear auth data
      StorageService.logout();
    }
    handler.next(err);
  }
}
