import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:fl_chart/fl_chart.dart';
import '../../../../core/config/theme.dart';
import '../../../../core/config/app_config.dart';

class AnalyticsDashboard extends ConsumerStatefulWidget {
  const AnalyticsDashboard({super.key});

  @override
  ConsumerState<AnalyticsDashboard> createState() => _AnalyticsDashboardState();
}

class _AnalyticsDashboardState extends ConsumerState<AnalyticsDashboard> {
  String _selectedTimeframe = '1M';
  String _selectedMetric = 'value';

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(
        title: const Text('Advanced Analytics'),
        actions: [
          IconButton(
            icon: const Icon(Icons.download),
            onPressed: _exportReport,
          ),
        ],
      ),
      body: SingleChildScrollView(
        padding: const EdgeInsets.all(AppConfig.defaultPadding),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            // Timeframe Selector
            _buildTimeframeSelector(),
            const SizedBox(height: 24),
            
            // Key Metrics Cards
            _buildKeyMetricsCards(),
            const SizedBox(height: 24),
            
            // Performance Chart
            _buildPerformanceChart(),
            const SizedBox(height: 24),
            
            // Asset Allocation
            _buildAssetAllocation(),
            const SizedBox(height: 24),
            
            // Investment Insights
            _buildInvestmentInsights(),
            const SizedBox(height: 24),
            
            // Risk Analysis
            _buildRiskAnalysis(),
            const SizedBox(height: 24),
            
            // Market Trends
            _buildMarketTrends(),
          ],
        ),
      ),
    );
  }

  Widget _buildTimeframeSelector() {
    return Container(
      padding: const EdgeInsets.all(16),
      decoration: BoxDecoration(
        color: AppTheme.cardColor,
        borderRadius: BorderRadius.circular(12),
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
            'Time Period',
            style: AppTheme.heading4,
          ),
          const SizedBox(height: 16),
          Row(
            children: [
              _TimeframeButton(
                label: '1W',
                isSelected: _selectedTimeframe == '1W',
                onTap: () => setState(() => _selectedTimeframe = '1W'),
              ),
              const SizedBox(width: 8),
              _TimeframeButton(
                label: '1M',
                isSelected: _selectedTimeframe == '1M',
                onTap: () => setState(() => _selectedTimeframe = '1M'),
              ),
              const SizedBox(width: 8),
              _TimeframeButton(
                label: '3M',
                isSelected: _selectedTimeframe == '3M',
                onTap: () => setState(() => _selectedTimeframe = '3M'),
              ),
              const SizedBox(width: 8),
              _TimeframeButton(
                label: '6M',
                isSelected: _selectedTimeframe == '6M',
                onTap: () => setState(() => _selectedTimeframe = '6M'),
              ),
              const SizedBox(width: 8),
              _TimeframeButton(
                label: '1Y',
                isSelected: _selectedTimeframe == '1Y',
                onTap: () => setState(() => _selectedTimeframe = '1Y'),
              ),
            ],
          ),
        ],
      ),
    );
  }

  Widget _buildKeyMetricsCards() {
    return GridView.count(
      shrinkWrap: true,
      physics: const NeverScrollableScrollPhysics(),
      crossAxisCount: 2,
      childAspectRatio: 1.5,
      crossAxisSpacing: 16,
      mainAxisSpacing: 16,
      children: [
        _MetricCard(
          title: 'Total Return',
          value: '+12.5%',
          change: '+2.3%',
          isPositive: true,
          icon: Icons.trending_up,
          color: AppTheme.successColor,
        ),
        _MetricCard(
          title: 'Volatility',
          value: '8.2%',
          change: '-0.5%',
          isPositive: true,
          icon: Icons.speed,
          color: AppTheme.warningColor,
        ),
        _MetricCard(
          title: 'Sharpe Ratio',
          value: '1.45',
          change: '+0.12',
          isPositive: true,
          icon: Icons.analytics,
          color: AppTheme.infoColor,
        ),
        _MetricCard(
          title: 'Max Drawdown',
          value: '-3.2%',
          change: '+0.8%',
          isPositive: true,
          icon: Icons.trending_down,
          color: AppTheme.errorColor,
        ),
      ],
    );
  }

  Widget _buildPerformanceChart() {
    return Container(
      height: 300,
      padding: const EdgeInsets.all(20),
      decoration: BoxDecoration(
        color: AppTheme.cardColor,
        borderRadius: BorderRadius.circular(12),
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
          Row(
            mainAxisAlignment: MainAxisAlignment.spaceBetween,
            children: [
              Text(
                'Portfolio Performance',
                style: AppTheme.heading4,
              ),
              Row(
                children: [
                  _MetricToggle(
                    label: 'Value',
                    isSelected: _selectedMetric == 'value',
                    onTap: () => setState(() => _selectedMetric = 'value'),
                  ),
                  const SizedBox(width: 8),
                  _MetricToggle(
                    label: 'Returns',
                    isSelected: _selectedMetric == 'returns',
                    onTap: () => setState(() => _selectedMetric = 'returns'),
                  ),
                ],
              ),
            ],
          ),
          const SizedBox(height: 20),
          Expanded(
            child: LineChart(
              LineChartData(
                gridData: FlGridData(
                  show: true,
                  drawVerticalLine: false,
                  horizontalInterval: 1,
                  getDrawingHorizontalLine: (value) {
                    return FlLine(
                      color: AppTheme.dividerColor,
                      strokeWidth: 1,
                    );
                  },
                ),
                titlesData: FlTitlesData(
                  show: true,
                  rightTitles: const AxisTitles(sideTitles: SideTitles(showTitles: false)),
                  topTitles: const AxisTitles(sideTitles: SideTitles(showTitles: false)),
                  bottomTitles: AxisTitles(
                    sideTitles: SideTitles(
                      showTitles: true,
                      reservedSize: 30,
                      interval: 1,
                      getTitlesWidget: (value, meta) {
                        return Text(
                          _getDateLabel(value.toInt()),
                          style: AppTheme.caption,
                        );
                      },
                    ),
                  ),
                  leftTitles: AxisTitles(
                    sideTitles: SideTitles(
                      showTitles: true,
                      interval: 1,
                      reservedSize: 40,
                      getTitlesWidget: (value, meta) {
                        return Text(
                          _selectedMetric == 'value' 
                              ? '₹${(value * 1000).toInt()}'
                              : '${value.toInt()}%',
                          style: AppTheme.caption,
                        );
                      },
                    ),
                  ),
                ),
                borderData: FlBorderData(
                  show: true,
                  border: Border.all(color: AppTheme.dividerColor, width: 1),
                ),
                minX: 0,
                maxX: 30,
                minY: 0,
                maxY: 20,
                lineBarsData: [
                  LineChartBarData(
                    spots: _getPerformanceSpots(),
                    isCurved: true,
                    color: AppTheme.primaryColor,
                    barWidth: 3,
                    isStrokeCapRound: true,
                    dotData: FlDotData(show: false),
                    belowBarData: BarAreaData(
                      show: true,
                      color: AppTheme.primaryColor.withOpacity(0.1),
                    ),
                  ),
                  LineChartBarData(
                    spots: _getBenchmarkSpots(),
                    isCurved: true,
                    color: AppTheme.textSecondaryColor,
                    barWidth: 2,
                    isStrokeCapRound: true,
                    dotData: FlDotData(show: false),
                  ),
                ],
              ),
            ),
          ),
          const SizedBox(height: 16),
          Row(
            children: [
              _LegendItem(
                color: AppTheme.primaryColor,
                label: 'Your Portfolio',
              ),
              const SizedBox(width: 16),
              _LegendItem(
                color: AppTheme.textSecondaryColor,
                label: 'Gold Benchmark',
              ),
            ],
          ),
        ],
      ),
    );
  }

  Widget _buildAssetAllocation() {
    return Container(
      height: 300,
      padding: const EdgeInsets.all(20),
      decoration: BoxDecoration(
        color: AppTheme.cardColor,
        borderRadius: BorderRadius.circular(12),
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
            'Asset Allocation',
            style: AppTheme.heading4,
          ),
          const SizedBox(height: 20),
          Expanded(
            child: Row(
              children: [
                Expanded(
                  flex: 2,
                  child: PieChart(
                    PieChartData(
                      sections: _getAssetAllocationSections(),
                      sectionsSpace: 2,
                      centerSpaceRadius: 60,
                    ),
                  ),
                ),
                const SizedBox(width: 20),
                Expanded(
                  flex: 1,
                  child: Column(
                    mainAxisAlignment: MainAxisAlignment.center,
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      _AllocationItem(
                        color: AppTheme.primaryColor,
                        label: 'Gold',
                        percentage: '75%',
                        value: '₹1,50,000',
                      ),
                      const SizedBox(height: 12),
                      _AllocationItem(
                        color: AppTheme.infoColor,
                        label: 'Silver',
                        percentage: '20%',
                        value: '₹40,000',
                      ),
                      const SizedBox(height: 12),
                      _AllocationItem(
                        color: AppTheme.warningColor,
                        label: 'Cash',
                        percentage: '5%',
                        value: '₹10,000',
                      ),
                    ],
                  ),
                ),
              ],
            ),
          ),
        ],
      ),
    );
  }

  Widget _buildInvestmentInsights() {
    return Container(
      padding: const EdgeInsets.all(20),
      decoration: BoxDecoration(
        color: AppTheme.cardColor,
        borderRadius: BorderRadius.circular(12),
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
            'Investment Insights',
            style: AppTheme.heading4,
          ),
          const SizedBox(height: 16),
          _InsightItem(
            icon: Icons.lightbulb,
            title: 'Best Buying Opportunity',
            description: 'Gold prices are 3.2% below 30-day average. Consider increasing allocation.',
            color: AppTheme.successColor,
          ),
          const SizedBox(height: 12),
          _InsightItem(
            icon: Icons.trending_up,
            title: 'Dollar Cost Averaging',
            description: 'Your SIP strategy has reduced average cost by ₹150 per gram.',
            color: AppTheme.infoColor,
          ),
          const SizedBox(height: 12),
          _InsightItem(
            icon: Icons.warning,
            title: 'Rebalancing Suggestion',
            description: 'Consider reducing gold allocation by 5% to maintain target allocation.',
            color: AppTheme.warningColor,
          ),
        ],
      ),
    );
  }

  Widget _buildRiskAnalysis() {
    return Container(
      padding: const EdgeInsets.all(20),
      decoration: BoxDecoration(
        color: AppTheme.cardColor,
        borderRadius: BorderRadius.circular(12),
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
            'Risk Analysis',
            style: AppTheme.heading4,
          ),
          const SizedBox(height: 16),
          Row(
            children: [
              Expanded(
                child: _RiskMetric(
                  title: 'Value at Risk (95%)',
                  value: '₹8,500',
                  description: 'Maximum expected loss',
                  color: AppTheme.errorColor,
                ),
              ),
              const SizedBox(width: 16),
              Expanded(
                child: _RiskMetric(
                  title: 'Beta',
                  value: '0.85',
                  description: 'Market sensitivity',
                  color: AppTheme.warningColor,
                ),
              ),
            ],
          ),
          const SizedBox(height: 16),
          Row(
            children: [
              Expanded(
                child: _RiskMetric(
                  title: 'Correlation',
                  value: '0.72',
                  description: 'With gold market',
                  color: AppTheme.infoColor,
                ),
              ),
              const SizedBox(width: 16),
              Expanded(
                child: _RiskMetric(
                  title: 'Risk Score',
                  value: 'Medium',
                  description: 'Overall risk level',
                  color: AppTheme.warningColor,
                ),
              ),
            ],
          ),
        ],
      ),
    );
  }

  Widget _buildMarketTrends() {
    return Container(
      padding: const EdgeInsets.all(20),
      decoration: BoxDecoration(
        color: AppTheme.cardColor,
        borderRadius: BorderRadius.circular(12),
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
            'Market Trends',
            style: AppTheme.heading4,
          ),
          const SizedBox(height: 16),
          _TrendItem(
            title: 'Gold Price Trend',
            trend: 'Bullish',
            change: '+2.3%',
            description: 'Strong support at ₹64,000 level',
            color: AppTheme.successColor,
          ),
          const SizedBox(height: 12),
          _TrendItem(
            title: 'USD/INR Impact',
            trend: 'Neutral',
            change: '+0.1%',
            description: 'Minimal impact on gold prices',
            color: AppTheme.infoColor,
          ),
          const SizedBox(height: 12),
          _TrendItem(
            title: 'Interest Rates',
            trend: 'Bearish',
            change: '-0.25%',
            description: 'Lower rates support gold prices',
            color: AppTheme.warningColor,
          ),
        ],
      ),
    );
  }

  List<FlSpot> _getPerformanceSpots() {
    return List.generate(31, (index) {
      return FlSpot(
        index.toDouble(),
        10 + (index * 0.3) + (index % 3 - 1) * 0.5,
      );
    });
  }

  List<FlSpot> _getBenchmarkSpots() {
    return List.generate(31, (index) {
      return FlSpot(
        index.toDouble(),
        10 + (index * 0.25),
      );
    });
  }

  List<PieChartSectionData> _getAssetAllocationSections() {
    return [
      PieChartSectionData(
        color: AppTheme.primaryColor,
        value: 75,
        title: '75%',
        radius: 60,
        titleStyle: AppTheme.bodySmall.copyWith(color: Colors.white),
      ),
      PieChartSectionData(
        color: AppTheme.infoColor,
        value: 20,
        title: '20%',
        radius: 60,
        titleStyle: AppTheme.bodySmall.copyWith(color: Colors.white),
      ),
      PieChartSectionData(
        color: AppTheme.warningColor,
        value: 5,
        title: '5%',
        radius: 60,
        titleStyle: AppTheme.bodySmall.copyWith(color: Colors.white),
      ),
    ];
  }

  String _getDateLabel(int index) {
    final now = DateTime.now();
    final date = now.subtract(Duration(days: 30 - index));
    return '${date.day}/${date.month}';
  }

  void _exportReport() {
    // TODO: Implement report export
    ScaffoldMessenger.of(context).showSnackBar(
      const SnackBar(
        content: Text('Exporting analytics report...'),
        backgroundColor: AppTheme.successColor,
      ),
    );
  }
}

