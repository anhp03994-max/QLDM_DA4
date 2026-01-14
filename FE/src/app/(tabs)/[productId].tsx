import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, ActivityIndicator, Image, ScrollView, Dimensions, TouchableOpacity, FlatList } from 'react-native';
import { Stack, useLocalSearchParams, router } from 'expo-router';
import { getProductById, getRelatedProducts, Product } from '@/core/api/productService';
import { Ionicons } from '@expo/vector-icons';
import { addItemToCart, checkInventoryBeforeAdd } from '@/core/api/cartService';
import { emit } from '@/shared/utils/eventBus';
import { useAuth } from '@/shared/context/AuthContext';
import { Toast } from '@/shared/components/toast';
import { useToast, useWishlist } from '@/shared/hooks';
import { formatVietnamCurrency } from '@/shared/utils/currency';
import { getFirstImageUrl } from '@/shared/utils/imageUtils';

const { width } = Dimensions.get('window');

// Modern Color Palette
const COLORS = {
  primary: '#2563eb',
  primaryDark: '#1d4ed8',
  secondary: '#dc2626',
  success: '#16a34a',
  warning: '#f59e0b',
  gray: {
    50: '#f9fafb',
    100: '#f3f4f6',
    200: '#e5e7eb',
    300: '#d1d5db',
    400: '#9ca3af',
    500: '#6b7280',
    600: '#4b5563',
    700: '#374151',
    800: '#1f2937',
    900: '#111827',
  },
  white: '#ffffff',
  black: '#000000',
};

