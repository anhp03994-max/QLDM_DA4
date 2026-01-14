import React, { useEffect, useState, useCallback, useMemo, useRef } from 'react';
import {
  StyleSheet,
  View,
  Text,

  Image,
  TouchableOpacity,
  FlatList,
  ActivityIndicator,
} from 'react-native';
import PlatformPagerView from '../../shared/components/PlatformPagerView';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import LOGO_BRANDS from '@/assets/images/logos_thuonghieu';
import { getProducts, getProductsByCategory, Product } from '@/core/api/productService';
import { getCategoryTree, Category } from '@/core/api/categoryService';
// apiClient not required here
import { ProductCard } from '@/shared/components/ProductCard';
import { CategoryGrid } from '@/shared/components/CategoryGrid';
import { Link, router } from 'expo-router';
import { formatVietnamCurrency } from '@/shared/utils/currency';
import { getFirstImageUrl } from '@/shared/utils/imageUtils';
import FloatingChatbot from '@/shared/components/FloatingChatbot';

// backendBaseUrl removed (not needed in this file now)

const PRIMARY_COLOR = '#004d99';
const ACCENT_COLOR = '#dc3545';

// --- MOCK DATA ---
const BANNER_IMAGES = [
  { id: '1', image: require('@/assets/images/banner1.png') },
  { id: '2', image: require('@/assets/images/banner2.png') },
  { id: '3', image: require('@/assets/images/banner3.png') },
];

// LOGO_BRANDS imported from assets folder index


// --- SEARCH SUGGESTIONS ---
// Search suggestions removed; header is provided globally by layout-level TopHeader

// --- UI COMPONENTS ---
// use shared TopHeader component

const MainBanner = React.memo(() => {
  const [activeIndex, setActiveIndex] = useState(0);
  const pagerRef = useRef<any>(null);

  // Auto swipe every 4 seconds
  useEffect(() => {
    const timer = setInterval(() => {
      const nextIndex = (activeIndex + 1) % BANNER_IMAGES.length;
      setActiveIndex(nextIndex);
      pagerRef.current?.setPage(nextIndex);
    }, 4000);

    return () => clearInterval(timer);
  }, [activeIndex]);

  const onPageSelected = (event: any) => {
    setActiveIndex(event.nativeEvent.position);
  };

  return (
    <View style={styles.mainBanner}>
      <PlatformPagerView
        ref={pagerRef}
        style={styles.pagerView}
        initialPage={0}
        onPageSelected={onPageSelected}
      >
        {BANNER_IMAGES.map((item, index) => (
          <View key={item.id} style={styles.bannerPage}>
            <Image
              source={item.image}
              style={styles.mainBannerImage}
              resizeMode="contain"
            />
          </View>
        ))}
      </PlatformPagerView>

      {/* Dots indicator */}
      <View style={styles.sliderDots}>
        {BANNER_IMAGES.map((_, index) => (
          <View
            key={index}
            style={[
              styles.dot,
              {
                backgroundColor: index === activeIndex ? '#fff' : 'rgba(255, 255, 255, 0.5)'
              },
            ]}
          />
        ))}
      </View>
    </View>
  );
});
MainBanner.displayName = 'MainBanner';

const BrandStrip = React.memo(() => (
  <View style={styles.brandStrip}>
    <FlatList
      data={LOGO_BRANDS}
      horizontal
      showsHorizontalScrollIndicator={false}
      keyExtractor={(_, idx) => String(idx)}
      renderItem={({ item }) => (
        <View style={styles.brandLogoContainer}>
          <Image source={item} style={styles.brandLogoImage} />
        </View>
      )}
      contentContainerStyle={{ paddingHorizontal: 10 }}
    />
  </View>
));
BrandStrip.displayName = 'BrandStrip';

