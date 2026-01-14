import React, { useCallback } from 'react';
import { View, Text, StyleSheet, FlatList, TouchableOpacity, Image, ActivityIndicator, RefreshControl } from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useWishlist, useConfirmation } from '@/shared/hooks';
import { formatVietnamCurrency } from '@/shared/utils/currency';
import { getFirstImageUrl } from '@/shared/utils/imageUtils';
import { ConfirmationDialog } from '@/shared/components/ConfirmationDialog';

export default function WishlistScreen() {
  const { 
    wishlistItems, 
    wishlistCount, 
    isLoading, 
    error, 
    removeFromWishlist, 
    refreshWishlist,
    forceRefresh
  } = useWishlist();
  
  const { confirmation, showDeleteConfirmation, showSuccessMessage, showErrorMessage } = useConfirmation();

  const handleRemoveFromWishlist = useCallback((yeuThichID: string, tenSanPham: string) => {
    showDeleteConfirmation(
      tenSanPham,
      async () => {
        const success = await removeFromWishlist(yeuThichID);
        if (success) {
          showSuccessMessage('Đã xóa sản phẩm khỏi danh sách yêu thích');
        } else {
          showErrorMessage('Không thể xóa sản phẩm. Vui lòng thử lại');
        }
      },
      'khỏi danh sách yêu thích'
    );
  }, [removeFromWishlist, showDeleteConfirmation, showSuccessMessage, showErrorMessage]);

  const handleProductPress = useCallback((sanPhamID: string) => {
    router.push(`/(tabs)/${sanPhamID}`);
  }, []);

  const renderWishlistItem = useCallback(({ item }: any) => {
    const imageUrl = getFirstImageUrl(item.HinhAnh) || 'https://via.placeholder.com/150';
    const discountPercent = item.GiamGia >= 1000 
      ? Math.round((item.GiamGia / parseFloat(item.GiaGoc)) * 100)
      : Math.round(item.GiamGia);

    return (
      <View style={styles.itemContainer}>
        <TouchableOpacity 
          style={styles.productTouchable}
          onPress={() => handleProductPress(item.SanPhamID)}
          activeOpacity={0.7}
        >
          <View style={styles.imageContainer}>
            <Image 
              source={{ uri: imageUrl }} 
              style={styles.productImage}
              resizeMode="cover"
            />
            {item.GiamGia > 0 && (
              <View style={styles.discountBadgeOnImage}>
                <Text style={styles.discountBadgeText}>-{discountPercent}%</Text>
              </View>
            )}
          </View>
          
          <View style={styles.productInfo}>
            <Text style={styles.productName} numberOfLines={2}>
              {item.TenSanPham}
            </Text>
            
            <Text style={styles.productBrand} numberOfLines={1}>
              {item.ThuongHieu} • {item.Model}
            </Text>

            <View style={styles.priceRow}>
              <View style={styles.priceContainer}>
                <Text style={styles.currentPrice}>
                  {formatVietnamCurrency(item.GiaHienTai)}
                </Text>
                {item.GiamGia > 0 && (
                  <Text style={styles.originalPrice}>
                    {formatVietnamCurrency(parseFloat(item.GiaGoc))}
                  </Text>
                )}
              </View>
            </View>
          </View>
        </TouchableOpacity>

        <TouchableOpacity 
          style={styles.favoriteButton}
          onPress={() => handleRemoveFromWishlist(item.YeuThichID, item.TenSanPham)}
          activeOpacity={0.7}
        >
          <MaterialIcons name="favorite" size={24} color="#ff4444" />
        </TouchableOpacity>
      </View>
    );
  }, [handleProductPress, handleRemoveFromWishlist]);

  if (isLoading && wishlistItems.length === 0) {
    return (
      <View style={styles.centerContainer}>
        <ActivityIndicator size="large" color="#0066cc" />
        <Text style={styles.loadingText}>Đang tải danh sách yêu thích...</Text>
      </View>
    );
  }

  if (error) {
    return (
      <View style={styles.centerContainer}>
        <MaterialIcons name="error-outline" size={48} color="#ff4444" />
        <Text style={styles.errorText}>{error}</Text>
        <TouchableOpacity style={styles.retryButton} onPress={refreshWishlist}>
          <Text style={styles.retryButtonText}>Thử lại</Text>
        </TouchableOpacity>
      </View>
    );
  }

  if (wishlistCount === 0) {
    return (
      <View style={styles.centerContainer}>
        <MaterialIcons name="favorite-border" size={80} color="#ddd" />
        <Text style={styles.emptyTitle}>Chưa có sản phẩm yêu thích</Text>
        <Text style={styles.emptySubtitle}>
          Hãy thêm sản phẩm vào danh sách yêu thích để xem lại sau
        </Text>
        <TouchableOpacity 
          style={styles.browseButton}
          onPress={() => router.push('/(tabs)/')}
        >
          <Text style={styles.browseButtonText}>Khám phá sản phẩm</Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <View style={styles.headerLeft}>
          <Text style={styles.headerTitle}>Danh sách yêu thích</Text>
          <Text style={styles.headerCount}>({wishlistCount} sản phẩm)</Text>
        </View>
        <TouchableOpacity 
          style={styles.refreshButton}
          onPress={forceRefresh}
          disabled={isLoading}
        >
          <MaterialIcons 
            name="refresh" 
            size={24} 
            color={isLoading ? "#ccc" : "#0066cc"} 
          />
        </TouchableOpacity>
      </View>

      <FlatList
        data={wishlistItems}
        renderItem={renderWishlistItem}
        keyExtractor={(item) => item.YeuThichID}
        contentContainerStyle={styles.listContainer}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={isLoading}
            onRefresh={refreshWishlist}
            colors={['#0066cc']}
          />
        }
      />
      
      {/* Confirmation Dialog */}
      <ConfirmationDialog
        visible={confirmation.visible}
        title={confirmation.title}
        message={confirmation.message}
        confirmText={confirmation.confirmText}
        cancelText={confirmation.cancelText}
        type={confirmation.type}
        onConfirm={confirmation.onConfirm}
        onCancel={confirmation.onCancel}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f5f5',
  },
  centerContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#fff',
    padding: 24,
  },
  header: {
    backgroundColor: '#fff',
    padding: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderBottomWidth: 1,
    borderBottomColor: '#eee',
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: '#333',
  },
  headerCount: {
    fontSize: 16,
    color: '#666',
    marginLeft: 8,
  },
  refreshButton: {
    padding: 8,
    borderRadius: 20,
    backgroundColor: '#f0f0f0',
  },
  listContainer: {
    padding: 12,
  },
  itemContainer: {
    position: 'relative',
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 12,
    marginBottom: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  productTouchable: {
    flexDirection: 'row',
  },
  imageContainer: {
    position: 'relative',
    width: 110,
    height: 110,
  },
  productImage: {
    width: 110,
    height: 110,
    borderRadius: 8,
    backgroundColor: '#f0f0f0',
  },
  discountBadgeOnImage: {
    position: 'absolute',
    top: 6,
    left: 6,
    backgroundColor: '#ff4444',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
  },
  discountBadgeText: {
    color: '#fff',
    fontSize: 11,
    fontWeight: '700',
  },
  productInfo: {
    flex: 1,
    marginLeft: 12,
    justifyContent: 'space-between',
  },
  productName: {
    fontSize: 15,
    fontWeight: '600',
    color: '#333',
    lineHeight: 20,
    marginBottom: 6,
  },
  productBrand: {
    fontSize: 13,
    color: '#666',
    marginBottom: 8,
  },
  priceRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 'auto',
  },
  priceContainer: {
    flexDirection: 'column',
    alignItems: 'flex-start',
  },
  currentPrice: {
    fontSize: 18,
    fontWeight: '700',
    color: '#ff4444',
    marginBottom: 2,
  },
  originalPrice: {
    fontSize: 14,
    color: '#999',
    textDecorationLine: 'line-through',
  },
  favoriteButton: {
    position: 'absolute',
    top: 8,
    right: 8,
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#fff',
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  loadingText: {
    marginTop: 12,
    fontSize: 14,
    color: '#666',
  },
  errorText: {
    marginTop: 12,
    fontSize: 14,
    color: '#ff4444',
    textAlign: 'center',
  },
  retryButton: {
    marginTop: 16,
    backgroundColor: '#0066cc',
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 8,
  },
  retryButtonText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '600',
  },
  emptyTitle: {
    fontSize: 20,
    fontWeight: '700',
    marginTop: 16,
    marginBottom: 8,
    color: '#333',
  },
  emptySubtitle: {
    fontSize: 14,
    color: '#666',
    textAlign: 'center',
    marginBottom: 24,
  },
  browseButton: {
    backgroundColor: '#0066cc',
    paddingHorizontal: 32,
    paddingVertical: 14,
    borderRadius: 8,
  },
  browseButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
});