class _TimeframeButton extends StatelessWidget {
  final String label;
  final bool isSelected;
  final VoidCallback onTap;

  const _TimeframeButton({
    required this.label,
    required this.isSelected,
    required this.onTap,
  });

  @override
  Widget build(BuildContext context) {
    return GestureDetector(
      onTap: onTap,
      child: Container(
        padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 8),
        decoration: BoxDecoration(
          color: isSelected ? AppTheme.primaryColor : AppTheme.cardColor,
          borderRadius: BorderRadius.circular(20),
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
        ),
      ),
    );
  }
}

class _MetricToggle extends StatelessWidget {
  final String label;
  final bool isSelected;
  final VoidCallback onTap;

  const _MetricToggle({
    required this.label,
    required this.isSelected,
    required this.onTap,
  });

  @override
  Widget build(BuildContext context) {
    return GestureDetector(
      onTap: onTap,
      child: Container(
        padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 6),
        decoration: BoxDecoration(
          color: isSelected ? AppTheme.primaryColor : Colors.transparent,
          borderRadius: BorderRadius.circular(16),
          border: Border.all(
            color: isSelected ? AppTheme.primaryColor : AppTheme.borderColor,
          ),
        ),
        child: Text(
          label,
          style: AppTheme.bodySmall.copyWith(
            color: isSelected ? Colors.white : AppTheme.textPrimaryColor,
            fontWeight: isSelected ? FontWeight.w600 : FontWeight.normal,
          ),
        ),
      ),
    );
  }
}