const FlashSaleSection = React.memo(({ products }: { products: Product[] }) => {
  const [timeLeft, setTimeLeft] = useState({ hours: 23, minutes: 59, seconds: 59 });

  const flashSaleProducts = products
    .filter(p => (p.GiamGia || 0) >= 20)
    .sort((a, b) => (b.GiamGia || 0) - (a.GiamGia || 0))
    .slice(0, 10);

  useEffect(() => {
    const timer = setInterval(() => {
      setTimeLeft(prev => {
        let { hours, minutes, seconds } = prev;

        if (seconds > 0) {
          seconds--;
        } else if (minutes > 0) {
          minutes--;
          seconds = 59;
        } else if (hours > 0) {
          hours--;
          minutes = 59;
          seconds = 59;
        }

        return { hours, minutes, seconds };
      });
    }, 1000);

    return () => clearInterval(timer);
  }, []);

  const TimeBox = ({ value, label }: { value: number; label: string }) => (
    <View style={styles.timeBox}>
      <Text style={styles.timeValue}>{value.toString().padStart(2, '0')}</Text>
      <Text style={styles.timeLabel}>{label}</Text>
    </View>
  );

  return (
    <LinearGradient
      colors={['#0066cc', '#004d99', '#003d7a']}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 1 }}
      style={styles.flashSaleSection}
    >
      <View style={styles.flashSaleHeader}>
        <View style={styles.flashSaleTitleContainer}>
          <Ionicons name="flash" size={28} color="#fff" style={styles.flashIcon} />
          <View>
            <Text style={styles.flashSaleTitle}>FLASH SALE</Text>
            <View style={styles.hotBadge}>
              <Text style={styles.hotBadgeText}>🔥 ĐANG DIỄN RA</Text>
            </View>
            <Text style={styles.flashSaleSubtitle}>
              {flashSaleProducts.length} sản phẩm giảm giá mạnh
            </Text>
          </View>
        </View>
        <View style={styles.countdownContainer}>
          <Text style={styles.countdownLabel}>Kết thúc trong</Text>
          <View style={styles.timeBoxesContainer}>
            <TimeBox value={timeLeft.hours} label="Giờ" />
            <TimeBox value={timeLeft.minutes} label="Phút" />
            <TimeBox value={timeLeft.seconds} label="Giây" />
          </View>
        </View>
      </View>
      <FlatList
        data={flashSaleProducts}
        horizontal
        showsHorizontalScrollIndicator={false}
        keyExtractor={(item) => item.SanPhamID}
        renderItem={({ item }) => (
          <View style={styles.flashSaleItem}>
            <ProductCard product={item} />
          </View>
        )}
        contentContainerStyle={{ paddingHorizontal: 10, paddingTop: 10, paddingBottom: 15 }}
        ListEmptyComponent={<Text style={styles.emptyListText}>Không có sản phẩm giảm giá mạnh</Text>}
      />
    </LinearGradient>
  );
});
FlashSaleSection.displayName = 'FlashSaleSection';


const CategorySection = React.memo(({ title, products, categoryId }: { title: string, products: Product[], categoryId?: string }) => (
  <View style={styles.categorySection}>
    <Link href={{ pathname: "/category", params: { categoryId: categoryId || '', categoryName: title } }} asChild>
      <TouchableOpacity>
        <Text style={styles.categoryTitle}>{title} <Ionicons name="chevron-forward-outline" size={20} color={PRIMARY_COLOR} /></Text>
      </TouchableOpacity>
    </Link>
    <Image
      source={{ uri: `https://via.placeholder.com/380x100/E0F7FA/004d99?text=${title}` }}
      style={styles.categoryBanner}
    />
    {products.length > 0 ? (
      <FlatList
        data={products}
        numColumns={2}
        keyExtractor={(item) => item.SanPhamID}
        renderItem={({ item }) => (
          <View style={styles.productGridItemFlat}>
            <ProductCard product={item} />
          </View>
        )}
        columnWrapperStyle={{ justifyContent: 'space-between', paddingHorizontal: 4 }}
        contentContainerStyle={{ paddingTop: 4 }}
      />
    ) : (
      <Text style={styles.emptyListText}>Không có sản phẩm trong danh mục này</Text>
    )}

  </View>
));
CategorySection.displayName = 'CategorySection';

