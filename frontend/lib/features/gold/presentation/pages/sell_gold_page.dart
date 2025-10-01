import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../../../../core/config/theme.dart';

class SellGoldPage extends ConsumerStatefulWidget {
  const SellGoldPage({super.key});

  @override
  ConsumerState<SellGoldPage> createState() => _SellGoldPageState();
}

class _SellGoldPageState extends ConsumerState<SellGoldPage> {
  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(
        title: const Text('Sell Gold'),
      ),
      body: const Center(
        child: Text(
          'Sell Gold Page\nComing Soon!',
          textAlign: TextAlign.center,
          style: AppTheme.heading3,
        ),
      ),
    );
  }
}