class _MetricCard extends StatelessWidget {
  final String title;
  final String value;
  final String change;
  final bool isPositive;
  final IconData icon;
  final Color color;

  const _MetricCard({
    required this.title,
    required this.value,
    required this.change,
    required this.isPositive,
    required this.icon,
    required this.color,
  });

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.all(16),
      decoration: BoxDecoration(
        color: AppTheme.cardColor,
        borderRadius: BorderRadius.circular(12),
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
          Row(
            mainAxisAlignment: MainAxisAlignment.spaceBetween,
            children: [
              Icon(icon, color: color, size: 20),
              Text(
                change,
                style: AppTheme.bodySmall.copyWith(
                  color: isPositive ? AppTheme.successColor : AppTheme.errorColor,
                  fontWeight: FontWeight.w600,
                ),
              ),
            ],
          ),
          const SizedBox(height: 8),
          Text(
            value,
            style: AppTheme.heading3.copyWith(color: color),
          ),
          const SizedBox(height: 4),
          Text(
            title,
            style: AppTheme.bodySmall.copyWith(
              color: AppTheme.textSecondaryColor,
            ),
          ),
        ],
      ),
    );
  }
}

class _LegendItem extends StatelessWidget {
  final Color color;
  final String label;

  const _LegendItem({
    required this.color,
    required this.label,
  });

