import 'package:flutter/material.dart';
import '../../../../core/config/theme.dart';

class PaymentMethodCard extends StatelessWidget {
  final String selectedMethod;
  final Function(String) onMethodChanged;

  const PaymentMethodCard({
    super.key,
    required this.selectedMethod,
    required this.onMethodChanged,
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
            'Payment Method',
            style: AppTheme.heading4,
          ),
          const SizedBox(height: 16),
          
          _PaymentMethodOption(
            method: 'UPI',
            icon: Icons.phone_android,
            description: 'Pay using UPI apps',
            isSelected: selectedMethod == 'UPI',
            onTap: () => onMethodChanged('UPI'),
          ),
          
          const SizedBox(height: 12),
          
          _PaymentMethodOption(
            method: 'CARD',
            icon: Icons.credit_card,
            description: 'Credit/Debit Card',
            isSelected: selectedMethod == 'CARD',
            onTap: () => onMethodChanged('CARD'),
          ),
          
          const SizedBox(height: 12),
          
          _PaymentMethodOption(
            method: 'NETBANKING',
            icon: Icons.account_balance,
            description: 'Net Banking',
            isSelected: selectedMethod == 'NETBANKING',
            onTap: () => onMethodChanged('NETBANKING'),
          ),
          
          const SizedBox(height: 12),
          
          _PaymentMethodOption(
            method: 'WALLET',
            icon: Icons.wallet,
            description: 'Digital Wallets',
            isSelected: selectedMethod == 'WALLET',
            onTap: () => onMethodChanged('WALLET'),
          ),
        ],
      ),
    );
  }
}

class _PaymentMethodOption extends StatelessWidget {
  final String method;
  final IconData icon;
  final String description;
  final bool isSelected;
  final VoidCallback onTap;

  const _PaymentMethodOption({
    required this.method,
    required this.icon,
    required this.description,
    required this.isSelected,
    required this.onTap,
  });

  @override
  Widget build(BuildContext context) {
    return GestureDetector(
      onTap: onTap,
      child: Container(
        padding: const EdgeInsets.all(16),
        decoration: BoxDecoration(
          color: isSelected 
              ? AppTheme.primaryColor.withOpacity(0.1)
              : Colors.transparent,
          borderRadius: BorderRadius.circular(12),
          border: Border.all(
            color: isSelected 
                ? AppTheme.primaryColor
                : AppTheme.borderColor,
            width: isSelected ? 2 : 1,
          ),
        ),
        child: Row(
          children: [
            Container(
              width: 40,
              height: 40,
              decoration: BoxDecoration(
                color: isSelected 
                    ? AppTheme.primaryColor
                    : AppTheme.textSecondaryColor.withOpacity(0.1),
                borderRadius: BorderRadius.circular(8),
              ),
              child: Icon(
                icon,
                color: isSelected 
                    ? Colors.white
                    : AppTheme.textSecondaryColor,
                size: 20,
              ),
            ),
            const SizedBox(width: 16),
            Expanded(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(
                    method,
                    style: AppTheme.bodyMedium.copyWith(
                      fontWeight: FontWeight.w600,
                      color: isSelected 
                          ? AppTheme.primaryColor
                          : AppTheme.textPrimaryColor,
                    ),
                  ),
                  const SizedBox(height: 2),
                  Text(
                    description,
                    style: AppTheme.bodySmall.copyWith(
                      color: AppTheme.textSecondaryColor,
                    ),
                  ),
                ],
              ),
            ),
            if (isSelected)
              Icon(
                Icons.check_circle,
                color: AppTheme.primaryColor,
                size: 20,
              ),
          ],
        ),
      ),
    );
  }
}
