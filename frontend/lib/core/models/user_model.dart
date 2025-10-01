class UserModel {
  final String id;
  final String mobile;
  final String? email;
  final String firstName;
  final String lastName;
  final String? dateOfBirth;
  final String? gender;
  final bool isVerified;
  final bool isKycVerified;
  final bool isActive;
  final String? deviceId;
  final String? fcmToken;
  final Map<String, dynamic>? preferences;
  final DateTime? lastLoginAt;
  final DateTime createdAt;
  final DateTime updatedAt;

  UserModel({
    required this.id,
    required this.mobile,
    this.email,
    required this.firstName,
    required this.lastName,
    this.dateOfBirth,
    this.gender,
    required this.isVerified,
    required this.isKycVerified,
    required this.isActive,
    this.deviceId,
    this.fcmToken,
    this.preferences,
    this.lastLoginAt,
    required this.createdAt,
    required this.updatedAt,
  });

  factory UserModel.fromJson(Map<String, dynamic> json) {
    return UserModel(
      id: json['id'] ?? '',
      mobile: json['mobile'] ?? '',
      email: json['email'],
      firstName: json['first_name'] ?? '',
      lastName: json['last_name'] ?? '',
      dateOfBirth: json['date_of_birth'],
      gender: json['gender'],
      isVerified: json['is_verified'] ?? false,
      isKycVerified: json['is_kyc_verified'] ?? false,
      isActive: json['is_active'] ?? true,
      deviceId: json['device_id'],
      fcmToken: json['fcm_token'],
      preferences: json['preferences'],
      lastLoginAt: json['last_login_at'] != null 
          ? DateTime.parse(json['last_login_at']) 
          : null,
      createdAt: DateTime.parse(json['created_at']),
      updatedAt: DateTime.parse(json['updated_at']),
    );
  }

  Map<String, dynamic> toJson() {
    return {
      'id': id,
      'mobile': mobile,
      'email': email,
      'first_name': firstName,
      'last_name': lastName,
      'date_of_birth': dateOfBirth,
      'gender': gender,
      'is_verified': isVerified,
      'is_kyc_verified': isKycVerified,
      'is_active': isActive,
      'device_id': deviceId,
      'fcm_token': fcmToken,
      'preferences': preferences,
      'last_login_at': lastLoginAt?.toIso8601String(),
      'created_at': createdAt.toIso8601String(),
      'updated_at': updatedAt.toIso8601String(),
    };
  }

  UserModel copyWith({
    String? id,
    String? mobile,
    String? email,
    String? firstName,
    String? lastName,
    String? dateOfBirth,
    String? gender,
    bool? isVerified,
    bool? isKycVerified,
    bool? isActive,
    String? deviceId,
    String? fcmToken,
    Map<String, dynamic>? preferences,
    DateTime? lastLoginAt,
    DateTime? createdAt,
    DateTime? updatedAt,
  }) {
    return UserModel(
      id: id ?? this.id,
      mobile: mobile ?? this.mobile,
      email: email ?? this.email,
      firstName: firstName ?? this.firstName,
      lastName: lastName ?? this.lastName,
      dateOfBirth: dateOfBirth ?? this.dateOfBirth,
      gender: gender ?? this.gender,
      isVerified: isVerified ?? this.isVerified,
      isKycVerified: isKycVerified ?? this.isKycVerified,
      isActive: isActive ?? this.isActive,
      deviceId: deviceId ?? this.deviceId,
      fcmToken: fcmToken ?? this.fcmToken,
      preferences: preferences ?? this.preferences,
      lastLoginAt: lastLoginAt ?? this.lastLoginAt,
      createdAt: createdAt ?? this.createdAt,
      updatedAt: updatedAt ?? this.updatedAt,
    );
  }

  String get fullName => '$firstName $lastName';
  
  String get displayName => firstName.isNotEmpty ? firstName : mobile;
  
  bool get hasEmail => email != null && email!.isNotEmpty;
  
  bool get isProfileComplete => 
      firstName.isNotEmpty && 
      lastName.isNotEmpty && 
      dateOfBirth != null && 
      gender != null;
}
