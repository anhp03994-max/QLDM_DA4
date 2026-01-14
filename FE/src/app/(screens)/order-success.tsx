import React, { useEffect, useState, useMemo, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
  Dimensions,
  Image,
  FlatList,
} from 'react-native';
import { Stack, router, useLocalSearchParams } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { SafeAreaView } from 'react-native-safe-area-context';
import { orderService, Order, getStatusColor, getStatusText } from '@/core/api/orderService';
import { useAuth } from '@/shared/context/AuthContext';
import apiClient from '@/core/api/client';
import { formatVietnamCurrency, toNumber } from '@/shared/utils/currency';
import { getFirstImageUrl } from '@/shared/utils/imageUtils';

const { width } = Dimensions.get('window');

const COLORS = {
  primary: '#004d99',
  success: '#10b981',
  background: '#f8f9fa',
  surface: '#ffffff',
  text: '#1f2937',
  textSecondary: '#6b7280',
  border: '#e5e7eb',
};

export default function OrderSuccessScreen() {
  const { user } = useAuth();
  const params = useLocalSearchParams<{ orderId?: string | string[]; maDonHang?: string; cartItems?: string; fromHistory?: string; fromPayment?: string; resultCode?: string }>();
  const [order, setOrder] = useState<Order | null>(null);
  const [loading, setLoading] = useState(true);
  const [purchasedItems, setPurchasedItems] = useState<any[]>([]); // Items to display on success page

  // Extract actual orderId (handle array case from MoMo redirect)
  const actualOrderId = Array.isArray(params.orderId) ? params.orderId[0] : params.orderId;

  useEffect(() => {
    console.log('OrderSuccessScreen params:', params);
    console.log('Actual orderId:', actualOrderId);

    // Parse cart items if available
    if (params.cartItems) {
      try {
        const items = JSON.parse(params.cartItems);
        setPurchasedItems(items);
      } catch (error) {
        console.error('Failed to parse cartItems:', error);
        // Failed to parse cart items
      }
    }

    if (actualOrderId) {
      loadOrderDetails();
    } else {
      // Nếu không có orderId, tạo order info từ params
      setOrder({
        DonHangID: actualOrderId || '',
        KhachHangID: user?.UserID || '',
        HoTen: user?.HoTen || '',
        SoDienThoai: user?.SoDienThoai || '',
        DiaChi: user?.DiaChi || '',
        PhuongThucThanhToan: 'COD',
        TongTien: 0,
        PhiVanChuyen: 0,
        TrangThai: 'ChuaXuLy',
        NgayTao: new Date().toISOString(),
      } as Order);
      setLoading(false);
    }
  }, [actualOrderId, params.cartItems, params.maDonHang]); // Use actualOrderId instead of params.orderId

  // Load order data from AsyncStorage if fromPayment=true and API fails
  useEffect(() => {
    const loadFromStorage = async () => {
      if (params.fromPayment === 'true' && actualOrderId && !order) {
        try {
          const AsyncStorage = require('@react-native-async-storage/async-storage').default;
          const savedData = await AsyncStorage.getItem(`order_${actualOrderId}`);

          if (savedData) {
            const data = JSON.parse(savedData);
            console.log('Loaded order data from AsyncStorage:', data);

            // Parse orderData
            if (data.orderData) {
              const orderData = JSON.parse(data.orderData);
              setOrder({
                DonHangID: actualOrderId,
                KhachHangID: orderData.khachHangId || user?.UserID || '',
                HoTen: orderData.hoTen || user?.HoTen || '',
                SoDienThoai: orderData.soDienThoai || user?.SoDienThoai || '',
                DiaChi: orderData.diaChi || user?.DiaChi || '',
                PhuongThucThanhToan: orderData.phuongThucThanhToan || 'MOMO',
                TongTien: orderData.tongTien || 0,
                PhiVanChuyen: orderData.phiVanChuyen || 0,
                GiaTriKhuyenMai: orderData.giaTriKhuyenMai || 0,
                TrangThai: 'ChuaXuLy',
                NgayTao: new Date().toISOString(),
                GhiChu: orderData.ghiChu || '',
              } as Order);
            }

            // Parse cartItems
            if (data.cartItems) {
              const items = JSON.parse(data.cartItems);
              setPurchasedItems(items);
            }

            // Clean up AsyncStorage
            await AsyncStorage.removeItem(`order_${actualOrderId}`);
            console.log('Cleaned up AsyncStorage for orderId:', actualOrderId);
          }
        } catch (error) {
          console.error('Error loading from AsyncStorage:', error);
        }
      }
    };

    // Delay to allow API load to complete first
    const timer = setTimeout(loadFromStorage, 2000);
    return () => clearTimeout(timer);
  }, [params.fromPayment, actualOrderId, order, user]);

  // Separate effect to handle user data updates without causing infinite loop
  useEffect(() => {
    if (user && order && !params.orderId) {
      // Update order with user info if we have user data but no API order
      setOrder(prevOrder => ({
        ...prevOrder!,
        KhachHangID: user.UserID,
        HoTen: user.HoTen || prevOrder!.HoTen,
        SoDienThoai: user.SoDienThoai || prevOrder!.SoDienThoai,
        DiaChi: user.DiaChi || prevOrder!.DiaChi,
      }));
    }
  }, [user?.UserID]); // Only depend on UserID to minimize re-runs

  const loadOrderDetails = async () => {
    if (!actualOrderId) {
      setLoading(false);
      return;
    }

    setLoading(true);
    try {
      console.log(`Loading order details for orderId: ${actualOrderId}`);
      const orderData = await orderService.getOrderDetails(actualOrderId);
      if (orderData) {
        console.log('Order data loaded:', JSON.stringify(orderData, null, 2));
        setOrder(orderData);

        // Fetch thông tin sản phẩm để lấy GiamGia
        const items = orderData.chiTiet || [];
        const itemsWithDiscount = await Promise.all(
          items.map(async (item: any) => {
            try {
              // Fetch product info to get GiamGia
              const productResponse = await apiClient.get(`/sanpham/${item.SanPhamID}`);
              const product = productResponse.data;

              return {
                ...item,
                GiamGia: product.GiamGia || 0, // Lấy GiamGia từ sản phẩm
              };
            } catch (error) {
              console.error(`Failed to fetch product ${item.SanPhamID}:`, error);
              return item; // Giữ nguyên nếu fetch fail
            }
          })
        );

        setPurchasedItems(itemsWithDiscount);
      } else {
        console.log('No order data returned for orderId:', actualOrderId);
      }
    } catch (error) {
      console.error('Failed to load order details:', error);
      // Failed to load order details
      // Create fallback order data if API fails
      setOrder({
        DonHangID: actualOrderId,
        KhachHangID: user?.UserID || '',
        HoTen: user?.HoTen || '',
        SoDienThoai: user?.SoDienThoai || '',
        DiaChi: user?.DiaChi || '',
        PhuongThucThanhToan: 'COD',
        TongTien: 0,
        PhiVanChuyen: 0,
        TrangThai: 'ChuaXuLy',
        NgayTao: new Date().toISOString(),
      } as Order);
    } finally {
      setLoading(false);
    }
  };

  const handleContinueShopping = useCallback(() => {
    router.replace('/(tabs)');
  }, []);

  const handleViewOrders = useCallback(() => {
    router.push('/order-history');
  }, []);

  // Memoize screen options to prevent re-renders
  const screenOptions = useMemo(() => ({
    title: params.fromHistory === 'true'
      ? 'Chi tiết đơn hàng'
      : params.fromPayment === 'true'
        ? 'Thanh toán thành công'
        : 'Đặt hàng thành công',
    headerStyle: { backgroundColor: COLORS.surface },
    headerTintColor: COLORS.text,
    headerLeft: params.fromHistory === 'true' ? undefined : () => null, // Show back button for history view
    gestureEnabled: params.fromHistory === 'true', // Enable swipe back for history view
  }), [params.fromHistory, params.fromPayment]);


  if (loading) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={COLORS.primary} />
          <Text style={styles.loadingText}>Đang tải thông tin đơn hàng...</Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <Stack.Screen options={screenOptions} />

      <ScrollView style={styles.scrollView} showsVerticalScrollIndicator={false}>
        {/* Success Header */}
        <View style={styles.successHeader}>
          <View style={styles.successIcon}>
            <Ionicons
              name={params.fromHistory === 'true' ? 'receipt' : 'checkmark-circle'}
              size={80}
              color={params.fromHistory === 'true' ? COLORS.primary : COLORS.success}
            />
          </View>
          <Text style={styles.successTitle}>
            {params.fromHistory === 'true'
              ? 'Chi tiết đơn hàng'
              : params.fromPayment === 'true'
                ? 'Thanh toán thành công!'
                : 'Đặt hàng thành công!'}
          </Text>
          <Text style={styles.successMessage}>
            {params.fromHistory === 'true'
              ? 'Thông tin chi tiết về đơn hàng của bạn'
              : params.fromPayment === 'true'
                ? 'Cảm ơn bạn đã thanh toán qua MoMo. Đơn hàng của bạn đang được xử lý.'
                : 'Cảm ơn bạn đã đặt hàng. Chúng tôi sẽ liên hệ xác nhận trong thời gian sớm nhất.'
            }
          </Text>
        </View>

        {/* Order Info Card */}
        <View style={styles.card}>
          <View style={styles.cardHeader}>
            <Ionicons name="receipt-outline" size={24} color={COLORS.primary} />
            <Text style={styles.cardTitle}>Thông tin đơn hàng</Text>
          </View>

          <View style={styles.orderInfo}>
            <View style={styles.infoRow}>
              <Text style={styles.infoLabel}>Mã đơn hàng:</Text>
              <Text style={styles.infoValue}>{params.maDonHang || order?.DonHangID || 'Đang cập nhật'}</Text>
            </View>

            <View style={styles.infoRow}>
              <Text style={styles.infoLabel}>Ngày đặt:</Text>
              <Text style={styles.infoValue}>
                {order?.NgayTao ? new Date(order.NgayTao).toLocaleDateString('vi-VN') : new Date().toLocaleDateString('vi-VN')}
              </Text>
            </View>

            <View style={styles.infoRow}>
              <Text style={styles.infoLabel}>Trạng thái:</Text>
              <View style={[styles.statusBadge, { backgroundColor: getStatusColor(order?.TrangThai || 'ChuaXuLy') + '20' }]}>
                <Text style={[styles.statusText, { color: getStatusColor(order?.TrangThai || 'ChuaXuLy') }]}>
                  {getStatusText(order?.TrangThai || 'ChuaXuLy')}
                </Text>
              </View>
            </View>
          </View>
        </View>

        {/* Shipping Info Card */}
        {order && (
          <View style={styles.card}>
            <View style={styles.cardHeader}>
              <Ionicons name="location-outline" size={24} color={COLORS.primary} />
              <Text style={styles.cardTitle}>Thông tin giao hàng</Text>
            </View>

            <View style={styles.shippingInfo}>
              <Text style={styles.customerName}>{order.HoTen}</Text>
              <Text style={styles.customerPhone}>{order.SoDienThoai}</Text>
              <Text style={styles.customerAddress}>{order.DiaChi}</Text>
              {order.GhiChu && (
                <Text style={styles.orderNote}>Ghi chú: {order.GhiChu}</Text>
              )}
            </View>
          </View>
        )}

        {/* Purchased Items Card */}
        {purchasedItems.length > 0 && (
          <View style={styles.card}>
            <View style={styles.cardHeader}>
              <Ionicons name="bag-outline" size={24} color={COLORS.primary} />
              <Text style={styles.cardTitle}>Sản phẩm đã mua ({purchasedItems.length})</Text>
            </View>

            <View style={styles.purchasedItemsList}>
              {purchasedItems.map((item, index) => {
                // LOG: Xem cấu trúc đầy đủ của item
                if (index === 0) {
                  console.log('[ORDER-SUCCESS] Item structure:', JSON.stringify(item, null, 2));
                  console.log('[ORDER-SUCCESS] Item keys:', Object.keys(item));
                }

                // ƯU TIÊN: Dùng DonGia từ database (backend đã tính đúng giá sale)
                // Chỉ tính từ GiaGoc nếu không có DonGia
                const donGia = toNumber(item.DonGia || item.donGia);
                const giaGoc = toNumber(item.GiaGoc);
                const giamGia = toNumber(item.GiamGia) || 0;

                // Nếu có DonGia thì dùng, không thì tính từ GiaGoc
                const salePrice = donGia > 0 ? donGia : giaGoc * (1 - giamGia / 100);

                // LOG: Debug giá sản phẩm
                console.log(`[ORDER-SUCCESS] ${item.TenSanPham}:`, {
                  DonGia_raw: item.DonGia,
                  DonGia_converted: donGia,
                  GiaGoc_raw: item.GiaGoc,
                  GiaGoc_converted: giaGoc,
                  GiamGia_raw: item.GiamGia,
                  GiamGia_converted: giamGia,
                  SoLuong: item.SoLuong,
                  salePrice,
                  total: salePrice * item.SoLuong
                });

                // Use utility function to get first image URL
                const imageUrl = getFirstImageUrl(item.HinhAnh);

                return (
                  <View key={item.SanPhamID || index} style={styles.purchasedItem}>
                    {imageUrl ? (
                      <Image
                        source={{ uri: imageUrl }}
                        style={styles.productImage}
                        onError={() => {/* Failed to load image */ }}
                      />
                    ) : (
                      <View style={[styles.productImage, styles.placeholderImage]}>
                        <Ionicons name="image-outline" size={32} color="#ccc" />
                      </View>
                    )}
                    <View style={styles.productInfo}>
                      <Text style={styles.productName} numberOfLines={2}>
                        {item.TenSanPham}
                      </Text>
                      <Text style={styles.productDetail}>
                        {formatVietnamCurrency(salePrice)} x {item.SoLuong}
                      </Text>
                      <Text style={styles.productTotal}>
                        {formatVietnamCurrency(salePrice * item.SoLuong)}
                      </Text>
                    </View>
                  </View>
                );
              })}
            </View>
          </View>
        )}

        {/* Payment Details Card */}
        {order && (() => {
          const promotionDiscount = toNumber(order.GiaTriKhuyenMai || order.GiamGia || 0);

          // Backend lưu TongTien = SUBTOTAL (chưa trừ khuyến mãi)
          // Vậy: subtotal = TongTien, total = TongTien - promotionDiscount
          const subtotal = toNumber(order.TongTien) || 0;
          const total = Math.max(0, subtotal - promotionDiscount);
          const shipping = 0; // Miễn phí vận chuyển

          // LOG: Debug tổng tiền
          console.log('[ORDER-SUCCESS] Payment Summary:', {
            subtotal,
            shipping,
            promotionDiscount,
            total,
            order_TongTien: order.TongTien,
            order_GiaTriKhuyenMai: order.GiaTriKhuyenMai,
            order_GiamGia: order.GiamGia
          });

          return (
            <View style={styles.card}>
              <View style={styles.cardHeader}>
                <Ionicons name="card-outline" size={24} color={COLORS.primary} />
                <Text style={styles.cardTitle}>Chi tiết thanh toán</Text>
              </View>

              <View style={styles.paymentDetails}>
                <View style={styles.detailRow}>
                  <Text style={styles.detailLabel}>Tạm tính</Text>
                  <Text style={styles.detailValue}>
                    {formatVietnamCurrency(subtotal)}
                  </Text>
                </View>

                <View style={styles.detailRow}>
                  <Text style={styles.detailLabel}>Phí vận chuyển</Text>
                  <Text style={[styles.detailValue, { color: '#52c41a', fontWeight: 'bold' }]}>Miễn phí</Text>
                </View>

                {promotionDiscount > 0 && (
                  <View style={styles.detailRow}>
                    <Text style={[styles.detailLabel, styles.discountLabel]}>Giảm giá</Text>
                    <Text style={[styles.detailValue, styles.discountValue]}>
                      - {formatVietnamCurrency(promotionDiscount)}
                    </Text>
                  </View>
                )}

                <View style={styles.separator} />

                <View style={styles.detailRow}>
                  <Text style={styles.totalLabel}>Tổng cộng</Text>
                  <Text style={styles.totalValue}>{formatVietnamCurrency(total)}</Text>
                </View>

                <View style={styles.separator} />

                <View style={styles.paymentMethodRow}>
                  <Text style={styles.detailLabel}>Phương thức thanh toán</Text>
                  <Text style={styles.paymentMethodValue}>
                    {order.PhuongThucThanhToan === 'COD'
                      ? 'Thanh toán khi nhận hàng'
                      : order.PhuongThucThanhToan === 'ViDienTu'
                        ? 'Ví điện tử MoMo'
                        : order.PhuongThucThanhToan === 'TheNganHang'
                          ? 'Thẻ ngân hàng'
                          : 'Chuyển khoản'}
                  </Text>
                </View>
              </View>
            </View>
          );
        })()}

        {/* Action Buttons */}
        <View style={styles.actionButtons}>
          {params.fromHistory === 'true' ? (
            // Buttons for order history view
            <>
              <TouchableOpacity style={styles.primaryButton} onPress={handleViewOrders}>
                <Ionicons name="arrow-back-outline" size={20} color="#fff" />
                <Text style={styles.primaryButtonText}>Quay lại lịch sử</Text>
              </TouchableOpacity>

              <TouchableOpacity style={styles.secondaryButton} onPress={handleContinueShopping}>
                <Ionicons name="storefront-outline" size={20} color={COLORS.primary} />
                <Text style={styles.secondaryButtonText}>Tiếp tục mua sắm</Text>
              </TouchableOpacity>
            </>
          ) : (
            // Buttons for order success view
            <>
              <TouchableOpacity style={styles.primaryButton} onPress={handleContinueShopping}>
                <Ionicons name="storefront-outline" size={20} color="#fff" />
                <Text style={styles.primaryButtonText}>Tiếp tục mua sắm</Text>
              </TouchableOpacity>

              <TouchableOpacity style={styles.secondaryButton} onPress={handleViewOrders}>
                <Ionicons name="list-outline" size={20} color={COLORS.primary} />
                <Text style={styles.secondaryButtonText}>Xem lịch sử đơn hàng</Text>
              </TouchableOpacity>
            </>
          )}
        </View>

        <View style={{ height: 40 }} />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    marginTop: 16,
    fontSize: 16,
    color: COLORS.textSecondary,
  },
  scrollView: {
    flex: 1,
  },
  successHeader: {
    alignItems: 'center',
    paddingVertical: 40,
    paddingHorizontal: 20,
    backgroundColor: COLORS.surface,
  },
  successIcon: {
    marginBottom: 20,
  },
  successTitle: {
    fontSize: 28,
    fontWeight: '700',
    color: COLORS.text,
    marginBottom: 12,
  },
  successMessage: {
    fontSize: 16,
    color: COLORS.textSecondary,
    textAlign: 'center',
    lineHeight: 24,
  },
  card: {
    backgroundColor: COLORS.surface,
    marginHorizontal: 16,
    marginTop: 16,
    borderRadius: 12,
    padding: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 2,
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
  },
  cardTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: COLORS.text,
    marginLeft: 8,
  },
  orderInfo: {
    gap: 12,
  },
  infoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  infoLabel: {
    fontSize: 14,
    color: COLORS.textSecondary,
  },
  infoValue: {
    fontSize: 14,
    fontWeight: '500',
    color: COLORS.text,
  },
  statusBadge: {
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 12,
  },
  statusText: {
    fontSize: 12,
    fontWeight: '600',
    textTransform: 'uppercase',
  },
  totalAmount: {
    fontSize: 16,
    fontWeight: '700',
    color: COLORS.primary,
  },
  shippingInfo: {
    gap: 8,
  },
  customerName: {
    fontSize: 16,
    fontWeight: '600',
    color: COLORS.text,
  },
  customerPhone: {
    fontSize: 14,
    color: COLORS.textSecondary,
  },
  customerAddress: {
    fontSize: 14,
    color: COLORS.text,
    lineHeight: 20,
  },
  orderNote: {
    fontSize: 14,
    color: COLORS.textSecondary,
    fontStyle: 'italic',
    marginTop: 4,
  },
  paymentInfo: {
    gap: 8,
  },
  paymentMethod: {
    fontSize: 14,
    fontWeight: '500',
    color: COLORS.text,
  },
  promotionCode: {
    fontSize: 14,
    color: COLORS.success,
  },
  actionButtons: {
    marginHorizontal: 16,
    marginTop: 32,
    gap: 12,
  },
  primaryButton: {
    backgroundColor: COLORS.primary,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 16,
    borderRadius: 12,
    gap: 8,
  },
  primaryButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
  secondaryButton: {
    backgroundColor: 'transparent',
    borderWidth: 2,
    borderColor: COLORS.primary,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 14,
    borderRadius: 12,
    gap: 8,
  },
  secondaryButtonText: {
    color: COLORS.primary,
    fontSize: 16,
    fontWeight: '600',
  },
  // Purchased items styles
  purchasedItemsList: {
    gap: 16,
  },
  purchasedItem: {
    flexDirection: 'row',
    backgroundColor: COLORS.background,
    borderRadius: 8,
    padding: 12,
    alignItems: 'flex-start',
  },
  productImage: {
    width: 80,
    height: 80,
    borderRadius: 8,
    marginRight: 12,
    backgroundColor: '#f0f0f0',
  },
  productInfo: {
    flex: 1,
    gap: 6,
  },
  productName: {
    fontSize: 16,
    fontWeight: '600',
    color: COLORS.text,
    lineHeight: 22,
  },
  productPricing: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  productPrice: {
    fontSize: 16,
    fontWeight: '700',
    color: COLORS.primary,
  },
  originalPrice: {
    fontSize: 14,
    color: COLORS.textSecondary,
    textDecorationLine: 'line-through',
  },
  productDetail: {
    fontSize: 14,
    color: COLORS.textSecondary,
    marginTop: 4,
  },
  productQuantity: {
    fontSize: 14,
    color: COLORS.textSecondary,
  },
  productTotal: {
    fontSize: 16,
    fontWeight: '700',
    color: COLORS.primary,
    marginTop: 4,
  },
  placeholderImage: {
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#f5f5f5',
  },
  paymentDetails: {
    gap: 14,
  },
  detailRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  detailLabel: {
    fontSize: 15,
    color: COLORS.textSecondary,
  },
  detailValue: {
    fontSize: 15,
    fontWeight: '500',
    color: COLORS.text,
  },
  discountLabel: {
    color: COLORS.success,
  },
  discountValue: {
    color: COLORS.success,
    fontWeight: '600',
  },
  separator: {
    height: 1,
    backgroundColor: COLORS.border,
    marginVertical: 8,
  },
  totalLabel: {
    fontSize: 18,
    fontWeight: '700',
    color: COLORS.text,
  },
  totalValue: {
    fontSize: 18,
    fontWeight: '700',
    color: COLORS.primary,
  },
  paymentMethodRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 8,
  },
  paymentMethodValue: {
    fontSize: 15,
    fontWeight: '600',
    color: COLORS.text,
  },
});