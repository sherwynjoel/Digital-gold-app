import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import '../../../../core/config/app_config.dart';
import '../../../../core/config/theme.dart';
import '../../../../core/services/api_service.dart';
import '../widgets/gold_price_card.dart';
import '../widgets/amount_input_card.dart';
import '../widgets/payment_method_card.dart';

class BuyGoldPage extends ConsumerStatefulWidget {
  const BuyGoldPage({super.key});

  @override
  ConsumerState<BuyGoldPage> createState() => _BuyGoldPageState();
}

class _BuyGoldPageState extends ConsumerState<BuyGoldPage> {
  final _formKey = GlobalKey<FormState>();
  final _amountController = TextEditingController();
  
  double _currentBuyPrice = 65450.0;
  double _currentSellPrice = 64950.0;
  double _amount = 0.0;
  double _grams = 0.0;
  double _fees = 0.0;
  double _tax = 0.0;
  double _totalAmount = 0.0;
  String _selectedPaymentMethod = 'UPI';
  bool _isLoading = false;

  @override
  void initState() {
    super.initState();
    _loadGoldPrices();
    _amountController.addListener(_calculateAmount);
  }

  @override
  void dispose() {
    _amountController.dispose();
    super.dispose();
  }

  Future<void> _loadGoldPrices() async {
    setState(() {
      _isLoading = true;
    });

    try {
      final response = await ApiService.getGoldPrices();
      if (response.success) {
        setState(() {
          _currentBuyPrice = response.data['buyPrice']?.toDouble() ?? 65450.0;
          _currentSellPrice = response.data['sellPrice']?.toDouble() ?? 64950.0;
        });
      }
    } catch (e) {
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(
            content: Text('Failed to load gold prices: $e'),
            backgroundColor: AppTheme.errorColor,
          ),
        );
      }
    } finally {
      if (mounted) {
        setState(() {
          _isLoading = false;
        });
      }
    }
  }

  void _calculateAmount() {
    final amount = double.tryParse(_amountController.text) ?? 0.0;
    if (amount > 0) {
      setState(() {
        _amount = amount;
        _grams = amount / _currentBuyPrice;
        _fees = amount * (AppConfig.feesPercentage / 100);
        _tax = amount * (AppConfig.taxPercentage / 100);
        _totalAmount = amount + _fees + _tax;
      });
    } else {
      setState(() {
        _amount = 0.0;
        _grams = 0.0;
        _fees = 0.0;
        _tax = 0.0;
        _totalAmount = 0.0;
      });
    }
  }

  Future<void> _buyGold() async {
    if (!_formKey.currentState!.validate()) return;

    if (_amount < AppConfig.minInvestmentAmount) {
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(
          content: Text('Minimum investment amount is ₹${AppConfig.minInvestmentAmount}'),
          backgroundColor: AppTheme.errorColor,
        ),
      );
      return;
    }

    setState(() {
      _isLoading = true;
    });

    try {
      final response = await ApiService.buyGold({
        'amount': _amount,
        'paymentMethod': _selectedPaymentMethod,
      });

      if (response.success) {
        // Navigate to payment page or show success
        if (mounted) {
          ScaffoldMessenger.of(context).showSnackBar(
            const SnackBar(
              content: Text('Gold purchase initiated successfully'),
              backgroundColor: AppTheme.successColor,
            ),
          );
          context.pop();
        }
      } else {
        throw Exception(response.message);
      }
    } catch (e) {
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(
            content: Text('Failed to buy gold: $e'),
            backgroundColor: AppTheme.errorColor,
          ),
        );
      }
    } finally {
      if (mounted) {
        setState(() {
          _isLoading = false;
        });
      }
    }
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(
        title: const Text('Buy Gold'),
        leading: IconButton(
          icon: const Icon(Icons.arrow_back),
          onPressed: () => context.pop(),
        ),
      ),
      body: _isLoading && _currentBuyPrice == 65450.0
          ? const Center(child: CircularProgressIndicator())
          : SingleChildScrollView(
              padding: const EdgeInsets.all(AppConfig.defaultPadding),
              child: Form(
                key: _formKey,
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    // Gold Price Card
                    GoldPriceCard(
                      buyPrice: _currentBuyPrice,
                      sellPrice: _currentSellPrice,
                      onRefresh: _loadGoldPrices,
                    ),
                    
                    const SizedBox(height: 24),
                    
                    // Amount Input Card
                    AmountInputCard(
                      controller: _amountController,
                      amount: _amount,
                      grams: _grams,
                      fees: _fees,
                      tax: _tax,
                      totalAmount: _totalAmount,
                      pricePerGram: _currentBuyPrice,
                    ),
                    
                    const SizedBox(height: 24),
                    
                    // Payment Method Card
                    PaymentMethodCard(
                      selectedMethod: _selectedPaymentMethod,
                      onMethodChanged: (method) {
                        setState(() {
                          _selectedPaymentMethod = method;
                        });
                      },
                    ),
                    
                    const SizedBox(height: 32),
                    
                    // Buy Button
                    SizedBox(
                      width: double.infinity,
                      child: ElevatedButton(
                        onPressed: _amount > 0 ? _buyGold : null,
                        style: ElevatedButton.styleFrom(
                          backgroundColor: AppTheme.successColor,
                          padding: const EdgeInsets.symmetric(vertical: 16),
                        ),
                        child: _isLoading
                            ? const SizedBox(
                                width: 20,
                                height: 20,
                                child: CircularProgressIndicator(
                                  strokeWidth: 2,
                                  valueColor: AlwaysStoppedAnimation<Color>(Colors.white),
                                ),
                              )
                            : Text(
                                'Buy Gold for ₹${_totalAmount.toStringAsFixed(2)}',
                                style: AppTheme.button.copyWith(
                                  fontSize: 16,
                                ),
                              ),
                      ),
                    ),
                    
                    const SizedBox(height: 16),
                    
                    // Terms and Conditions
                    Container(
                      padding: const EdgeInsets.all(16),
                      decoration: BoxDecoration(
                        color: AppTheme.infoColor.withOpacity(0.1),
                        borderRadius: BorderRadius.circular(8),
                        border: Border.all(
                          color: AppTheme.infoColor.withOpacity(0.3),
                        ),
                      ),
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Row(
                            children: [
                              Icon(
                                Icons.info_outline,
                                color: AppTheme.infoColor,
                                size: 16,
                              ),
                              const SizedBox(width: 8),
                              Text(
                                'Important Information',
                                style: AppTheme.bodyMedium.copyWith(
                                  color: AppTheme.infoColor,
                                  fontWeight: FontWeight.w600,
                                ),
                              ),
                            ],
                          ),
                          const SizedBox(height: 8),
                          Text(
                            '• Gold is stored securely in certified vaults\n'
                            '• You can sell your gold anytime at current market rates\n'
                            '• Physical delivery available for orders above 1g\n'
                            '• All transactions are subject to applicable taxes',
                            style: AppTheme.bodySmall.copyWith(
                              color: AppTheme.infoColor,
                            ),
                          ),
                        ],
                      ),
                    ),
                  ],
                ),
              ),
            ),
    );
  }
}