const BestSellerSection = React.memo(({ products }: { products: Product[] }) => {
  // Lấy top 8 sản phẩm bán chạy (giả lập bằng cách sort theo giá hoặc random)
  const bestSellers = products
    .sort((a, b) => (b.GiaGoc || 0) - (a.GiaGoc || 0)) // Sắp xếp theo giá để lấy sản phẩm cao cấp
    .slice(0, 8);

  return (
    <View style={styles.bestSellerSection}>
      <View style={styles.bestSellerHeader}>
        <View style={styles.bestSellerTitleContainer}>
          <Ionicons name="trophy" size={24} color={PRIMARY_COLOR} />
          <Text style={styles.bestSellerTitle}>Sản phẩm bán chạy</Text>
        </View>
      </View>

      {/* Featured Product */}
      {bestSellers.length > 0 && (
        <TouchableOpacity
          style={styles.featuredProductCard}
          onPress={() => {
            router.push(`/(tabs)/${bestSellers[0].SanPhamID}`);
          }}
          activeOpacity={0.8}
        >
          <View style={styles.featuredProductBadge}>
            <Ionicons name="star" size={16} color="#fff" />
            <Text style={styles.featuredProductBadgeText}>#1 BÁN CHẠY</Text>
          </View>
          <Image
            source={{ uri: getFirstImageUrl(bestSellers[0].HinhAnh) }}
            style={styles.featuredProductImage}
          />
          <View style={styles.featuredProductContent}>
            <Text style={styles.featuredProductTitle} numberOfLines={2}>
              {bestSellers[0].TenSanPham}
            </Text>
            <View style={styles.featuredProductPriceContainer}>
              <Text style={styles.featuredProductPrice}>
                {formatVietnamCurrency(bestSellers[0].GiaGoc * (1 - (bestSellers[0].GiamGia || 0) / 100))}
              </Text>
              {(bestSellers[0].GiamGia || 0) > 0 && (
                <Text style={styles.featuredProductOriginalPrice}>
                  {formatVietnamCurrency(bestSellers[0].GiaGoc)}
                </Text>
              )}
            </View>
            <View style={styles.featuredProductRating}>
              <View style={styles.stars}>
                {[1, 2, 3, 4, 5].map((star) => (
                  <Ionicons
                    key={star}
                    name="star"
                    size={14}
                    color={star <= 5 ? '#ffc107' : '#e0e0e0'}
                  />
                ))}
              </View>
              <Text style={styles.ratingText}>(4.8)</Text>
            </View>
          </View>
        </TouchableOpacity>
      )}

      {/* Other Best Sellers */}
      <FlatList
        data={bestSellers.slice(1, 5)}
        horizontal
        showsHorizontalScrollIndicator={false}
        keyExtractor={(item) => item.SanPhamID}
        renderItem={({ item, index }) => (
          <View style={styles.bestSellerItem}>
            <View style={styles.bestSellerRank}>
              <Text style={styles.bestSellerRankText}>#{index + 2}</Text>
            </View>
            <ProductCard product={item} />
          </View>
        )}
        contentContainerStyle={{ paddingHorizontal: 15, paddingTop: 15 }}
        ListEmptyComponent={<Text style={styles.emptyListText}>Không có sản phẩm bán chạy</Text>}
      />
    </View>
  );
});
BestSellerSection.displayName = 'BestSellerSection';

const UtilitiesSection = React.memo(() => (
  <View style={styles.utilitiesSection}>
    <View style={styles.utilityItem}>
      <Ionicons name="card-outline" size={32} color="#004d99" />
      <Text style={styles.utilityText}>Hỗ trợ trả góp</Text>
    </View>
    <View style={styles.utilityItem}>
      <Ionicons name="rocket-outline" size={32} color="#004d99" />
      <Text style={styles.utilityText}>Giao hàng tận nơi</Text>
    </View>
    <View style={styles.utilityItem}>
      <Ionicons name="shield-checkmark-outline" size={32} color="#004d99" />
      <Text style={styles.utilityText}>Bảo hành chính hãng</Text>
    </View>
  </View>
));
UtilitiesSection.displayName = 'UtilitiesSection';

