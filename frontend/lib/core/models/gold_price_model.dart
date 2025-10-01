class GoldPriceModel {
  final double spotPrice;
  final double buyPrice;
  final double sellPrice;
  final String currency;
  final String source;
  final DateTime timestamp;
  final DateTime lastUpdated;

  GoldPriceModel({
    required this.spotPrice,
    required this.buyPrice,
    required this.sellPrice,
    required this.currency,
    required this.source,
    required this.timestamp,
    required this.lastUpdated,
  });

  factory GoldPriceModel.fromJson(Map<String, dynamic> json) {
    return GoldPriceModel(
      spotPrice: (json['spotPrice'] ?? 0.0).toDouble(),
      buyPrice: (json['buyPrice'] ?? 0.0).toDouble(),
      sellPrice: (json['sellPrice'] ?? 0.0).toDouble(),
      currency: json['currency'] ?? 'INR',
      source: json['source'] ?? '',
      timestamp: DateTime.parse(json['timestamp']),
      lastUpdated: DateTime.parse(json['lastUpdated']),
    );
  }

  Map<String, dynamic> toJson() {
    return {
      'spotPrice': spotPrice,
      'buyPrice': buyPrice,
      'sellPrice': sellPrice,
      'currency': currency,
      'source': source,
      'timestamp': timestamp.toIso8601String(),
      'lastUpdated': lastUpdated.toIso8601String(),
    };
  }

  GoldPriceModel copyWith({
    double? spotPrice,
    double? buyPrice,
    double? sellPrice,
    String? currency,
    String? source,
    DateTime? timestamp,
    DateTime? lastUpdated,
  }) {
    return GoldPriceModel(
      spotPrice: spotPrice ?? this.spotPrice,
      buyPrice: buyPrice ?? this.buyPrice,
      sellPrice: sellPrice ?? this.sellPrice,
      currency: currency ?? this.currency,
      source: source ?? this.source,
      timestamp: timestamp ?? this.timestamp,
      lastUpdated: lastUpdated ?? this.lastUpdated,
    );
  }

  // Calculate spread percentage
  double get spreadPercentage {
    if (spotPrice == 0) return 0;
    return ((buyPrice - sellPrice) / spotPrice) * 100;
  }

  // Calculate price change from previous price
  double calculatePriceChange(GoldPriceModel previousPrice) {
    return spotPrice - previousPrice.spotPrice;
  }

  // Calculate percentage change from previous price
  double calculatePercentageChange(GoldPriceModel previousPrice) {
    if (previousPrice.spotPrice == 0) return 0;
    return ((spotPrice - previousPrice.spotPrice) / previousPrice.spotPrice) * 100;
  }

  // Format price for display
  String formatPrice(double price) {
    return '₹${price.toStringAsFixed(2)}';
  }

  // Get formatted spot price
  String get formattedSpotPrice => formatPrice(spotPrice);
  
  // Get formatted buy price
  String get formattedBuyPrice => formatPrice(buyPrice);
  
  // Get formatted sell price
  String get formattedSellPrice => formatPrice(sellPrice);
}

class HistoricalPriceModel {
  final double buyPrice;
  final double sellPrice;
  final double spotPrice;
  final DateTime timestamp;

  HistoricalPriceModel({
    required this.buyPrice,
    required this.sellPrice,
    required this.spotPrice,
    required this.timestamp,
  });

  factory HistoricalPriceModel.fromJson(Map<String, dynamic> json) {
    return HistoricalPriceModel(
      buyPrice: (json['buyPrice'] ?? 0.0).toDouble(),
      sellPrice: (json['sellPrice'] ?? 0.0).toDouble(),
      spotPrice: (json['spotPrice'] ?? 0.0).toDouble(),
      timestamp: DateTime.parse(json['timestamp']),
    );
  }

  Map<String, dynamic> toJson() {
    return {
      'buyPrice': buyPrice,
      'sellPrice': sellPrice,
      'spotPrice': spotPrice,
      'timestamp': timestamp.toIso8601String(),
    };
  }
}

class GoldCalculationModel {
  final double amount;
  final double grams;
  final double pricePerGram;
  final String priceType;
  final DateTime timestamp;

  GoldCalculationModel({
    required this.amount,
    required this.grams,
    required this.pricePerGram,
    required this.priceType,
    required this.timestamp,
  });

  factory GoldCalculationModel.fromJson(Map<String, dynamic> json) {
    return GoldCalculationModel(
      amount: (json['amount'] ?? 0.0).toDouble(),
      grams: (json['grams'] ?? 0.0).toDouble(),
      pricePerGram: (json['pricePerGram'] ?? 0.0).toDouble(),
      priceType: json['priceType'] ?? 'buy',
      timestamp: DateTime.parse(json['timestamp']),
    );
  }

  Map<String, dynamic> toJson() {
    return {
      'amount': amount,
      'grams': grams,
      'pricePerGram': pricePerGram,
      'priceType': priceType,
      'timestamp': timestamp.toIso8601String(),
    };
  }

  // Format amount for display
  String get formattedAmount => '₹${amount.toStringAsFixed(2)}';
  
  // Format grams for display
  String get formattedGrams => '${grams.toStringAsFixed(6)}g';
  
  // Format price per gram for display
  String get formattedPricePerGram => '₹${pricePerGram.toStringAsFixed(2)}/g';
}
