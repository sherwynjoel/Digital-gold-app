import 'package:flutter/material.dart';
import 'package:go_router/go_router.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../../features/auth/presentation/pages/login_page.dart';
import '../../features/auth/presentation/pages/register_page.dart';
import '../../features/auth/presentation/pages/otp_verification_page.dart';
import '../../features/auth/presentation/pages/setup_pin_page.dart';
import '../../features/home/presentation/pages/home_page.dart';
import '../../features/portfolio/presentation/pages/portfolio_page.dart';
import '../../features/transactions/presentation/pages/transactions_page.dart';
import '../../features/gold/presentation/pages/gold_prices_page.dart';
import '../../features/gold/presentation/pages/buy_gold_page.dart';
import '../../features/gold/presentation/pages/sell_gold_page.dart';
import '../../features/profile/presentation/pages/profile_page.dart';
import '../../features/kyc/presentation/pages/kyc_page.dart';
import '../../features/settings/presentation/pages/settings_page.dart';
import '../../core/services/storage_service.dart';

final appRouterProvider = Provider<GoRouter>((ref) {
  return GoRouter(
    initialLocation: '/login',
    redirect: (context, state) {
      final isLoggedIn = StorageService.isLoggedIn();
      final currentPath = state.uri.path;
      
      // If not logged in and not on auth pages, redirect to login
      if (!isLoggedIn && !currentPath.startsWith('/auth')) {
        return '/login';
      }
      
      // If logged in and on auth pages, redirect to home
      if (isLoggedIn && currentPath.startsWith('/auth')) {
        return '/home';
      }
      
      return null;
    },
    routes: [
      // Auth routes
      GoRoute(
        path: '/login',
        name: 'login',
        builder: (context, state) => const LoginPage(),
      ),
      GoRoute(
        path: '/register',
        name: 'register',
        builder: (context, state) => const RegisterPage(),
      ),
      GoRoute(
        path: '/otp-verification',
        name: 'otp-verification',
        builder: (context, state) {
          final mobile = state.uri.queryParameters['mobile'] ?? '';
          return OtpVerificationPage(mobile: mobile);
        },
      ),
      GoRoute(
        path: '/setup-pin',
        name: 'setup-pin',
        builder: (context, state) => const SetupPinPage(),
      ),
      
      // Main app routes
      ShellRoute(
        builder: (context, state, child) => MainShell(child: child),
        routes: [
          GoRoute(
            path: '/home',
            name: 'home',
            builder: (context, state) => const HomePage(),
          ),
          GoRoute(
            path: '/portfolio',
            name: 'portfolio',
            builder: (context, state) => const PortfolioPage(),
          ),
          GoRoute(
            path: '/transactions',
            name: 'transactions',
            builder: (context, state) => const TransactionsPage(),
          ),
          GoRoute(
            path: '/gold-prices',
            name: 'gold-prices',
            builder: (context, state) => const GoldPricesPage(),
          ),
          GoRoute(
            path: '/buy-gold',
            name: 'buy-gold',
            builder: (context, state) => const BuyGoldPage(),
          ),
          GoRoute(
            path: '/sell-gold',
            name: 'sell-gold',
            builder: (context, state) => const SellGoldPage(),
          ),
          GoRoute(
            path: '/profile',
            name: 'profile',
            builder: (context, state) => const ProfilePage(),
          ),
          GoRoute(
            path: '/kyc',
            name: 'kyc',
            builder: (context, state) => const KycPage(),
          ),
          GoRoute(
            path: '/settings',
            name: 'settings',
            builder: (context, state) => const SettingsPage(),
          ),
        ],
      ),
    ],
  );
});

class MainShell extends StatelessWidget {
  final Widget child;
  
  const MainShell({
    super.key,
    required this.child,
  });

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      body: child,
      bottomNavigationBar: BottomNavigationBar(
        type: BottomNavigationBarType.fixed,
        currentIndex: _getCurrentIndex(context),
        onTap: (index) => _onTabTapped(context, index),
        selectedItemColor: Theme.of(context).primaryColor,
        unselectedItemColor: Colors.grey,
        items: const [
          BottomNavigationBarItem(
            icon: Icon(Icons.home),
            label: 'Home',
          ),
          BottomNavigationBarItem(
            icon: Icon(Icons.account_balance_wallet),
            label: 'Portfolio',
          ),
          BottomNavigationBarItem(
            icon: Icon(Icons.history),
            label: 'Transactions',
          ),
          BottomNavigationBarItem(
            icon: Icon(Icons.trending_up),
            label: 'Prices',
          ),
          BottomNavigationBarItem(
            icon: Icon(Icons.person),
            label: 'Profile',
          ),
        ],
      ),
    );
  }

  int _getCurrentIndex(BuildContext context) {
    final location = GoRouterState.of(context).uri.path;
    switch (location) {
      case '/home':
        return 0;
      case '/portfolio':
        return 1;
      case '/transactions':
        return 2;
      case '/gold-prices':
        return 3;
      case '/profile':
      case '/kyc':
      case '/settings':
        return 4;
      default:
        return 0;
    }
  }

  void _onTabTapped(BuildContext context, int index) {
    switch (index) {
      case 0:
        context.go('/home');
        break;
      case 1:
        context.go('/portfolio');
        break;
      case 2:
        context.go('/transactions');
        break;
      case 3:
        context.go('/gold-prices');
        break;
      case 4:
        context.go('/profile');
        break;
    }
  }
}