  @override
  Widget build(BuildContext context) {
    return Row(
      children: [
        Container(
          width: 12,
          height: 12,
          decoration: BoxDecoration(
            color: color,
            shape: BoxShape.circle,
          ),
        ),
        const SizedBox(width: 8),
        Text(
          label,
          style: AppTheme.bodySmall,
        ),
      ],
    );
  }
}

class _AllocationItem extends StatelessWidget {
  final Color color;
  final String label;
  final String percentage;
  final String value;

  const _AllocationItem({
    required this.color,
    required this.label,
    required this.percentage,
    required this.value,
  });

  @override
  Widget build(BuildContext context) {
    return Row(
      children: [
        Container(
          width: 12,
          height: 12,
          decoration: BoxDecoration(
            color: color,
            shape: BoxShape.circle,
          ),
        ),
        const SizedBox(width: 8),
        Expanded(
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Text(
                label,
                style: AppTheme.bodyMedium.copyWith(
                  fontWeight: FontWeight.w600,
                ),
              ),
              Text(
                '$percentage • $value',
                style: AppTheme.bodySmall.copyWith(
                  color: AppTheme.textSecondaryColor,
                ),
              ),
            ],
          ),
        ),
      ],
    );
  }
}

class _InsightItem extends StatelessWidget {
  final IconData icon;
  final String title;
  final String description;
  final Color color;

