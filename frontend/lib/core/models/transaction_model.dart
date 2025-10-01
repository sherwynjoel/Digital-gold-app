enum TransactionType {
  buy,
  sell,
  sip,
  redemption,
  refund,
}

enum TransactionStatus {
  pending,
  processing,
  completed,
  failed,
  cancelled,
}

class TransactionModel {
  final String id;
  final String userId;
  final TransactionType type;
  final TransactionStatus status;
  final double amount;
  final double? grams;
  final double? pricePerGram;
  final double? totalPrice;
  final double fees;
  final double tax;
  final String? paymentMethod;
  final String? paymentId;
  final String? razorpayOrderId;
  final String? razorpayPaymentId;
  final String? razorpaySignature;
  final String? notes;
  final Map<String, dynamic>? metadata;
  final DateTime? processedAt;
  final DateTime createdAt;
  final DateTime updatedAt;

  TransactionModel({
    required this.id,
    required this.userId,
    required this.type,
    required this.status,
    required this.amount,
    this.grams,
    this.pricePerGram,
    this.totalPrice,
    required this.fees,
    required this.tax,
    this.paymentMethod,
    this.paymentId,
    this.razorpayOrderId,
    this.razorpayPaymentId,
    this.razorpaySignature,
    this.notes,
    this.metadata,
    this.processedAt,
    required this.createdAt,
    required this.updatedAt,
  });

  factory TransactionModel.fromJson(Map<String, dynamic> json) {
    return TransactionModel(
      id: json['id'] ?? '',
      userId: json['user_id'] ?? '',
      type: TransactionType.values.firstWhere(
        (e) => e.name == json['type'],
        orElse: () => TransactionType.buy,
      ),
      status: TransactionStatus.values.firstWhere(
        (e) => e.name == json['status'],
        orElse: () => TransactionStatus.pending,
      ),
      amount: (json['amount'] ?? 0.0).toDouble(),
      grams: json['grams']?.toDouble(),
      pricePerGram: json['price_per_gram']?.toDouble(),
      totalPrice: json['total_price']?.toDouble(),
      fees: (json['fees'] ?? 0.0).toDouble(),
      tax: (json['tax'] ?? 0.0).toDouble(),
      paymentMethod: json['payment_method'],
      paymentId: json['payment_id'],
      razorpayOrderId: json['razorpay_order_id'],
      razorpayPaymentId: json['razorpay_payment_id'],
      razorpaySignature: json['razorpay_signature'],
      notes: json['notes'],
      metadata: json['metadata'],
      processedAt: json['processed_at'] != null 
          ? DateTime.parse(json['processed_at']) 
          : null,
      createdAt: DateTime.parse(json['created_at']),
      updatedAt: DateTime.parse(json['updated_at']),
    );
  }

  Map<String, dynamic> toJson() {
    return {
      'id': id,
      'user_id': userId,
      'type': type.name,
      'status': status.name,
      'amount': amount,
      'grams': grams,
      'price_per_gram': pricePerGram,
      'total_price': totalPrice,
      'fees': fees,
      'tax': tax,
      'payment_method': paymentMethod,
      'payment_id': paymentId,
      'razorpay_order_id': razorpayOrderId,
      'razorpay_payment_id': razorpayPaymentId,
      'razorpay_signature': razorpaySignature,
      'notes': notes,
      'metadata': metadata,
      'processed_at': processedAt?.toIso8601String(),
      'created_at': createdAt.toIso8601String(),
      'updated_at': updatedAt.toIso8601String(),
    };
  }

  TransactionModel copyWith({
    String? id,
    String? userId,
    TransactionType? type,
    TransactionStatus? status,
    double? amount,
    double? grams,
    double? pricePerGram,
    double? totalPrice,
    double? fees,
    double? tax,
    String? paymentMethod,
    String? paymentId,
    String? razorpayOrderId,
    String? razorpayPaymentId,
    String? razorpaySignature,
    String? notes,
    Map<String, dynamic>? metadata,
    DateTime? processedAt,
    DateTime? createdAt,
    DateTime? updatedAt,
  }) {
    return TransactionModel(
      id: id ?? this.id,
      userId: userId ?? this.userId,
      type: type ?? this.type,
      status: status ?? this.status,
      amount: amount ?? this.amount,
      grams: grams ?? this.grams,
      pricePerGram: pricePerGram ?? this.pricePerGram,
      totalPrice: totalPrice ?? this.totalPrice,
      fees: fees ?? this.fees,
      tax: tax ?? this.tax,
      paymentMethod: paymentMethod ?? this.paymentMethod,
      paymentId: paymentId ?? this.paymentId,
      razorpayOrderId: razorpayOrderId ?? this.razorpayOrderId,
      razorpayPaymentId: razorpayPaymentId ?? this.razorpayPaymentId,
      razorpaySignature: razorpaySignature ?? this.razorpaySignature,
      notes: notes ?? this.notes,
      metadata: metadata ?? this.metadata,
      processedAt: processedAt ?? this.processedAt,
      createdAt: createdAt ?? this.createdAt,
      updatedAt: updatedAt ?? this.updatedAt,
    );
  }

  // Format amount for display
  String get formattedAmount => '₹${amount.toStringAsFixed(2)}';
  
  // Format grams for display
  String get formattedGrams => grams != null ? '${grams!.toStringAsFixed(6)}g' : '';
  
  // Format price per gram for display
  String get formattedPricePerGram => pricePerGram != null ? '₹${pricePerGram!.toStringAsFixed(2)}/g' : '';
  
  // Get display title
  String get displayTitle {
    switch (type) {
      case TransactionType.buy:
        return 'Gold Purchase';
      case TransactionType.sell:
        return 'Gold Sale';
      case TransactionType.sip:
        return 'SIP Investment';
      case TransactionType.redemption:
        return 'Physical Redemption';
      case TransactionType.refund:
        return 'Refund';
    }
  }
  
  // Get status display text
  String get statusText {
    switch (status) {
      case TransactionStatus.pending:
        return 'Pending';
      case TransactionStatus.processing:
        return 'Processing';
      case TransactionStatus.completed:
        return 'Completed';
      case TransactionStatus.failed:
        return 'Failed';
      case TransactionStatus.cancelled:
        return 'Cancelled';
    }
  }
  
  // Check if transaction is successful
  bool get isSuccessful => status == TransactionStatus.completed;
  
  // Check if transaction is pending
  bool get isPending => status == TransactionStatus.pending || status == TransactionStatus.processing;
  
  // Check if transaction can be cancelled
  bool get canBeCancelled => status == TransactionStatus.pending;
}

class TransactionSummaryModel {
  final List<TransactionModel> transactions;
  final int total;
  final int limit;
  final int offset;

  TransactionSummaryModel({
    required this.transactions,
    required this.total,
    required this.limit,
    required this.offset,
  });

  factory TransactionSummaryModel.fromJson(Map<String, dynamic> json) {
    return TransactionSummaryModel(
      transactions: (json['transactions'] as List<dynamic>?)
          ?.map((e) => TransactionModel.fromJson(e))
          .toList() ?? [],
      total: json['total'] ?? 0,
      limit: json['limit'] ?? 20,
      offset: json['offset'] ?? 0,
    );
  }

  Map<String, dynamic> toJson() {
    return {
      'transactions': transactions.map((e) => e.toJson()).toList(),
      'total': total,
      'limit': limit,
      'offset': offset,
    };
  }
}
