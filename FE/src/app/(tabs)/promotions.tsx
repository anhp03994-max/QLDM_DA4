import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  ActivityIndicator,
  RefreshControl,
  Alert,
  TouchableOpacity,
} from 'react-native';
import { Stack, router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { promotionService, KhuyenMai } from '@/core/api/promotionService';
import PromotionCard from '@/shared/components/PromotionCard';

const PRIMARY_COLOR = '#004d99';
const ACCENT_COLOR = '#dc3545';

export default function PromotionsScreen() {
  const [promotions, setPromotions] = useState<KhuyenMai[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  // Load danh sách khuyến mãi
  const loadPromotions = async (showRefreshing = false) => {
    try {
      if (showRefreshing) {
        setRefreshing(true);
      } else {
        setLoading(true);
      }
      
      const data = await promotionService.getActivePromotions();
      setPromotions(data || []);
      
      // Hiển thị thông báo nếu đang sử dụng dữ liệu mẫu
      if (data && data.length > 0 && data[0]?.KhuyenMaiID?.includes('fallback')) {
        setTimeout(() => {
          Alert.alert(
            '📡 Chế độ Offline', 
            'Hiện đang hiển thị dữ liệu mẫu do không thể kết nối tới server. Vui lòng kiểm tra kết nối mạng và thử lại.',
            [{ text: 'OK', style: 'default' }]
          );
        }, 1000);
      }
      
    } catch (error: any) {
      // Hiển thị thông báo lỗi thân thiện
      const errorMessage = error?.message || 'Không thể tải danh sách khuyến mãi';
      
      Alert.alert(
        'Có lỗi xảy ra', 
        errorMessage,
        [
          { text: 'Thử lại', onPress: () => loadPromotions() },
          { text: 'Bỏ qua', style: 'cancel' }
        ]
      );
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    loadPromotions();
  }, []);

  // Xử lý khi chọn áp dụng mã
  const handleApplyPromotion = (code: string) => {
    Alert.alert(
      'Áp dụng mã khuyến mãi',
      `Bạn có muốn áp dụng mã ${code} không?\nBạn sẽ được chuyển đến giỏ hàng để thực hiện thanh toán.`,
      [
        { text: 'Hủy', style: 'cancel' },
        {
          text: 'Áp dụng',
          onPress: () => {
            // Chuyển đến trang checkout với mã khuyến mãi
            router.push({
              pathname: '/(tabs)/cart',
              params: { promotionCode: code }
            });
          }
        }
      ]
    );
  };

  // Render header thống kê
  const renderHeader = () => (
    <View style={styles.header}>
      <View style={styles.headerContent}>
        <View style={styles.headerInfo}>
          <Ionicons name="pricetag" size={24} color={PRIMARY_COLOR} />
          <Text style={styles.headerTitle}>Mã khuyến mãi</Text>
        </View>
        <Text style={styles.headerSubtitle}>
          {promotions.length} mã khuyến mãi có sẵn
        </Text>
      </View>
      
      <TouchableOpacity 
        style={styles.refreshButton}
        onPress={() => loadPromotions(true)}
      >
        <Ionicons name="refresh" size={20} color={PRIMARY_COLOR} />
      </TouchableOpacity>
    </View>
  );

  // Render empty state
  const renderEmptyState = () => (
    <View style={styles.emptyContainer}>
      <Ionicons name="pricetag-outline" size={64} color="#ccc" />
      <Text style={styles.emptyTitle}>Chưa có mã khuyến mãi</Text>
      <Text style={styles.emptyText}>
        Hiện tại chưa có mã khuyến mãi nào có sẵn.
        Vui lòng quay lại sau.
      </Text>
      <TouchableOpacity
        style={styles.retryButton}
        onPress={() => loadPromotions()}
      >
        <Text style={styles.retryButtonText}>Thử lại</Text>
      </TouchableOpacity>
    </View>
  );

  // Render item
  const renderPromotionItem = ({ item }: { item: KhuyenMai }) => (
    <PromotionCard
      promotion={item}
      showApplyButton={true}
      onApply={handleApplyPromotion}
    />
  );

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color={PRIMARY_COLOR} />
        <Text style={styles.loadingText}>Đang tải khuyến mãi...</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <Stack.Screen
        options={{
          title: 'Khuyến mãi',
          headerStyle: { backgroundColor: '#fff' },
          headerTintColor: PRIMARY_COLOR,
        }}
      />

      <FlatList
        data={promotions}
        renderItem={renderPromotionItem}
        keyExtractor={(item) => item.KhuyenMaiID}
        contentContainerStyle={styles.listContainer}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => loadPromotions(true)}
            colors={[PRIMARY_COLOR]}
            tintColor={PRIMARY_COLOR}
          />
        }
        ListHeaderComponent={renderHeader}
        ListEmptyComponent={renderEmptyState}
        ItemSeparatorComponent={() => <View style={styles.separator} />}
      />

      {/* Floating action button để đi đến giỏ hàng */}
      <TouchableOpacity
        style={styles.floatingButton}
        onPress={() => router.push('/(tabs)/cart')}
      >
        <Ionicons name="cart" size={24} color="#fff" />
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f5f5',
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#f5f5f5',
  },
  loadingText: {
    marginTop: 12,
    fontSize: 16,
    color: '#666',
  },
  listContainer: {
    padding: 16,
    paddingBottom: 80, // Space for floating button
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: '#fff',
    padding: 16,
    borderRadius: 12,
    marginBottom: 16,
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
  },
  headerContent: {
    flex: 1,
  },
  headerInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 4,
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#333',
    marginLeft: 8,
  },
  headerSubtitle: {
    fontSize: 14,
    color: '#666',
  },
  refreshButton: {
    padding: 8,
    borderRadius: 8,
    backgroundColor: '#f8f9fa',
  },
  separator: {
    height: 8,
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 32,
    paddingVertical: 64,
  },
  emptyTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: '#333',
    marginTop: 16,
    marginBottom: 8,
  },
  emptyText: {
    fontSize: 14,
    color: '#666',
    textAlign: 'center',
    lineHeight: 20,
    marginBottom: 24,
  },
  retryButton: {
    backgroundColor: PRIMARY_COLOR,
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 8,
  },
  retryButtonText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '600',
  },
  floatingButton: {
    position: 'absolute',
    bottom: 20,
    right: 20,
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: PRIMARY_COLOR,
    justifyContent: 'center',
    alignItems: 'center',
    elevation: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
  },
});