export default function ProductDetailScreen() {
  const { productId } = useLocalSearchParams();
  const { user } = useAuth();
  const [product, setProduct] = useState<Product | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [quantity, setQuantity] = useState<number>(1);
  const [isAdding, setIsAdding] = useState(false);
  const [isBuyingNow, setIsBuyingNow] = useState(false);
  const { toast, showSuccess, showError, hideToast } = useToast();
  const [selectedImage, setSelectedImage] = useState<string | null>(null);
  const { toggleWishlist, isInWishlist } = useWishlist();
  const [isTogglingWishlist, setIsTogglingWishlist] = useState(false);
  const [relatedProducts, setRelatedProducts] = useState<Product[]>([]);
  const [loadingRelated, setLoadingRelated] = useState(false);

  useEffect(() => {
    const normalizedId = Array.isArray(productId) ? productId[0] : productId;
    if (!normalizedId) {
      setError('Không tìm thấy ID sản phẩm.');
      setLoading(false);
      return;
    }

    const fetchProduct = async () => {
      try {
        setLoading(true);
        const data = await getProductById(String(normalizedId));
        setProduct(data);
        if (data.HinhAnh && data.HinhAnh.length > 0) {
            setSelectedImage(getFirstImageUrl(data.HinhAnh));
        }
      } catch (err: any) {
        const status = err?.response?.status;
        if (status === 404) {
          setError('Không tìm thấy sản phẩm.');
        } else if (status === 500) {
          setError('Lỗi máy chủ. Vui lòng thử lại sau.');
        } else {
          setError('Không thể tải thông tin sản phẩm.');
        }
      } finally {
        setLoading(false);
      }
    };

    const fetchRelatedProducts = async () => {
      try {
        setLoadingRelated(true);
        const related = await getRelatedProducts(String(normalizedId));
        setRelatedProducts(related);
      } catch {
        // Ignore error for related products
      } finally {
        setLoadingRelated(false);
      }
    };

    fetchProduct();
    fetchRelatedProducts();
  }, [productId]);

  const handleAddToCart = async () => {
    if (!user || !product) return;

    setIsAdding(true);
    try {
      const result = await addItemToCart(user.UserID, product.SanPhamID, quantity, product.TenSanPham);
      
      if (result.outOfStock) {
        // Product is out of stock, show message
        showError('⚠️ Sản phẩm đang hết hàng');
      } else {
        // notify listeners (header, etc.) that cart changed so counts update
        emit('cartUpdated');
        showSuccess('Đã thêm sản phẩm vào giỏ hàng');
      }
    } finally {
      setIsAdding(false);
    }
  };

  const handleToggleWishlist = async () => {
    if (!product) return;

    setIsTogglingWishlist(true);
    try {
      const result = await toggleWishlist(product.SanPhamID);
      // Force re-render để cập nhật icon ngay lập tức
      setIsTogglingWishlist(false);
      
      if (result) {
        showSuccess('Đã thêm vào danh sách yêu thích');
      } else {
        showSuccess('Đã xóa khỏi danh sách yêu thích');
      }
    } catch (error: any) {
      console.error('Error toggling wishlist:', error);
      // Chỉ hiển thị error nếu không phải lỗi network thông thường
      if (error.name !== 'NetworkError' && error.name !== 'TimeoutError') {
        showError('Không thể cập nhật danh sách yêu thích');
      }
      setIsTogglingWishlist(false);
    }
  };

  const handleBuyNow = async () => {
    if (!user || !product) return;

    setIsBuyingNow(true);
    try {
      // Check inventory before proceeding to checkout
      const inventoryCheck = await checkInventoryBeforeAdd(product.SanPhamID, quantity);
      
      if (!inventoryCheck.available) {
        // Product is out of stock, show message
        showError('⚠️ Sản phẩm đang hết hàng');
        return;
      }
      
      // Chuyển đến trang checkout với sản phẩm trực tiếp (không thêm vào giỏ hàng)
      router.push({
        pathname: '/(screens)/checkout',
        params: {
          fromProduct: 'true',
          productData: JSON.stringify({
            SanPhamID: product.SanPhamID,
            TenSanPham: product.TenSanPham,
            GiaGoc: product.GiaGoc,
            GiamGia: product.GiamGia,
            HinhAnh: product.HinhAnh,
            SoLuong: quantity
          })
        }
      });
      
      // Không hiển thị thông báo vì không thêm vào giỏ hàng
    } catch {
      // No error message shown to user
    } finally {
      setIsBuyingNow(false);
    }
  };

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color={COLORS.primary} />
        <Text style={styles.loadingText}>Đang tải chi tiết sản phẩm...</Text>
      </View>
    );
  }

  if (error) {
    return (
      <View style={styles.errorContainer}>
        <Ionicons name="alert-circle-outline" size={64} color={COLORS.secondary} />
        <Text style={styles.errorText}>{error}</Text>
        <TouchableOpacity style={styles.retryButton} onPress={() => router.back()}>
          <Text style={styles.retryButtonText}>Quay lại</Text>
        </TouchableOpacity>
      </View>
    );
  }

  if (!product) {
    return (
      <View style={styles.errorContainer}>
        <Text style={styles.errorText}>Không tìm thấy sản phẩm.</Text>
      </View>
    );
  }

  const originalPrice = product.GiaGoc;
  const discountPercent = product.GiamGia || 0; // phần trăm giảm
  const salePrice = Math.max(0, originalPrice * (1 - discountPercent / 100));

  const imageUris = (product.HinhAnh || []).map(h => getFirstImageUrl(h));

  return (
    <View style={styles.container}>
      <Stack.Screen options={{ headerShown: false }} />

      <ScrollView style={styles.scrollView} showsVerticalScrollIndicator={false}>
        {/* Hero Image Section */}
        <View style={styles.heroSection}>
          <View style={styles.heroImageContainer}>
            {selectedImage && (
              <Image 
                source={{ uri: selectedImage }} 
                style={styles.heroImage} 
                resizeMode="contain" 
              />
            )}
            
            {/* Floating Action Buttons */}
            <TouchableOpacity
              style={styles.floatingButton}
              onPress={() => router.back()}
            >
              <Ionicons name="chevron-back" size={20} color={COLORS.white} />
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.floatingButton, styles.floatingButtonRight]}
              onPress={handleToggleWishlist}
              disabled={isTogglingWishlist}
            >
              {isTogglingWishlist ? (
                <ActivityIndicator size="small" color={COLORS.white} />
              ) : (
                <Ionicons 
                  name={isInWishlist(product.SanPhamID) ? "heart" : "heart-outline"} 
                  size={20} 
                  color={isInWishlist(product.SanPhamID) ? COLORS.secondary : COLORS.white} 
                />
              )}
            </TouchableOpacity>

            {/* Discount Badge */}
            {discountPercent > 0 && (
              <View style={styles.discountBadge}>
                <Text style={styles.discountText}>-{discountPercent}%</Text>
                </View>
            )}
        </View>

          {/* Image Thumbnails */}
        {imageUris.length > 1 && (
            <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                style={styles.thumbnailContainer}
              contentContainerStyle={styles.thumbnailContent}
            >
                {imageUris.map((uri, index) => (
                <TouchableOpacity 
                  key={index} 
                  onPress={() => setSelectedImage(uri)}
                  style={styles.thumbnailWrapper}
                >
                        <Image
                            source={{ uri }}
                            style={[
                                styles.thumbnail,
                                selectedImage === uri && styles.thumbnailActive,
                            ]}
                        />
                    </TouchableOpacity>
                ))}
            </ScrollView>
        )}
        </View>

        {/* Product Info - Seamless Layout */}
        <View style={styles.productInfoSection}>
          <Text style={styles.productTitle}>{product.TenSanPham}</Text>
          
          <View style={styles.priceContainer}>
            <Text style={styles.salePrice}>{formatVietnamCurrency(salePrice)}</Text>
            {discountPercent > 0 && (
              <Text style={styles.originalPrice}>{formatVietnamCurrency(originalPrice)}</Text>
            )}
          </View>

          <View style={styles.productDetails}>
            <Text style={styles.detailLabel}>Thương hiệu:</Text>
            <Text style={styles.detailValue}>{product.ThuongHieu || '-'}</Text>
          </View>

          <View style={styles.productDetails}>
            <Text style={styles.detailLabel}>Model:</Text>
            <Text style={styles.detailValue}>{product.Model || '-'}</Text>
          </View>

          <View style={styles.productDetails}>
            <Text style={styles.detailLabel}>Bảo hành:</Text>
            <Text style={styles.detailValue}>{product.BaoHanhThang} tháng</Text>
          </View>

          <View style={styles.quantitySection}>
            <Text style={styles.quantityLabel}>Số lượng</Text>
            <View style={styles.quantityControls}>
              <TouchableOpacity 
                style={[styles.quantityButton, quantity <= 1 && styles.quantityButtonDisabled]} 
                onPress={() => setQuantity(q => Math.max(1, q - 1))}
                disabled={quantity <= 1}
              >
                <Ionicons name="remove" size={20} color={quantity <= 1 ? COLORS.gray[400] : COLORS.primary} />
              </TouchableOpacity>
              <View style={styles.quantityDisplay}>
                <Text style={styles.quantityValue}>{quantity}</Text>
              </View>
              <TouchableOpacity 
                style={[styles.quantityButton, quantity >= 99 && styles.quantityButtonDisabled]} 
                onPress={() => setQuantity(q => Math.min(99, q + 1))}
                disabled={quantity >= 99}
              >
                <Ionicons name="add" size={20} color={quantity >= 99 ? COLORS.gray[400] : COLORS.primary} />
              </TouchableOpacity>
            </View>
          </View>
        </View>

        {/* Service Guarantees */}
        <View style={styles.guaranteesSection}>
          <Text style={styles.sectionTitle}>Cam kết dịch vụ</Text>
          <View style={styles.guaranteesList}>
            <View style={styles.guaranteeItem}>
              <View style={styles.guaranteeIcon}>
                <Ionicons name="refresh" size={20} color={COLORS.primary} />
              </View>
              <View style={styles.guaranteeContent}>
                <Text style={styles.guaranteeText}>
                  Hư gì đổi nấy {product.BaoHanhThang} tháng tận nhà (miễn phí tháng đầu)
                </Text>
                <TouchableOpacity style={styles.guaranteeLink}>
                  <Text style={styles.guaranteeLinkText}>Xem chi tiết</Text>
                </TouchableOpacity>
              </View>
            </View>

            <View style={styles.guaranteeItem}>
              <View style={styles.guaranteeIcon}>
                <Ionicons name="shield-checkmark" size={20} color={COLORS.primary} />
              </View>
              <View style={styles.guaranteeContent}>
                <Text style={styles.guaranteeText}>
                  Bảo hành chính hãng {product.BaoHanhThang} tháng, có người đến tận nhà
                </Text>
                <TouchableOpacity style={styles.guaranteeLink}>
                  <Text style={styles.guaranteeLinkText}>Xem chi tiết bảo hành</Text>
                </TouchableOpacity>
              </View>
            </View>

            <View style={styles.guaranteeItem}>
              <View style={styles.guaranteeIcon}>
                <Ionicons name="construct" size={20} color={COLORS.primary} />
              </View>
              <View style={styles.guaranteeContent}>
                <Text style={styles.guaranteeText}>
                  Lắp đặt miễn phí lúc giao hàng
                </Text>
              </View>
            </View>

            <View style={styles.guaranteeItem}>
              <View style={styles.guaranteeIcon}>
                <Ionicons name="car" size={20} color={COLORS.primary} />
              </View>
              <View style={styles.guaranteeContent}>
                <Text style={styles.guaranteeText}>
                  Giao hàng miễn phí toàn quốc
                </Text>
              </View>
            </View>

            <View style={styles.guaranteeItem}>
              <View style={styles.guaranteeIcon}>
                <Ionicons name="cube" size={20} color={COLORS.primary} />
              </View>
              <View style={styles.guaranteeContent}>
                <Text style={styles.guaranteeText}>
                  Đóng gói chắc chắn, đảm bảo nguyên vẹn
                </Text>
              </View>
            </View>
          </View>
        </View>

        {/* Description Section */}
        {product.MoTa && (
          <View style={styles.descriptionSection}>
            <Text style={styles.sectionTitle}>Mô tả sản phẩm</Text>
              <Text style={styles.description}>{product.MoTa}</Text>
          </View>
        )}

        {/* Technical Specifications */}
        {product.ThuocTinh && Object.keys(product.ThuocTinh).length > 0 && (
          <View style={styles.specsSection}>
              <Text style={styles.sectionTitle}>Thông số kỹ thuật</Text>
            <View style={styles.specsList}>
              {Object.entries(product.ThuocTinh).map(([key, value], index) => (
                <View key={key} style={styles.specItem}>
                  <Text style={styles.specLabel}>{key}</Text>
                  <Text style={styles.specValue}>{String(value)}</Text>
                </View>
              ))}
            </View>
          </View>
        )}

        {/* Related Products */}
        {relatedProducts.length > 0 && (
          <View style={styles.relatedProductsSection}>
            <View style={styles.sectionHeader}>
              <Text style={styles.sectionTitle}>Sản phẩm liên quan</Text>
              <TouchableOpacity 
                style={styles.viewAllButton}
                onPress={() => {
                  // Navigate to category page with the current product's category
                  if (product.DanhMucID) {
                    router.push({
                      pathname: '/(tabs)/category',
                      params: { categoryId: product.DanhMucID }
                    });
                  } else {
                    // Fallback to all categories if no category ID
                    router.push('/(tabs)/all-categories');
                  }
                }}
                activeOpacity={0.7}
              >
                <Text style={styles.viewAllText}>Xem tất cả</Text>
                <Ionicons name="chevron-forward" size={16} color={COLORS.primary} />
              </TouchableOpacity>
            </View>
            
            {loadingRelated ? (
              <View style={styles.relatedLoadingContainer}>
                <ActivityIndicator size="small" color={COLORS.primary} />
                <Text style={styles.relatedLoadingText}>Đang tải sản phẩm liên quan...</Text>
              </View>
            ) : (
              <FlatList
                data={relatedProducts}
                horizontal
                showsHorizontalScrollIndicator={false}
                keyExtractor={(item) => item.SanPhamID}
                contentContainerStyle={styles.relatedProductsList}
                renderItem={({ item }) => (
                  <TouchableOpacity 
                    style={styles.relatedProductItem}
                    onPress={() => router.push(`/(tabs)/${item.SanPhamID}`)}
                  >
                    <View style={styles.relatedProductImageContainer}>
                      <Image
                        source={{ uri: getFirstImageUrl(item.HinhAnh) }}
                        style={styles.relatedProductImage}
                        resizeMode="cover"
                      />
                      {item.GiamGia > 0 && (
                        <View style={styles.relatedDiscountBadge}>
                          <Text style={styles.relatedDiscountText}>-{item.GiamGia}%</Text>
                        </View>
                      )}
          </View>

                    <View style={styles.relatedProductInfo}>
                      <Text style={styles.relatedProductName} numberOfLines={2}>
                        {item.TenSanPham}
                      </Text>
                      <Text style={styles.relatedProductBrand}>{item.ThuongHieu}</Text>
                      
                      <View style={styles.relatedPriceContainer}>
                        <Text style={styles.relatedSalePrice}>
                          {formatVietnamCurrency(item.GiaGoc * (1 - item.GiamGia / 100))}
                        </Text>
                        {item.GiamGia > 0 && (
                          <Text style={styles.relatedOriginalPrice}>
                            {formatVietnamCurrency(item.GiaGoc)}
                          </Text>
                        )}
                      </View>
                      
                      <View style={styles.relatedRatingContainer}>
                        <View style={styles.relatedStars}>
                          {[1, 2, 3, 4, 5].map((star) => (
                            <Ionicons
                              key={star}
                              name="star"
                              size={10}
                              color={star <= 4 ? COLORS.warning : COLORS.gray[300]}
                            />
                          ))}
                        </View>
                        <Text style={styles.relatedRatingText}>4.8</Text>
                      </View>
                    </View>
                  </TouchableOpacity>
                )}
              />
            )}
          </View>
        )}

        {/* Bottom Spacing */}
        <View style={styles.bottomSpacing} />
      </ScrollView>

      {/* Fixed Bottom Action Bar */}
      <View style={styles.bottomActionBar}>
            <TouchableOpacity
          style={[styles.addToCartButton, isAdding && styles.disabledButton]}
              onPress={handleAddToCart}
              disabled={isAdding}
            >
              {isAdding ? (
            <ActivityIndicator color={COLORS.white} />
              ) : (
                <>
              <Ionicons name="cart-outline" size={20} color={COLORS.white} />
              <Text style={styles.addToCartText}>Thêm vào giỏ</Text>
                </>
              )}
            </TouchableOpacity>

            <TouchableOpacity
          style={[styles.buyNowButton, (isBuyingNow || isAdding) && styles.disabledButton]}
              onPress={handleBuyNow}
              disabled={isBuyingNow || isAdding}
            >
              {isBuyingNow ? (
            <ActivityIndicator color={COLORS.white} />
              ) : (
                <>
              <Ionicons name="flash" size={20} color={COLORS.white} />
              <Text style={styles.buyNowText}>Mua ngay</Text>
                </>
              )}
            </TouchableOpacity>
          </View>

      <Toast
        visible={toast.visible}
        message={toast.message}
        type={toast.type}
        onHide={hideToast}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.gray[50],
  },
  scrollView: {
    flex: 1,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: COLORS.white,
  },
  loadingText: {
    marginTop: 16,
    fontSize: 16,
    color: COLORS.gray[600],
  },
  errorContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: COLORS.white,
    padding: 20,
  },
  errorText: {
    fontSize: 18,
    color: COLORS.gray[700],
    textAlign: 'center',
    marginTop: 16,
    marginBottom: 24,
  },
  retryButton: {
    backgroundColor: COLORS.primary,
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 8,
  },
  retryButtonText: {
    color: COLORS.white,
    fontSize: 16,
    fontWeight: '600',
  },

  // Hero Section
  heroSection: {
    backgroundColor: COLORS.white,
  },
  heroImageContainer: {
    width: width,
    height: width * 0.85,
    backgroundColor: COLORS.gray[50],
    justifyContent: 'center',
    alignItems: 'center',
    position: 'relative',
  },
  heroImage: {
    width: '90%',
    height: '90%',
  },
  floatingButton: {
    position: 'absolute',
    top: 50,
    left: 16,
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: 'rgba(0, 0, 0, 0.6)',
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 10,
  },
  floatingButtonRight: {
    left: undefined,
    right: 16,
  },
  discountBadge: {
    position: 'absolute',
    top: 16,
    left: 16,
    backgroundColor: COLORS.secondary,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 6,
    shadowColor: COLORS.black,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
    elevation: 4,
  },
  discountText: {
    color: COLORS.white,
    fontSize: 14,
    fontWeight: '700',
  },

  // Thumbnails
  thumbnailContainer: {
    paddingVertical: 16,
    paddingHorizontal: 16,
  },
  thumbnailContent: {
    paddingRight: 16,
  },
  thumbnailWrapper: {
    marginRight: 12,
  },
  thumbnail: {
    width: 70,
    height: 70,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: 'transparent',
  },
  thumbnailActive: {
    borderColor: COLORS.primary,
    shadowColor: COLORS.primary,
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.3,
    shadowRadius: 4,
    elevation: 4,
  },

  // Product Info Section
  productInfoSection: {
    paddingHorizontal: 16,
    paddingVertical: 16,
    backgroundColor: COLORS.white,
    marginTop: 8,
    marginHorizontal: 16,
    borderRadius: 12,
    shadowColor: COLORS.black,
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  productTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: COLORS.gray[800],
    lineHeight: 26,
    marginBottom: 8,
  },
  priceContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    marginBottom: 12,
  },
  salePrice: {
    fontSize: 24,
    fontWeight: '800',
    color: COLORS.secondary,
    marginRight: 12,
  },
  originalPrice: {
    fontSize: 16,
    color: COLORS.gray[500],
    textDecorationLine: 'line-through',
    marginRight: 12,
  },
  productDetails: {
    flexDirection: 'row',
    marginBottom: 8,
    paddingVertical: 6,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.gray[100],
  },
  detailLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: COLORS.gray[600],
    width: 100,
  },
  detailValue: {
    fontSize: 14,
    color: COLORS.gray[800],
    flex: 1,
    fontWeight: '500',
  },

  // Quantity Section
  quantitySection: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 12,
    borderTopWidth: 1,
    borderTopColor: COLORS.gray[200],
    marginTop: 12,
  },
  quantityLabel: {
    fontSize: 15,
    fontWeight: '600',
    color: COLORS.gray[800],
  },
  quantityControls: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.gray[100],
    borderRadius: 12,
    padding: 4,
  },
  quantityButton: {
    width: 36,
    height: 36,
    borderRadius: 8,
    backgroundColor: COLORS.white,
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: COLORS.black,
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 2,
  },
  quantityButtonDisabled: {
    backgroundColor: COLORS.gray[50],
  },
  quantityDisplay: {
    minWidth: 40,
    alignItems: 'center',
    paddingHorizontal: 12,
  },
  quantityValue: {
    fontSize: 15,
    fontWeight: '600',
    color: COLORS.gray[800],
  },

  // Description Section
  descriptionSection: {
    paddingHorizontal: 16,
    paddingVertical: 16,
    backgroundColor: COLORS.white,
    marginTop: 8,
    marginHorizontal: 16,
    borderRadius: 12,
    shadowColor: COLORS.black,
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: COLORS.gray[800],
    marginBottom: 10,
  },
  description: {
    fontSize: 14,
    lineHeight: 22,
    color: COLORS.gray[600],
  },

  // Specs Section
  specsSection: {
    paddingHorizontal: 16,
    paddingVertical: 16,
    backgroundColor: COLORS.white,
    marginTop: 8,
    marginHorizontal: 16,
    borderRadius: 12,
    shadowColor: COLORS.black,
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  specsList: {
    marginTop: 8,
    gap: 4,
  },
  specItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 12,
    paddingHorizontal: 8,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.gray[200],
    backgroundColor: COLORS.gray[50],
    marginBottom: 4,
    borderRadius: 8,
  },
  specLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: COLORS.gray[700],
    flex: 1,
  },
  specValue: {
    fontSize: 14,
    fontWeight: '500',
    color: COLORS.gray[900],
    textAlign: 'right',
    flex: 1,
  },

  // Bottom Action Bar
  bottomActionBar: {
    flexDirection: 'row',
    backgroundColor: COLORS.white,
    paddingHorizontal: 16,
    paddingVertical: 16,
    paddingBottom: 32,
    shadowColor: COLORS.black,
    shadowOffset: { width: 0, height: -2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 8,
  },
  addToCartButton: {
    flex: 1,
    backgroundColor: COLORS.primary,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 16,
    borderRadius: 12,
    marginRight: 8,
    shadowColor: COLORS.primary,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
    elevation: 4,
  },
  addToCartText: {
    color: COLORS.white,
    fontSize: 16,
    fontWeight: '700',
    marginLeft: 8,
  },
  buyNowButton: {
    flex: 1,
    backgroundColor: COLORS.secondary,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 16,
    borderRadius: 12,
    marginLeft: 8,
    shadowColor: COLORS.secondary,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
    elevation: 4,
  },
  buyNowText: {
    color: COLORS.white,
    fontSize: 16,
    fontWeight: '700',
    marginLeft: 8,
  },
  disabledButton: {
    backgroundColor: COLORS.gray[400],
    shadowOpacity: 0,
    elevation: 0,
  },
  bottomSpacing: {
    height: 80,
  },

  // Related Products
  relatedProductsSection: {
    paddingHorizontal: 16,
    paddingVertical: 16,
    backgroundColor: COLORS.white,
    marginTop: 8,
    marginHorizontal: 16,
    borderRadius: 12,
    shadowColor: COLORS.black,
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  viewAllButton: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  viewAllText: {
    fontSize: 14,
    fontWeight: '600',
    color: COLORS.primary,
    marginRight: 4,
  },
  relatedLoadingContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 20,
  },
  relatedLoadingText: {
    marginLeft: 8,
    fontSize: 14,
    color: COLORS.gray[600],
  },
  relatedProductsList: {
    paddingRight: 16,
  },
  relatedProductItem: {
    width: 160,
    marginRight: 12,
    backgroundColor: COLORS.gray[50],
    borderRadius: 12,
    overflow: 'hidden',
    shadowColor: COLORS.black,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  relatedProductImageContainer: {
    position: 'relative',
    height: 120,
  },
  relatedProductImage: {
    width: '100%',
    height: '100%',
    backgroundColor: COLORS.gray[100],
  },
  relatedDiscountBadge: {
    position: 'absolute',
    top: 8,
    left: 8,
    backgroundColor: COLORS.secondary,
    borderRadius: 8,
    paddingHorizontal: 6,
    paddingVertical: 2,
  },
  relatedDiscountText: {
    color: COLORS.white,
    fontSize: 10,
    fontWeight: '700',
  },
  relatedProductInfo: {
    padding: 12,
  },
  relatedProductName: {
    fontSize: 13,
    fontWeight: '600',
    color: COLORS.gray[800],
    lineHeight: 17,
    marginBottom: 4,
  },
  relatedProductBrand: {
    fontSize: 11,
    color: COLORS.gray[500],
    marginBottom: 8,
  },
  relatedPriceContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  relatedSalePrice: {
    fontSize: 14,
    fontWeight: '700',
    color: COLORS.secondary,
    marginRight: 8,
  },
  relatedOriginalPrice: {
    fontSize: 11,
    color: COLORS.gray[500],
    textDecorationLine: 'line-through',
  },
  relatedRatingContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  relatedStars: {
    flexDirection: 'row',
    marginRight: 4,
  },
  relatedRatingText: {
    fontSize: 11,
    color: COLORS.gray[600],
  },

  // Service Guarantees
  guaranteesSection: {
    paddingHorizontal: 16,
    paddingVertical: 16,
    backgroundColor: COLORS.white,
    marginTop: 8,
    marginHorizontal: 16,
    borderRadius: 12,
    shadowColor: COLORS.black,
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  guaranteesList: {
    marginTop: 8,
  },
  guaranteeItem: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.gray[200],
  },
  guaranteeIcon: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: COLORS.primary + '20',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
    marginTop: 2,
  },
  guaranteeContent: {
    flex: 1,
  },
  guaranteeText: {
    fontSize: 13,
    color: COLORS.gray[800],
    lineHeight: 18,
    marginBottom: 4,
    fontWeight: '500',
  },
  guaranteeLink: {
    alignSelf: 'flex-start',
  },
  guaranteeLinkText: {
    fontSize: 11,
    color: COLORS.primary,
    textDecorationLine: 'underline',
    fontWeight: '600',
  },
});