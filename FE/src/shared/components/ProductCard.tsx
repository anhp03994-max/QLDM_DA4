import React, { useRef, useEffect } from 'react';
import { View, Text, Image, StyleSheet, Animated, Pressable } from 'react-native';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { Product } from '@/core/api/productService';
import { formatVietnamCurrency } from '@/shared/utils/currency';
import { getFirstImageUrl } from '@/shared/utils/imageUtils';
import useWishlist from '@/shared/hooks/useWishlist';

// Modern Color Palette
const COLORS = {
  primary: '#2563eb',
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

interface ProductCardProps {
  product: Product;
}

export const ProductCard: React.FC<ProductCardProps> = ({ product }) => {
  const { isInWishlist, toggleWishlist } = useWishlist();
  const salePrice = product.GiaGoc * (1 - (product.GiamGia || 0) / 100);
  const isWishlisted = isInWishlist(product.SanPhamID);

  
  const imageUrl = getFirstImageUrl(product.HinhAnh);

  // Animation refs
  const scaleAnim = useRef(new Animated.Value(1)).current;
  const wishlistAnim = useRef(new Animated.Value(1)).current;
  const fadeAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.timing(fadeAnim, {
      toValue: 1,
      duration: 300,
      useNativeDriver: true,
    }).start();
  }, [fadeAnim]);

  const handlePress = () => {
    Animated.sequence([
      Animated.timing(scaleAnim, {
        toValue: 0.95,
        duration: 100,
        useNativeDriver: true,
      }),
      Animated.timing(scaleAnim, {
        toValue: 1,
        duration: 100,
        useNativeDriver: true,
      }),
    ]).start(() => {
      router.push(`/(tabs)/${product.SanPhamID}`);
    });
  };

  const handleWishlist = async () => {
    try {
      Animated.sequence([
        Animated.timing(wishlistAnim, {
          toValue: 1.3,
          duration: 150,
          useNativeDriver: true,
        }),
        Animated.timing(wishlistAnim, {
          toValue: 1,
          duration: 150,
          useNativeDriver: true,
        }),
      ]).start();
      
      await toggleWishlist(product.SanPhamID);
    } catch (error) {
      console.error('Error toggling wishlist:', error);
      // Không hiển thị error để tránh crash UI
    }
  };

  const hasDiscount = (product.GiamGia || 0) > 0;
  const discountAmount = product.GiaGoc - salePrice;

  return (
    <Animated.View style={{ opacity: fadeAnim }}>
      <Animated.View style={[styles.card, { transform: [{ scale: scaleAnim }] }]}>
        <Pressable onPress={handlePress} style={styles.cardPressable}>
      <View style={styles.imageContainer}>
        <Image
          source={{ uri: imageUrl }}
          style={styles.image}
          resizeMode="cover"
        />
        {hasDiscount && (
          <View style={styles.discountBadge}>
            <Ionicons name="flash" size={10} color="#fff" />
            <Text style={styles.discountText}>{product.GiamGia}%</Text>
          </View>
        )}
        {/* Wishlist button */}
        <Pressable
          style={[styles.wishlistButton, isWishlisted && styles.wishlistButtonActive]}
          onPress={handleWishlist}
        >
          <Animated.View style={{ transform: [{ scale: wishlistAnim }] }}>
            <Ionicons
              name={isWishlisted ? "heart" : "heart-outline"}
              size={16}
              color={isWishlisted ? COLORS.secondary : COLORS.gray[500]}
            />
          </Animated.View>
        </Pressable>
      </View>

      <View style={styles.content}>
        {/* Brand */}
        {product.ThuongHieu && (
          <Text style={styles.brand}>{product.ThuongHieu}</Text>
        )}

        {/* Product Name */}
        <Text style={styles.name} numberOfLines={2}>{product.TenSanPham}</Text>

        {/* Rating */}
        <View style={styles.ratingContainer}>
          <View style={styles.stars}>
            {[1, 2, 3, 4, 5].map((star) => (
              <Ionicons
                key={star}
                name="star"
                size={12}
                color={star <= 4 ? COLORS.warning : COLORS.gray[300]}
              />
            ))}
          </View>
          <Text style={styles.ratingText}>(4.0)</Text>
        </View>

        {/* Price */}
        <View style={styles.priceContainer}>
          <View style={styles.priceRow}>
            <Text style={styles.salePrice}>{formatVietnamCurrency(salePrice)}</Text>
            {hasDiscount && (
              <View style={styles.discountInfo}>
                <Text style={styles.originalPrice}>{formatVietnamCurrency(product.GiaGoc)}</Text>
                <Text style={styles.savingAmount}>Tiết kiệm {formatVietnamCurrency(discountAmount)}</Text>
              </View>
            )}
          </View>
        </View>

        {/* Warranty & Features */}
        <View style={styles.featuresContainer}>
          <View style={styles.feature}>
            <Ionicons name="shield-checkmark" size={12} color={COLORS.success} />
            <Text style={styles.featureText}>BH {product.BaoHanhThang}T</Text>
          </View>
          <View style={styles.feature}>
            <Ionicons name="flash" size={12} color={COLORS.warning} />
            <Text style={styles.featureText}>Giao nhanh</Text>
          </View>
        </View>

        {/* Stock Quantity */}
        <View style={styles.stockContainer}>
          <View style={styles.stockBadge}>
            <Ionicons name="cube" size={12} color={(product.SoLuongTon ?? 0) > 0 ? COLORS.success : COLORS.secondary} />
            <Text style={[styles.stockText, { color: (product.SoLuongTon ?? 0) > 0 ? COLORS.success : COLORS.secondary }]}>
              {(product.SoLuongTon ?? 0) > 0 ? `${product.SoLuongTon} còn lại` : `Hết hàng (${product.SoLuongTon ?? 'null'})`}
            </Text>
          </View>
        </View>
        </View>
        </Pressable>
      </Animated.View>
    </Animated.View>
  );
};