  const _InsightItem({
    required this.icon,
    required this.title,
    required this.description,
    required this.color,
  });

  @override
  Widget build(BuildContext context) {
    return Row(
      children: [
        Container(
          width: 40,
          height: 40,
          decoration: BoxDecoration(
            color: color.withOpacity(0.1),
            borderRadius: BorderRadius.circular(8),
          ),
          child: Icon(icon, color: color, size: 20),
        ),
        const SizedBox(width: 12),
        Expanded(
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Text(
                title,
                style: AppTheme.bodyMedium.copyWith(
                  fontWeight: FontWeight.w600,
                ),
              ),
              const SizedBox(height: 4),
              Text(
                description,
                style: AppTheme.bodySmall.copyWith(
                  color: AppTheme.textSecondaryColor,
                ),
              ),
            ],
          ),
        ),
      ],
    );
  }
}

class _RiskMetric extends StatelessWidget {
  final String title;
  final String value;
  final String description;
  final Color color;

  const _RiskMetric({
    required this.title,
    required this.value,
    required this.description,
    required this.color,
  });

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.all(16),
      decoration: BoxDecoration(
        color: color.withOpacity(0.1),
        borderRadius: BorderRadius.circular(8),
        border: Border.all(color: color.withOpacity(0.3)),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Text(
            value,
            style: AppTheme.heading4.copyWith(color: color),
          ),
          const SizedBox(height: 4),
          Text(
            title,
            style: AppTheme.bodySmall.copyWith(
              fontWeight: FontWeight.w600,
            ),
          ),
          const SizedBox(height: 2),
          Text(
            description,
            style: AppTheme.caption.copyWith(
              color: AppTheme.textSecondaryColor,
            ),
          ),
        ],
      ),
    );
  }
}

class _TrendItem extends StatelessWidget {
  final String title;
  final String trend;
  final String change;
  final String description;
  final Color color;

  const _TrendItem({
    required this.title,
    required this.trend,
    required this.change,
    required this.description,
    required this.color,
  });

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.all(16),
      decoration: BoxDecoration(
        color: color.withOpacity(0.1),
        borderRadius: BorderRadius.circular(8),
        border: Border.all(color: color.withOpacity(0.3)),
      ),
      child: Row(
        children: [
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(
                  title,
                  style: AppTheme.bodyMedium.copyWith(
                    fontWeight: FontWeight.w600,
                  ),
                ),
                const SizedBox(height: 4),
                Text(
                  description,
                  style: AppTheme.bodySmall.copyWith(
                    color: AppTheme.textSecondaryColor,
                  ),
                ),
              ],
            ),
          ),
          Column(
            crossAxisAlignment: CrossAxisAlignment.end,
            children: [
              Text(
                trend,
                style: AppTheme.bodyMedium.copyWith(
                  color: color,
                  fontWeight: FontWeight.w600,
                ),
              ),
              const SizedBox(height: 2),
              Text(
                change,
                style: AppTheme.bodySmall.copyWith(
                  color: color,
                ),
              ),
            ],
          ),
        ],
      ),
    );
  }
}
