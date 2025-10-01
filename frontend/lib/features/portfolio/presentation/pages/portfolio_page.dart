import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import '../../../../core/config/app_config.dart';
import '../../../../core/config/theme.dart';
import '../../../../core/models/transaction_model.dart';
import '../widgets/portfolio_summary_card.dart';
import '../widgets/performance_chart.dart';
import '../widgets/transaction_history_card.dart';

class PortfolioPage extends ConsumerStatefulWidget {
  const PortfolioPage({super.key});

  @override
  ConsumerState<PortfolioPage> createState() => _PortfolioPageState();
}

class _PortfolioPageState extends ConsumerState<PortfolioPage> {
  String _selectedChartType = 'value';
  bool _isLoading = true;

  // Mock data - replace with actual data from API
  final Map<String, dynamic> _portfolioData = {
    'totalGrams': 0.0,
    'currentValue': 0.0,
    'totalInvested': 0.0,
    'unrealizedPnl': 0.0,
    'realizedPnl': 0.0,
  };

  final List<Map<String, dynamic>> _historicalData = [];
  final List<TransactionModel> _transactions = [];

  @override
  void initState() {
    super.initState();
    _loadPortfolioData();
  }

  Future<void> _loadPortfolioData() async {
    setState(() {
      _isLoading = true;
    });

    try {
      // TODO: Load actual data from API
      await Future.delayed(const Duration(seconds: 1));
      
      // Mock data for demonstration
      setState(() {
        _portfolioData['totalGrams'] = 2.5;
        _portfolioData['currentValue'] = 162500.0;
        _portfolioData['totalInvested'] = 150000.0;
        _portfolioData['unrealizedPnl'] = 12500.0;
        _portfolioData['realizedPnl'] = 0.0;
        
        _historicalData.addAll([
          {
            'timestamp': DateTime.now().subtract(const Duration(days: 30)).toIso8601String(),
            'value': 140000.0,
            'spotPrice': 56000.0,
          },
          {
            'timestamp': DateTime.now().subtract(const Duration(days: 25)).toIso8601String(),
            'value': 145000.0,
            'spotPrice': 58000.0,
          },
          {
            'timestamp': DateTime.now().subtract(const Duration(days: 20)).toIso8601String(),
            'value': 150000.0,
            'spotPrice': 60000.0,
          },
          {
            'timestamp': DateTime.now().subtract(const Duration(days: 15)).toIso8601String(),
            'value': 155000.0,
            'spotPrice': 62000.0,
          },
          {
            'timestamp': DateTime.now().subtract(const Duration(days: 10)).toIso8601String(),
            'value': 158000.0,
            'spotPrice': 63200.0,
          },
          {
            'timestamp': DateTime.now().subtract(const Duration(days: 5)).toIso8601String(),
            'value': 160000.0,
            'spotPrice': 64000.0,
          },
          {
            'timestamp': DateTime.now().toIso8601String(),
            'value': 162500.0,
            'spotPrice': 65000.0,
          },
        ]);
      });
    } catch (e) {
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(
            content: Text('Failed to load portfolio data: $e'),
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
        title: const Text('Portfolio'),
        actions: [
          IconButton(
            icon: const Icon(Icons.refresh),
            onPressed: _loadPortfolioData,
          ),
        ],
      ),
      body: _isLoading
          ? const Center(
              child: CircularProgressIndicator(),
            )
          : RefreshIndicator(
              onRefresh: _loadPortfolioData,
              child: SingleChildScrollView(
                padding: const EdgeInsets.all(AppConfig.defaultPadding),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    // Portfolio Summary Card
                    PortfolioSummaryCard(
                      totalGrams: _portfolioData['totalGrams'],
                      currentValue: _portfolioData['currentValue'],
                      totalInvested: _portfolioData['totalInvested'],
                      unrealizedPnl: _portfolioData['unrealizedPnl'],
                      realizedPnl: _portfolioData['realizedPnl'],
                    ),
                    
                    const SizedBox(height: 24),
                    
                    // Performance Chart
                    PerformanceChart(
                      historicalData: _historicalData,
                      chartType: _selectedChartType,
                    ),
                    
                    const SizedBox(height: 16),
                    
                    // Chart Type Selector
                    Row(
                      children: [
                        Expanded(
                          child: _ChartTypeButton(
                            label: 'Portfolio Value',
                            isSelected: _selectedChartType == 'value',
                            onTap: () {
                              setState(() {
                                _selectedChartType = 'value';
                              });
                            },
                          ),
                        ),
                        const SizedBox(width: 12),
                        Expanded(
                          child: _ChartTypeButton(
                            label: 'Gold Price',
                            isSelected: _selectedChartType == 'price',
                            onTap: () {
                              setState(() {
                                _selectedChartType = 'price';
                              });
                            },
                          ),
                        ),
                      ],
                    ),
                    
                    const SizedBox(height: 24),
                    
                    // Quick Actions
                    Text(
                      'Quick Actions',
                      style: AppTheme.heading4,
                    ),
                    const SizedBox(height: 16),
                    
                    Row(
                      children: [
                        Expanded(
                          child: _QuickActionButton(
                            icon: Icons.add,
                            label: 'Buy Gold',
                            color: AppTheme.successColor,
                            onTap: () => context.go('/buy-gold'),
                          ),
                        ),
                        const SizedBox(width: 12),
                        Expanded(
                          child: _QuickActionButton(
                            icon: Icons.remove,
                            label: 'Sell Gold',
                            color: AppTheme.warningColor,
                            onTap: () => context.go('/sell-gold'),
                          ),
                        ),
                        const SizedBox(width: 12),
                        Expanded(
                          child: _QuickActionButton(
                            icon: Icons.repeat,
                            label: 'SIP',
                            color: AppTheme.infoColor,
                            onTap: () {
                              // TODO: Navigate to SIP page
                            },
                          ),
                        ),
                      ],
                    ),
                    
                    const SizedBox(height: 24),
                    
                    // Transaction History
                    TransactionHistoryCard(
                      transactions: _transactions,
                    ),
                  ],
                ),
              ),
            ),
    );
  }
}