const styles = StyleSheet.create({
  card: {
    backgroundColor: COLORS.white,
    borderRadius: 16,
    shadowColor: COLORS.black,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 12,
    elevation: 6,
    flex: 1,
    overflow: 'hidden',
  },
  cardPressable: {
    flex: 1,
  },
  imageContainer: {
    position: 'relative',
    backgroundColor: '#f8f9fa',
  },
  image: {
    width: '100%',
    height: 160,
    backgroundColor: '#f0f2f5',
  },
  discountBadge: {
    position: 'absolute',
    top: 8,
    left: 8,
    backgroundColor: COLORS.secondary,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
    flexDirection: 'row',
    alignItems: 'center',
    shadowColor: COLORS.secondary,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 4,
    elevation: 3,
  },
  discountText: {
    color: '#fff',
    fontSize: 10,
    fontWeight: '700',
    marginLeft: 2,
  },
  wishlistButton: {
    position: 'absolute',
    top: 8,
    right: 8,
    backgroundColor: 'rgba(255, 255, 255, 0.9)',
    borderRadius: 16,
    width: 36,
    height: 36,
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
  },
  wishlistButtonActive: {
    backgroundColor: 'rgba(220, 53, 69, 0.1)',
    borderWidth: 1,
    borderColor: 'rgba(220, 53, 69, 0.3)',
  },
  content: {
    padding: 12,
    flex: 1,
  },
  brand: {
    fontSize: 10,
    color: '#6b7280',
    fontWeight: '500',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginBottom: 4,
  },
  name: {
    fontSize: 14,
    fontWeight: '600',
    color: '#1f2937',
    marginBottom: 8,
    lineHeight: 18,
    minHeight: 36,
  },
  ratingContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  stars: {
    flexDirection: 'row',
    marginRight: 6,
  },
  ratingText: {
    fontSize: 11,
    color: '#6b7280',
    fontWeight: '500',
  },
  priceContainer: {
    marginBottom: 8,
  },
  priceRow: {
    alignItems: 'flex-start',
  },
  salePrice: {
    fontSize: 16,
    fontWeight: '700',
    color: COLORS.secondary,
    marginBottom: 2,
  },
  discountInfo: {
    alignItems: 'flex-start',
  },
  originalPrice: {
    fontSize: 12,
    color: '#9ca3af',
    textDecorationLine: 'line-through',
    marginBottom: 2,
  },
  savingAmount: {
    fontSize: 10,
    color: COLORS.success,
    fontWeight: '600',
    backgroundColor: 'rgba(16, 185, 129, 0.1)',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6,
    overflow: 'hidden',
  },
  featuresContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 4,
  },
  feature: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#f9fafb',
    paddingHorizontal: 6,
    paddingVertical: 3,
    borderRadius: 6,
    flex: 1,
    marginHorizontal: 1,
  },
  featureText: {
    fontSize: 9,
    color: '#4b5563',
    fontWeight: '600',
    marginLeft: 3,
  },
  stockContainer: {
    marginTop: 8,
    alignItems: 'flex-start',
  },
  stockBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(16, 185, 129, 0.1)',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: 'rgba(16, 185, 129, 0.2)',
  },
  stockText: {
    fontSize: 10,
    fontWeight: '600',
    marginLeft: 4,
  },
});