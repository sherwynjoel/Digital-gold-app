import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import '../../../../core/config/app_config.dart';
import '../../../../core/config/theme.dart';

class AmountInputCard extends StatelessWidget {
  final TextEditingController controller;
  final double amount;
  final double grams;
  final double fees;
  final double tax;
  final double totalAmount;
  final double pricePerGram;

  const AmountInputCard({
    super.key,
    required this.controller,
    required this.amount,
    required this.grams,
    required this.fees,
    required this.tax,
    required this.totalAmount,
    required this.pricePerGram,
  });

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.all(20),
      decoration: BoxDecoration(
        color: AppTheme.cardColor,
        borderRadius: BorderRadius.circular(16),
        boxShadow: [
          BoxShadow(
            color: Colors.black.withOpacity(0.05),
            blurRadius: 10,
            offset: const Offset(0, 2),
          ),
        ],
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Text(
            'Investment Amount',
            style: AppTheme.heading4,
          ),
          const SizedBox(height: 16),
          
          // Amount Input
          TextFormField(
            controller: controller,
            keyboardType: const TextInputType.numberWithOptions(decimal: true),
            inputFormatters: [
              FilteringTextInputFormatter.allow(RegExp(r'^\d+\.?\d{0,2}')),
            ],
            decoration: InputDecoration(
              hintText: 'Enter amount to invest',
              prefixText: '₹ ',
              prefixStyle: AppTheme.heading3.copyWith(
                color: AppTheme.textPrimaryColor,
              ),
              suffixText: amount > 0 ? '≈ ${grams.toStringAsFixed(6)}g' : null,
              suffixStyle: AppTheme.bodyMedium.copyWith(
                color: AppTheme.textSecondaryColor,
              ),
            ),
            style: AppTheme.heading3,
            validator: (value) {
              if (value == null || value.isEmpty) {
                return 'Please enter an amount';
              }
              final amount = double.tryParse(value);
              if (amount == null || amount <= 0) {
                return 'Please enter a valid amount';
              }
              if (amount < AppConfig.minInvestmentAmount) {
                return 'Minimum amount is ₹${AppConfig.minInvestmentAmount}';
              }
              if (amount > AppConfig.maxInvestmentAmount) {
                return 'Maximum amount is ₹${AppConfig.maxInvestmentAmount}';
              }
              return null;
            },
          ),
          
          const SizedBox(height: 16),
          
          // Quick Amount Buttons
          Text(
            'Quick Select',
            style: AppTheme.bodyMedium.copyWith(
              fontWeight: FontWeight.w500,
            ),
          ),
          const SizedBox(height: 8),
          Wrap(
            spacing: 8,
            runSpacing: 8,
            children: [
              _QuickAmountButton(
                amount: 1000,
                onTap: () => _setAmount(1000),
              ),
              _QuickAmountButton(
                amount: 5000,
                onTap: () => _setAmount(5000),
              ),
              _QuickAmountButton(
                amount: 10000,
                onTap: () => _setAmount(10000),
              ),
              _QuickAmountButton(
                amount: 25000,
                onTap: () => _setAmount(25000),
              ),
              _QuickAmountButton(
                amount: 50000,
                onTap: () => _setAmount(50000),
              ),
              _QuickAmountButton(
                amount: 100000,
                onTap: () => _setAmount(100000),
              ),
            ],
          ),
          
          if (amount > 0) ...[
            const SizedBox(height: 20),
            const Divider(),
            const SizedBox(height: 16),
            
            // Calculation Breakdown
            Text(
              'Calculation Breakdown',
              style: AppTheme.bodyMedium.copyWith(
                fontWeight: FontWeight.w600,
              ),
            ),
            const SizedBox(height: 12),
            
            _CalculationRow(
              label: 'Investment Amount',
              value: '₹${amount.toStringAsFixed(2)}',
            ),
            _CalculationRow(
              label: 'Gold Price (per gram)',
              value: '₹${pricePerGram.toStringAsFixed(2)}',
            ),
            _CalculationRow(
              label: 'Gold Quantity',
              value: '${grams.toStringAsFixed(6)}g',
            ),
            _CalculationRow(
              label: 'Fees (${AppConfig.feesPercentage}%)',
              value: '₹${fees.toStringAsFixed(2)}',
            ),
            _CalculationRow(
              label: 'Tax (${AppConfig.taxPercentage}%)',
              value: '₹${tax.toStringAsFixed(2)}',
            ),
            const Divider(),
            _CalculationRow(
              label: 'Total Amount',
              value: '₹${totalAmount.toStringAsFixed(2)}',
              isTotal: true,
            ),
          ],
        ],
      ),
    );
  }

  void _setAmount(double amount) {
    controller.text = amount.toStringAsFixed(0);
  }
}

class _QuickAmountButton extends StatelessWidget {
  final double amount;
  final VoidCallback onTap;

  const _QuickAmountButton({
    required this.amount,
    required this.onTap,
  });

  @override
  Widget build(BuildContext context) {
    return GestureDetector(
      onTap: onTap,
      child: Container(
        padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 8),
        decoration: BoxDecoration(
          color: AppTheme.primaryColor.withOpacity(0.1),
          borderRadius: BorderRadius.circular(8),
          border: Border.all(
            color: AppTheme.primaryColor.withOpacity(0.3),
          ),
        ),
        child: Text(
          '₹${amount.toStringAsFixed(0)}',
          style: AppTheme.bodySmall.copyWith(
            color: AppTheme.primaryColor,
            fontWeight: FontWeight.w600,
          ),
        ),
      ),
    );
  }
}

class _CalculationRow extends StatelessWidget {
  final String label;
  final String value;
  final bool isTotal;

  const _CalculationRow({
    required this.label,
    required this.value,
    this.isTotal = false,
  });

  @override
  Widget build(BuildContext context) {
    return Padding(
      padding: const EdgeInsets.symmetric(vertical: 4),
      child: Row(
        mainAxisAlignment: MainAxisAlignment.spaceBetween,
        children: [
          Text(
            label,
            style: AppTheme.bodyMedium.copyWith(
              color: isTotal ? AppTheme.textPrimaryColor : AppTheme.textSecondaryColor,
              fontWeight: isTotal ? FontWeight.w600 : FontWeight.normal,
            ),
          ),
          Text(
            value,
            style: AppTheme.bodyMedium.copyWith(
              color: isTotal ? AppTheme.primaryColor : AppTheme.textPrimaryColor,
              fontWeight: isTotal ? FontWeight.w600 : FontWeight.normal,
            ),
          ),
        ],
      ),
    );
  }
}
