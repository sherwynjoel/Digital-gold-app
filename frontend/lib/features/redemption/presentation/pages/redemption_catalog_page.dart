import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../../../../core/config/theme.dart';
import '../../../../core/config/app_config.dart';
import '../widgets/product_card.dart';
import '../widgets/category_filter.dart';
import '../widgets/price_filter.dart';
import '../widgets/search_bar.dart' as custom;

class RedemptionCatalogPage extends ConsumerStatefulWidget {
  const RedemptionCatalogPage({super.key});

  @override
  ConsumerState<RedemptionCatalogPage> createState() => _RedemptionCatalogPageState();
}

class _RedemptionCatalogPageState extends ConsumerState<RedemptionCatalogPage> {
  String _selectedCategory = 'All';
  String _sortBy = 'newest';
  double _minPrice = 0;
  double _maxPrice = 1000000;
  String _searchQuery = '';
  bool _isLoading = false;
  List<Map<String, dynamic>> _products = [];
  List<String> _categories = [];

  @override
  void initState() {
    super.initState();
    _loadProducts();
    _loadCategories();
  }

  Future<void> _loadProducts() async {
    setState(() {
      _isLoading = true;
    });

    try {
      // TODO: Load products from API
      await Future.delayed(const Duration(seconds: 1));
      
      // Mock data
      setState(() {
        _products = [
          {
            'id': '1',
            'name': 'Gold Coin - 1 Gram',
            'description': 'Pure 24K gold coin with certificate',
            'weight_grams': 1.0,
            'purity': 99.9,
            'total_price': 65000.0,
            'category': 'Coins',
            'image_url': 'https://via.placeholder.com/200x200?text=Gold+Coin',
            'stock_quantity': 100,
            'is_available': true,
          },
          {
            'id': '2',
            'name': 'Gold Bar - 5 Grams',
            'description': 'Investment grade gold bar',
            'weight_grams': 5.0,
            'purity': 99.9,
            'total_price': 325000.0,
            'category': 'Bars',
            'image_url': 'https://via.placeholder.com/200x200?text=Gold+Bar',
            'stock_quantity': 50,
            'is_available': true,
          },
          {
            'id': '3',
            'name': 'Gold Chain - 10 Grams',
            'description': 'Elegant gold chain for daily wear',
            'weight_grams': 10.0,
            'purity': 22.0,
            'total_price': 450000.0,
            'category': 'Jewelry',
            'image_url': 'https://via.placeholder.com/200x200?text=Gold+Chain',
            'stock_quantity': 25,
            'is_available': true,
          },
          {
            'id': '4',
            'name': 'Gold Earrings - 3 Grams',
            'description': 'Traditional gold earrings',
            'weight_grams': 3.0,
            'purity': 22.0,
            'total_price': 135000.0,
            'category': 'Jewelry',
            'image_url': 'https://via.placeholder.com/200x200?text=Gold+Earrings',
            'stock_quantity': 30,
            'is_available': true,
          },
          {
            'id': '5',
            'name': 'Gold Bracelet - 8 Grams',
            'description': 'Designer gold bracelet',
            'weight_grams': 8.0,
            'purity': 22.0,
            'total_price': 360000.0,
            'category': 'Jewelry',
            'image_url': 'https://via.placeholder.com/200x200?text=Gold+Bracelet',
            'stock_quantity': 20,
            'is_available': true,
          },
          {
            'id': '6',
            'name': 'Gold Ring - 2 Grams',
            'description': 'Classic gold ring with design',
            'weight_grams': 2.0,
            'purity': 22.0,
            'total_price': 90000.0,
            'category': 'Jewelry',
            'image_url': 'https://via.placeholder.com/200x200?text=Gold+Ring',
            'stock_quantity': 40,
            'is_available': true,
          },
        ];
      });
    } catch (e) {
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(
            content: Text('Failed to load products: $e'),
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

  Future<void> _loadCategories() async {
    try {
      // TODO: Load categories from API
      setState(() {
        _categories = ['All', 'Coins', 'Bars', 'Jewelry', 'Antiques'];
      });
    } catch (e) {
      // Handle error
    }
  }

  List<Map<String, dynamic>> get _filteredProducts {
    var filtered = _products.where((product) {
      // Category filter
      if (_selectedCategory != 'All' && product['category'] != _selectedCategory) {
        return false;
      }
      
      // Price filter
      if (product['total_price'] < _minPrice || product['total_price'] > _maxPrice) {
        return false;
      }
      
      // Search filter
      if (_searchQuery.isNotEmpty) {
        final query = _searchQuery.toLowerCase();
        if (!product['name'].toLowerCase().contains(query) &&
            !product['description'].toLowerCase().contains(query)) {
          return false;
        }
      }
      
      return true;
    }).toList();

    // Sort products
    switch (_sortBy) {
      case 'price_low':
        filtered.sort((a, b) => a['total_price'].compareTo(b['total_price']));
        break;
      case 'price_high':
        filtered.sort((a, b) => b['total_price'].compareTo(a['total_price']));
        break;
      case 'weight_low':
        filtered.sort((a, b) => a['weight_grams'].compareTo(b['weight_grams']));
        break;
      case 'weight_high':
        filtered.sort((a, b) => b['weight_grams'].compareTo(a['weight_grams']));
        break;
      case 'newest':
      default:
        filtered.sort((a, b) => b['id'].compareTo(a['id']));
        break;
    }

    return filtered;
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(
        title: const Text('Physical Gold Catalog'),
        actions: [
          IconButton(
            icon: const Icon(Icons.filter_list),
            onPressed: _showFilterBottomSheet,
          ),
        ],
      ),
      body: Column(
        children: [
          // Search Bar
          Padding(
            padding: const EdgeInsets.all(AppConfig.defaultPadding),
          child: custom.SearchBar(
            onSearchChanged: (query) {
              setState(() {
                _searchQuery = query;
              });
            },
          ),
          ),
          
          // Category Filter
          CategoryFilter(
            categories: _categories,
            selectedCategory: _selectedCategory,
            onCategoryChanged: (category) {
              setState(() {
                _selectedCategory = category;
              });
            },
          ),
          
          // Sort and Results Count
          Padding(
            padding: const EdgeInsets.symmetric(horizontal: AppConfig.defaultPadding),
            child: Row(
              mainAxisAlignment: MainAxisAlignment.spaceBetween,
              children: [
                Text(
                  '${_filteredProducts.length} products found',
                  style: AppTheme.bodyMedium.copyWith(
                    color: AppTheme.textSecondaryColor,
                  ),
                ),
                DropdownButton<String>(
                  value: _sortBy,
                  onChanged: (value) {
                    setState(() {
                      _sortBy = value!;
                    });
                  },
                  items: const [
                    DropdownMenuItem(value: 'newest', child: Text('Newest')),
                    DropdownMenuItem(value: 'price_low', child: Text('Price: Low to High')),
                    DropdownMenuItem(value: 'price_high', child: Text('Price: High to Low')),
                    DropdownMenuItem(value: 'weight_low', child: Text('Weight: Low to High')),
                    DropdownMenuItem(value: 'weight_high', child: Text('Weight: High to Low')),
                  ],
                ),
              ],
            ),
          ),
          
          // Products Grid
          Expanded(
            child: _isLoading
                ? const Center(child: CircularProgressIndicator())
                : _filteredProducts.isEmpty
                    ? _buildEmptyState()
                    : GridView.builder(
                        padding: const EdgeInsets.all(AppConfig.defaultPadding),
                        gridDelegate: const SliverGridDelegateWithFixedCrossAxisCount(
                          crossAxisCount: 2,
                          childAspectRatio: 0.7,
                          crossAxisSpacing: 16,
                          mainAxisSpacing: 16,
                        ),
                        itemCount: _filteredProducts.length,
                        itemBuilder: (context, index) {
                          final product = _filteredProducts[index];
                          return ProductCard(
                            product: product,
                            onTap: () => _navigateToProductDetail(product),
                          );
                        },
                      ),
          ),
        ],
      ),
    );
  }

  Widget _buildEmptyState() {
    return Center(
      child: Column(
        mainAxisAlignment: MainAxisAlignment.center,
        children: [
          Icon(
            Icons.search_off,
            size: 64,
            color: AppTheme.textHintColor,
          ),
          const SizedBox(height: 16),
          Text(
            'No products found',
            style: AppTheme.heading4.copyWith(
              color: AppTheme.textSecondaryColor,
            ),
          ),
          const SizedBox(height: 8),
          Text(
            'Try adjusting your filters or search terms',
            style: AppTheme.bodyMedium.copyWith(
              color: AppTheme.textHintColor,
            ),
            textAlign: TextAlign.center,
          ),
          const SizedBox(height: 24),
          ElevatedButton(
            onPressed: () {
              setState(() {
                _selectedCategory = 'All';
                _searchQuery = '';
                _minPrice = 0;
                _maxPrice = 1000000;
              });
            },
            child: const Text('Clear Filters'),
          ),
        ],
      ),
    );
  }

  void _navigateToProductDetail(Map<String, dynamic> product) {
    // TODO: Navigate to product detail page
    ScaffoldMessenger.of(context).showSnackBar(
      SnackBar(
        content: Text('Viewing ${product['name']}'),
        backgroundColor: AppTheme.primaryColor,
      ),
    );
  }

  void _showFilterBottomSheet() {
    showModalBottomSheet(
      context: context,
      isScrollControlled: true,
      builder: (context) => PriceFilter(
        minPrice: _minPrice,
        maxPrice: _maxPrice,
        onPriceChanged: (min, max) {
          setState(() {
            _minPrice = min;
            _maxPrice = max;
          });
        },
      ),
    );
  }
}
