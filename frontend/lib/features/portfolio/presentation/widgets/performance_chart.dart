import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:fl_chart/fl_chart.dart';
import '../../../../core/config/theme.dart';

class PerformanceChart extends ConsumerWidget {
  final List<Map<String, dynamic>> historicalData;
  final String chartType;

  const PerformanceChart({
    super.key,
    required this.historicalData,
    this.chartType = 'value',
  });

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    if (historicalData.isEmpty) {
      return Container(
        height: 200,
        decoration: BoxDecoration(
          color: AppTheme.cardColor,
          borderRadius: BorderRadius.circular(12),
        ),
        child: const Center(
          child: Text(
            'No data available',
            style: AppTheme.bodyMedium,
          ),
        ),
      );
    }

    return Container(
      height: 200,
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
            chartType == 'value' ? 'Portfolio Value' : 'Gold Price',
            style: AppTheme.heading4,
          ),
          const SizedBox(height: 16),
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
                  rightTitles: const AxisTitles(
                    sideTitles: SideTitles(showTitles: false),
                  ),
                  topTitles: const AxisTitles(
                    sideTitles: SideTitles(showTitles: false),
                  ),
                  bottomTitles: AxisTitles(
                    sideTitles: SideTitles(
                      showTitles: true,
                      reservedSize: 30,
                      interval: 1,
                      getTitlesWidget: (value, meta) {
                        if (value.toInt() % 7 == 0) {
                          return Text(
                            _formatDate(historicalData[value.toInt()]['timestamp']),
                            style: AppTheme.caption,
                          );
                        }
                        return const Text('');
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
                          '₹${value.toInt()}',
                          style: AppTheme.caption,
                        );
                      },
                    ),
                  ),
                ),
                borderData: FlBorderData(
                  show: true,
                  border: Border.all(
                    color: AppTheme.dividerColor,
                    width: 1,
                  ),
                ),
                minX: 0,
                maxX: (historicalData.length - 1).toDouble(),
                minY: _getMinValue(),
                maxY: _getMaxValue(),
                lineBarsData: [
                  LineChartBarData(
                    spots: _getSpots(),
                    isCurved: true,
                    color: AppTheme.primaryColor,
                    barWidth: 3,
                    isStrokeCapRound: true,
                    dotData: FlDotData(
                      show: false,
                    ),
                    belowBarData: BarAreaData(
                      show: true,
                      color: AppTheme.primaryColor.withOpacity(0.1),
                    ),
                  ),
                ],
              ),
            ),
          ),
        ],
      ),
    );
  }

  List<FlSpot> _getSpots() {
    return historicalData.asMap().entries.map((entry) {
      final index = entry.key;
      final data = entry.value;
      final value = chartType == 'value' 
          ? data['value']?.toDouble() ?? 0.0
          : data['spotPrice']?.toDouble() ?? 0.0;
      return FlSpot(index.toDouble(), value);
    }).toList();
  }

  double _getMinValue() {
    final values = historicalData.map((data) {
      return chartType == 'value' 
          ? data['value']?.toDouble() ?? 0.0
          : data['spotPrice']?.toDouble() ?? 0.0;
    }).toList();
    
    if (values.isEmpty) return 0.0;
    
    final min = values.reduce((a, b) => a < b ? a : b);
    return min * 0.95; // Add some padding
  }

  double _getMaxValue() {
    final values = historicalData.map((data) {
      return chartType == 'value' 
          ? data['value']?.toDouble() ?? 0.0
          : data['spotPrice']?.toDouble() ?? 0.0;
    }).toList();
    
    if (values.isEmpty) return 100.0;
    
    final max = values.reduce((a, b) => a > b ? a : b);
    return max * 1.05; // Add some padding
  }

  String _formatDate(dynamic timestamp) {
    if (timestamp == null) return '';
    
    final date = DateTime.parse(timestamp.toString());
    return '${date.day}/${date.month}';
  }
}