// --- MAIN SCREEN ---
export default function HomeScreen() {
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [categoryProducts, setCategoryProducts] = useState<{ [categoryId: string]: Product[] }>({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  // search handled by global TopHeader

  // Fetch products theo danh mục
  const fetchProductsByCategories = useCallback(async () => {
    try {
      setLoading(true);

      // Lấy tất cả sản phẩm và categories song song
      const [allProducts, categoryTree] = await Promise.all([
        getProducts(),
        getCategoryTree()
      ]);

      setProducts(allProducts);
      setCategories(categoryTree);

      // Lấy sản phẩm cho các danh mục chính (chỉ lấy 3-4 danh mục đầu tiên)
      const mainCategories = categoryTree.slice(0, 4);
      const categoryProductsMap: { [categoryId: string]: Product[] } = {};

      // Sử dụng Promise.allSettled để không bị fail toàn bộ nếu một API lỗi
      const results = await Promise.allSettled(
        mainCategories.map(async category => {
          try {
            const products = await getProductsByCategory(category.DanhMucID);
            return { categoryId: category.DanhMucID, products: products.slice(0, 4) }; // Chỉ lấy 4 sản phẩm đầu
          } catch (error) {
            console.warn('getProductsByCategory error', category.DanhMucID, error);
            // Nếu lỗi, trả về empty array
            return { categoryId: category.DanhMucID, products: [] };
          }
        })
      );

      // Xử lý kết quả
      results.forEach(result => {
        if (result.status === 'fulfilled') {
          const { categoryId, products } = result.value;
          categoryProductsMap[categoryId] = products;
        }
      });

      setCategoryProducts(categoryProductsMap);

    } catch (err: any) {
      console.warn('fetchProductsByCategories error', err);
      setError("Không thể tải dữ liệu. Vui lòng thử lại sau.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchProductsByCategories();
  }, [fetchProductsByCategories]);

  // MẮmo hóa các danh mục được hiển thị
  const displayCategories = useMemo(() => {
    return categories.filter(cat => categoryProducts[cat.DanhMucID]?.length > 0);
  }, [categories, categoryProducts]);

  // search handlers removed; TopHeader will route/search globally

  if (loading) return (
    <View style={styles.centerScreen}>
      <ActivityIndicator size="large" color={PRIMARY_COLOR} />
      <Text>Đang tải dữ liệu...</Text>
    </View>
  );

  if (error) return (
    <View style={styles.centerScreen}>
      <Text style={styles.errorText}>{error}</Text>
    </View>
  );

  return (
    <View style={{ flex: 1 }}>

      <FlatList
        data={displayCategories}
        keyExtractor={(item) => item.DanhMucID}
        renderItem={({ item }) => (
          <View style={styles.sectionWrapper}>
            <CategorySection
              title={item.TenDanhMuc}
              products={categoryProducts[item.DanhMucID] || []}
              categoryId={item.DanhMucID}
            />
          </View>
        )}
        ListHeaderComponent={() => (
          <>
            <View style={styles.sectionWrapper}>
              <MainBanner />
              <BrandStrip />
            </View>
            <View style={styles.sectionWrapper}>
              <CategoryGrid />
            </View>
            <View style={styles.sectionCardPrimary}>
              <FlashSaleSection products={products} />
            </View>
          </>
        )}
        ListFooterComponent={() => (
          <>
            <View style={styles.sectionWrapper}><UtilitiesSection /></View>
            <View style={styles.sectionWrapper}><BestSellerSection products={products} /></View>
          </>
        )}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[{ paddingBottom: 20 }]}
      />

      <FloatingChatbot />
    </View>
  );
}

// --- STYLES ---
const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f0f2f5' },
  sectionWrapper: { backgroundColor: 'white', marginBottom: 10 },
  sectionCardPrimary: { overflow: 'hidden', borderRadius: 0, marginBottom: 10 },
  centerScreen: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  errorText: { color: ACCENT_COLOR, fontSize: 16 },

  // Top Header
  topHeaderContainer: { backgroundColor: PRIMARY_COLOR, paddingTop: 40, paddingHorizontal: 12, paddingBottom: 12 },
  topHeaderRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 10 },
  brandContainer: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  brandTitle: { color: '#fff', fontSize: 18, fontWeight: '700', letterSpacing: 0.3 },
  headerActions: { flexDirection: 'row', alignItems: 'center' },
  iconButton: { marginLeft: 14 },
  badge: { position: 'absolute', top: -4, right: -6, minWidth: 16, height: 16, borderRadius: 8, backgroundColor: '#ff4d4f', justifyContent: 'center', alignItems: 'center', paddingHorizontal: 3 },
  badgeText: { color: '#fff', fontSize: 10, fontWeight: '700' },
  inlineSearch: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#0b5dab', borderRadius: 10, paddingHorizontal: 10, height: 40, gap: 8 },
  inlineSearchInput: { flex: 1, color: '#fff', height: '100%', fontSize: 14 },

  // Main Banner with PagerView
  mainBanner: {
    width: '100%',
    height: 200, // Chiều cao cố định 200px
    marginBottom: 10,
    overflow: 'hidden',
    backgroundColor: '#e3f2fd', // Màu xanh nhạt phù hợp theme
  },
  pagerView: {
    flex: 1,
    width: '100%',
  },
  bannerPage: {
    width: '100%',
    height: '100%',
    position: 'relative',
  },
  mainBannerImage: {
    width: '100%',
    height: '100%'
  },
  sliderDots: {
    position: 'absolute',
    bottom: 15,
    flexDirection: 'row',
    alignSelf: 'center'
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    marginHorizontal: 4
  },

  // Brand Strip
  brandStrip: { backgroundColor: 'white', paddingVertical: 15, marginBottom: 10 },
  brandLogoContainer: { height: 50, width: 100, justifyContent: 'center', alignItems: 'center', backgroundColor: '#f8f9fa', borderRadius: 8, marginHorizontal: 5, borderWidth: 1, borderColor: '#eee' },
  brandText: { fontSize: 14, fontWeight: '600', color: '#555' },
  brandLogoImage: { width: 80, height: 40, resizeMode: 'contain' },

  // Flash Sale - Enhanced Design
  flashSaleSection: {
    paddingVertical: 20,
    marginBottom: 10,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 8,
  },
  flashSaleHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 15,
    marginBottom: 15,
  },
  flashSaleTitleContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  flashIcon: {
    marginRight: 0,
  },
  flashSaleTitle: {
    color: 'white',
    fontSize: 22,
    fontWeight: 'bold',
    letterSpacing: 1,
    textShadowColor: 'rgba(0, 0, 0, 0.3)',
    textShadowOffset: { width: 1, height: 1 },
    textShadowRadius: 3,
    marginBottom: 4,
  },
  hotBadge: {
    backgroundColor: 'rgba(255, 255, 255, 0.25)',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 12,
    marginTop: 4,
  },
  hotBadgeText: {
    color: '#fff',
    fontSize: 9,
    fontWeight: 'bold',
    letterSpacing: 0.5,
  },
  flashSaleSubtitle: {
    color: 'rgba(255, 255, 255, 0.9)',
    fontSize: 12,
    marginTop: 4,
    fontWeight: '500',
  },
  countdownContainer: {
    alignItems: 'flex-end',
  },
  countdownLabel: {
    color: '#fff',
    fontSize: 11,
    marginBottom: 6,
    fontWeight: '500',
    opacity: 0.9,
  },
  timeBoxesContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  timeBox: {
    backgroundColor: 'rgba(255, 255, 255, 0.95)',
    paddingHorizontal: 8,
    paddingVertical: 6,
    borderRadius: 8,
    minWidth: 45,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 3,
    elevation: 3,
  },
  timeValue: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#0066cc',
    lineHeight: 20,
  },
  timeLabel: {
    fontSize: 9,
    color: '#666',
    marginTop: 2,
    fontWeight: '500',
  },
  flashSaleItem: { width: 160, marginRight: 10 },

  // Category Section
  categorySection: { backgroundColor: 'white', marginBottom: 10, padding: 15 },
  categoryTitle: { fontSize: 20, fontWeight: 'bold', color: PRIMARY_COLOR, marginBottom: 10 },
  categoryBanner: { width: '100%', height: 80, borderRadius: 8, marginBottom: 15 },
  productGrid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between' },
  productGridItem: { width: '48%', marginBottom: 15 },
  productGridItemFlat: { flex: 1, marginBottom: 12, marginHorizontal: 2 },

  // Best Seller Section
  bestSellerSection: {
    backgroundColor: 'white',
    padding: 15,
    marginBottom: 10
  },
  bestSellerHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 15,
  },
  bestSellerTitleContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  bestSellerTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: PRIMARY_COLOR,
  },
  viewAllButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  viewAllText: {
    fontSize: 14,
    color: PRIMARY_COLOR,
    fontWeight: '600',
  },
  featuredProductCard: {
    backgroundColor: '#fff',
    borderRadius: 12,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 4,
    marginBottom: 15,
    borderWidth: 1,
    borderColor: '#f0f0f0',
    position: 'relative',
  },
  featuredProductBadge: {
    position: 'absolute',
    top: 12,
    left: 12,
    backgroundColor: '#ff6b35',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    zIndex: 2,
  },
  featuredProductBadgeText: {
    color: '#fff',
    fontSize: 10,
    fontWeight: 'bold',
  },
  featuredProductImage: {
    width: '100%',
    height: 180,
    resizeMode: 'cover',
  },
  featuredProductContent: {
    padding: 15,
  },
  newsMetaContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  newsCategoryBadge: {
    backgroundColor: '#0066cc',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
  },
  newsCategoryText: {
    color: '#fff',
    fontSize: 10,
    fontWeight: 'bold',
    letterSpacing: 0.5,
  },
  newsDateContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  newsDate: {
    fontSize: 12,
    color: '#666',
  },
  featuredNewsTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333',
    lineHeight: 24,
    marginBottom: 8,
  },
  featuredNewsDescription: {
    fontSize: 14,
    color: '#666',
    lineHeight: 20,
    marginBottom: 12,
  },
  readMoreButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  readMoreText: {
    fontSize: 14,
    color: PRIMARY_COLOR,
    fontWeight: '600',
  },
  smallNewsCard: {
    width: 180,
    marginRight: 15,
    backgroundColor: '#fff',
    borderRadius: 10,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 6,
    elevation: 3,
    borderWidth: 1,
    borderColor: '#f0f0f0',
  },
  smallNewsImage: {
    width: '100%',
    height: 100,
    resizeMode: 'cover',
  },
  smallNewsContent: {
    padding: 10,
  },
  smallNewsDate: {
    fontSize: 11,
    color: '#666',
  },
  smallNewsTitle: {
    fontSize: 13,
    fontWeight: '600',
    color: '#333',
    lineHeight: 18,
    marginTop: 6,
  },

  // Best Seller Styles
  featuredProductTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 8,
    lineHeight: 22,
  },
  featuredProductPriceContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 8,
  },
  featuredProductPrice: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#ff6b35',
  },
  featuredProductOriginalPrice: {
    fontSize: 14,
    color: '#999',
    textDecorationLine: 'line-through',
  },
  featuredProductRating: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  stars: {
    flexDirection: 'row',
    gap: 2,
  },
  ratingText: {
    fontSize: 12,
    color: '#666',
  },
  bestSellerItem: {
    width: 160,
    marginRight: 12,
    position: 'relative',
  },
  bestSellerRank: {
    position: 'absolute',
    top: 8,
    left: 8,
    backgroundColor: 'rgba(0, 0, 0, 0.7)',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 8,
    zIndex: 2,
  },
  bestSellerRankText: {
    color: '#fff',
    fontSize: 10,
    fontWeight: 'bold',
  },
  emptyListText: {
    color: '#666',
    fontSize: 14,
    textAlign: 'center',
    paddingVertical: 20,
  },

  // Utilities Section
  utilitiesSection: { flexDirection: 'row', justifyContent: 'space-around', backgroundColor: 'white', paddingVertical: 20, marginBottom: 10 },
  utilityItem: { alignItems: 'center', width: 100 },
  utilityText: { marginTop: 5, fontSize: 12, textAlign: 'center', color: '#333' },

  // Search Suggestions
  suggestionContainer: { backgroundColor: 'white', position: 'absolute', top: 120, left: 12, right: 12, borderRadius: 8, zIndex: 99, shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.2, shadowRadius: 4, elevation: 5 },
  suggestionItem: { flexDirection: 'row', alignItems: 'center', padding: 10, borderBottomWidth: 1, borderBottomColor: '#eee' },
  suggestionImage: { width: 40, height: 40, borderRadius: 6 },
  suggestionTitle: { fontSize: 14, fontWeight: '500', color: '#333' },
  suggestionPrice: { fontSize: 12, color: ACCENT_COLOR, marginTop: 2 },
});
