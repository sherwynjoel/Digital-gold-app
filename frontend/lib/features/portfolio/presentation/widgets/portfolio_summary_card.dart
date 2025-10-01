import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../../../../core/config/theme.dart';

class PortfolioSummaryCard extends ConsumerWidget {
  final double totalGrams;
  final double currentValue;
  final double totalInvested;
  final double unrealizedPnl;
  final double realizedPnl;

  const PortfolioSummaryCard({
    super.key,
    required this.totalGrams,
    required this.currentValue,
    required this.totalInvested,
    required this.unrealizedPnl,
    required this.realizedPnl,
  });

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final totalPnl = unrealizedPnl + realizedPnl;
    final pnlPercentage = totalInvested > 0 ? (totalPnl / totalInvested) * 100 : 0.0;

    return Container(
      padding: const EdgeInsets.all(20),
      decoration: BoxDecoration(
        gradient: LinearGradient(
          colors: [
            AppTheme.primaryColor,
            AppTheme.primaryDarkColor,
          ],
          begin: Alignment.topLeft,
          end: Alignment.bottomRight,
        ),
        borderRadius: BorderRadius.circular(16),
        boxShadow: [
          BoxShadow(
            color: AppTheme.primaryColor.withOpacity(0.3),
            blurRadius: 10,
            offset: const Offset(0, 4),
          ),
        ],
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            mainAxisAlignment: MainAxisAlignment.spaceBetween,
            children: [
              Text(
                'Portfolio Value',
                style: AppTheme.bodyLarge.copyWith(
                  color: Colors.white.withOpacity(0.9),
                ),
              ),
              Container(
                padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 4),
                decoration: BoxDecoration(
                  color: Colors.white.withOpacity(0.2),
                  borderRadius: BorderRadius.circular(12),
                ),
                child: Text(
                  '${pnlPercentage >= 0 ? '+' : ''}${pnlPercentage.toStringAsFixed(2)}%',
                  style: AppTheme.bodySmall.copyWith(
                    color: Colors.white,
                    fontWeight: FontWeight.w600,
                  ),
                ),
              ),
            ],
          ),
          const SizedBox(height: 8),
          Text(
            '₹${currentValue.toStringAsFixed(2)}',
            style: AppTheme.heading1.copyWith(
              color: Colors.white,
              fontSize: 32,
            ),
          ),
          const SizedBox(height: 16),
          Row(
            children: [
              Expanded(
                child: _PortfolioMetric(
                  label: 'Gold Holdings',
                  value: '${totalGrams.toStringAsFixed(6)}g',
                  icon: Icons.diamond,
                ),
              ),
              const SizedBox(width: 16),
              Expanded(
                child: _PortfolioMetric(
                  label: 'Total Invested',
                  value: '₹${totalInvested.toStringAsFixed(2)}',
                  icon: Icons.trending_up,
                ),
              ),
            ],
          ),
          const SizedBox(height: 12),
          Row(
            children: [
              Expanded(
                child: _PortfolioMetric(
                  label: 'Unrealized P&L',
                  value: '₹${unrealizedPnl.toStringAsFixed(2)}',
                  icon: Icons.trending_up,
                  isPositive: unrealizedPnl >= 0,
                ),
              ),
              const SizedBox(width: 16),
              Expanded(
                child: _PortfolioMetric(
                  label: 'Realized P&L',
                  value: '₹${realizedPnl.toStringAsFixed(2)}',
                  icon: Icons.check_circle,
                  isPositive: realizedPnl >= 0,
                ),
              ),
            ],
          ),
        ],
      ),
    );
  }
}

class _PortfolioMetric extends StatelessWidget {
  final String label;
  final String value;
  final IconData icon;
  final bool isPositive;

  const _PortfolioMetric({
    required this.label,
    required this.value,
    required this.icon,
    this.isPositive = true,
  });

  @override
  Widget build(BuildContext context) {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Row(
          children: [
            Icon(
              icon,
              color: Colors.white.withOpacity(0.8),
              size: 16,
            ),
            const SizedBox(width: 4),
            Text(
              label,
              style: AppTheme.bodySmall.copyWith(
                color: Colors.white.withOpacity(0.8),
              ),
            ),
          ],
        ),
        const SizedBox(height: 4),
        Text(
          value,
          style: AppTheme.bodyMedium.copyWith(
            color: Colors.white,
            fontWeight: FontWeight.w600,
          ),
        ),
      ],
    );
  }
}