class _ChartTypeButton extends StatelessWidget {
  final String label;
  final bool isSelected;
  final VoidCallback onTap;

  const _ChartTypeButton({
    required this.label,
    required this.isSelected,
    required this.onTap,
  });

  @override
  Widget build(BuildContext context) {
    return GestureDetector(
      onTap: onTap,
      child: Container(
        padding: const EdgeInsets.symmetric(vertical: 12, horizontal: 16),
        decoration: BoxDecoration(
          color: isSelected ? AppTheme.primaryColor : AppTheme.cardColor,
          borderRadius: BorderRadius.circular(8),
          border: Border.all(
            color: isSelected ? AppTheme.primaryColor : AppTheme.borderColor,
          ),
        ),
        child: Text(
          label,
          style: AppTheme.bodyMedium.copyWith(
            color: isSelected ? Colors.white : AppTheme.textPrimaryColor,
            fontWeight: isSelected ? FontWeight.w600 : FontWeight.normal,
          ),
          textAlign: TextAlign.center,
        ),
      ),
    );
  }
}

class _QuickActionButton extends StatelessWidget {
  final IconData icon;
  final String label;
  final Color color;
  final VoidCallback onTap;

  const _QuickActionButton({
    required this.icon,
    required this.label,
    required this.color,
    required this.onTap,
  });

  @override
  Widget build(BuildContext context) {
    return GestureDetector(
      onTap: onTap,
      child: Container(
        padding: const EdgeInsets.all(16),
        decoration: BoxDecoration(
          color: color.withOpacity(0.1),
          borderRadius: BorderRadius.circular(12),
          border: Border.all(
            color: color.withOpacity(0.3),
          ),
        ),
        child: Column(
          children: [
            Icon(
              icon,
              color: color,
              size: 24,
            ),
            const SizedBox(height: 8),
            Text(
              label,
              style: AppTheme.bodySmall.copyWith(
                color: color,
                fontWeight: FontWeight.w600,
              ),
              textAlign: TextAlign.center,
            ),
          ],
        ),
      ),
    );
  }
}
