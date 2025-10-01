import 'package:hive_flutter/hive_flutter.dart';
import '../config/app_config.dart';

class StorageService {
  static late Box _box;
  
  static Future<void> init() async {
    _box = await Hive.openBox('gold_investment');
  }
  
  // Generic methods
  static Future<void> setString(String key, String value) async {
    await _box.put(key, value);
  }
  
  static String? getString(String key) {
    return _box.get(key);
  }
  
  static Future<void> setInt(String key, int value) async {
    await _box.put(key, value);
  }
  
  static int? getInt(String key) {
    return _box.get(key);
  }
  
  static Future<void> setBool(String key, bool value) async {
    await _box.put(key, value);
  }
  
  static bool? getBool(String key) {
    return _box.get(key);
  }
  
  static Future<void> setDouble(String key, double value) async {
    await _box.put(key, value);
  }
  
  static double? getDouble(String key) {
    return _box.get(key);
  }
  
  static Future<void> setMap(String key, Map<String, dynamic> value) async {
    await _box.put(key, value);
  }
  
  static Map<String, dynamic>? getMap(String key) {
    return _box.get(key);
  }
  
  static Future<void> setList(String key, List<dynamic> value) async {
    await _box.put(key, value);
  }
  
  static List<dynamic>? getList(String key) {
    return _box.get(key);
  }
  
  static Future<void> remove(String key) async {
    await _box.delete(key);
  }
  
  static Future<void> clear() async {
    await _box.clear();
  }
  
  // Specific methods for app data
  static Future<void> setAuthToken(String token) async {
    await setString(AppConfig.tokenKey, token);
  }
  
  static String? getAuthToken() {
    return getString(AppConfig.tokenKey);
  }
  
  static Future<void> setRefreshToken(String token) async {
    await setString(AppConfig.refreshTokenKey, token);
  }
  
  static String? getRefreshToken() {
    return getString(AppConfig.refreshTokenKey);
  }
  
  static Future<void> setUserData(Map<String, dynamic> userData) async {
    await setMap(AppConfig.userKey, userData);
  }
  
  static Map<String, dynamic>? getUserData() {
    return getMap(AppConfig.userKey);
  }
  
  static Future<void> setUserPin(String pin) async {
    await setString(AppConfig.pinKey, pin);
  }
  
  static String? getUserPin() {
    return getString(AppConfig.pinKey);
  }
  
  static Future<void> setBiometricEnabled(bool enabled) async {
    await setBool(AppConfig.biometricKey, enabled);
  }
  
  static bool isBiometricEnabled() {
    return getBool(AppConfig.biometricKey) ?? false;
  }
  
  static Future<void> setThemeMode(String mode) async {
    await setString(AppConfig.themeKey, mode);
  }
  
  static String getThemeMode() {
    return getString(AppConfig.themeKey) ?? 'light';
  }
  
  static Future<void> setLanguage(String language) async {
    await setString(AppConfig.languageKey, language);
  }
  
  static String getLanguage() {
    return getString(AppConfig.languageKey) ?? 'en';
  }
  
  // Check if user is logged in
  static bool isLoggedIn() {
    return getAuthToken() != null && getUserData() != null;
  }
  
  // Logout - clear all auth related data
  static Future<void> logout() async {
    await remove(AppConfig.tokenKey);
    await remove(AppConfig.refreshTokenKey);
    await remove(AppConfig.userKey);
    await remove(AppConfig.pinKey);
  }
}
