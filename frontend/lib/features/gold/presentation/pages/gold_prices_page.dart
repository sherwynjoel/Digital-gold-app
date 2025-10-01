import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../../../../core/config/theme.dart';

class GoldPricesPage extends ConsumerStatefulWidget {
  const GoldPricesPage({super.key});

  @override
  ConsumerState<GoldPricesPage> createState() => _GoldPricesPageState();
}

class _GoldPricesPageState extends ConsumerState<GoldPricesPage> {
  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(
        title: const Text('Gold Prices'),
      ),
      body: const Center(
        child: Text(
          'Gold Prices Page\nComing Soon!',
          textAlign: TextAlign.center,
          style: AppTheme.heading3,
        ),
      ),
    );
  }
}
