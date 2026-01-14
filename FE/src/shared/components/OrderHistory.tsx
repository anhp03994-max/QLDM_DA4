import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  ActivityIndicator,
  RefreshControl,
  Image,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { orderService, Order, getStatusColor, getStatusText, formatOrderDate } from '@/core/api/orderService';
import { useAuth } from '@/shared/context/AuthContext';
import { router } from 'expo-router';
import { formatVietnamCurrency, toNumber } from '@/shared/utils/currency';
import { getFirstImageUrl } from '@/shared/utils/imageUtils';
import { useConfirmation } from '@/shared/hooks';
import { ConfirmationDialog } from './ConfirmationDialog';

const COLORS = {
  primary: '#004d99',
  success: '#10b981',
  warning: '#f59e0b',
  error: '#ef4444',
  background: '#f8f9fa',
  surface: '#ffffff',
  text: '#1f2937',
  textSecondary: '#6b7280',
  border: '#e5e7eb',
};

interface OrderHistoryProps {
  limit?: number;
  showHeader?: boolean;
}

export const OrderHistory: React.FC<OrderHistoryProps> = ({
  limit,
  showHeader = true
}) => {
  const { user } = useAuth();
  const { confirmation, showCancelConfirmation, showSuccessMessage, showErrorMessage } = useConfirmation();
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [loadingOrderId, setLoadingOrderId] = useState<string | null>(null);
  const [expandedOrders, setExpandedOrders] = useState<Set<string>>(new Set());
  const [itemsByOrder, setItemsByOrder] = useState<Record<string, any[]>>({});
  const [loadingItemsId, setLoadingItemsId] = useState<string | null>(null);

  const loadOrders = React.useCallback(async (isRefreshing = false) => {
    if (!user?.UserID) return;

    try {
      if (isRefreshing) {
        setRefreshing(true);
      } else {
        setLoading(true);
      }

      const orderData = await orderService.getOrdersByCustomer(user.UserID);
      let processedOrders = orderData || [];


      if (limit) {
        processedOrders = processedOrders.slice(0, limit);
      }

      setOrders(processedOrders);
    } catch {
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [user?.UserID, limit]);

  const resolveImage = (src?: string) => {
    if (!src) return undefined;
    return getFirstImageUrl(src);
  };

  useEffect(() => {
    if (user?.UserID) loadOrders();
  }, [user?.UserID, loadOrders]);

  // Using utility functions from orderService

  const handleOrderPress = async (order: Order) => {
    // Prevent double-click while loading
    if (loadingOrderId) return;

    try {
      setLoadingOrderId(order.DonHangID);

      // Get order items with product details
      const orderItems = await orderService.getOrderItemsWithProducts(order.DonHangID);

      router.push({
        pathname: '/order-success',
        params: {
          orderId: order.DonHangID,
          maDonHang: order.DonHangID,
          cartItems: JSON.stringify(orderItems), // Pass product details
          fromHistory: 'true' // Flag to indicate this is from order history
        }
      });
    } catch {
      // Fallback: navigate without product details
      router.push({
        pathname: '/order-success',
        params: {
          orderId: order.DonHangID,
          maDonHang: order.DonHangID,
          fromHistory: 'true'
        }
      });
    } finally {
      setLoadingOrderId(null);
    }
  };

  const handleCancelOrder = (order: Order) => {
    showCancelConfirmation(async () => {
      const success = await orderService.cancelOrder(order.DonHangID);
      if (success) {
        showSuccessMessage('Đơn hàng đã được hủy');
        loadOrders();
      } else {
        showErrorMessage('Không thể hủy đơn hàng');
      }
    });
  };


  // Calculate total amount with proper fallback logic
  const calculateDisplayTotal = (order: Order): number => {
    // Convert values to numbers for calculations
    const thanhTien = toNumber(order.ThanhTien);
    const tongTien = toNumber(order.TongTien);
    const giamGia = toNumber(order.GiamGia);
    const phiVanChuyen = toNumber(order.PhiVanChuyen);
    const giaTriKhuyenMai = toNumber(order.GiaTriKhuyenMai);

    // If ThanhTien (final amount) is available and valid, use it
    if (thanhTien > 0) {
      return thanhTien;
    }

    // If TongTien (original total) is available, calculate final amount
    if (tongTien > 0) {
      const discountAmount = giamGia || giaTriKhuyenMai || 0;
      const calculatedTotal = Math.max(0, tongTien + phiVanChuyen - discountAmount);
      return calculatedTotal;
    }

    return 0;
  };

  const renderOrderItem = ({ item }: { item: Order }) => {
    const isExpanded = expandedOrders.has(item.DonHangID);
    const orderItems = itemsByOrder[item.DonHangID] || [];

    // Tính displayTotal: nếu đã expand và có orderItems thì tính từ items (giống checkout)
    // Nếu chưa expand thì dùng TongTien từ database
    let displayTotal = 0;
    if (isExpanded && orderItems.length > 0) {
      // THỐNG NHẤT VỚI CHECKOUT: Tính từ orderItems
      const subtotal = orderItems.reduce((sum, oi) => {
        const giaGoc = toNumber(oi.GiaGoc || oi.price || 0);
        const giamGia = toNumber(oi.GiamGia || 0);
        const salePrice = giaGoc * (1 - giamGia / 100);
        const soLuong = oi.SoLuong || oi.quantity || 1;
        return sum + (salePrice * soLuong);
      }, 0);
      const promotionDiscount = toNumber(item.GiaTriKhuyenMai || item.GiamGia || 0);
      displayTotal = Math.max(0, Math.round(subtotal - promotionDiscount));
    } else {
      // Chưa expand: dùng TongTien từ database
      displayTotal = calculateDisplayTotal(item);
    }

    return (
      <View style={styles.orderCard}>
        <View style={styles.orderHeaderSmall}>
          <View style={styles.leftSummaryNoThumb}>
            <Text style={styles.orderId}>#{item.DonHangID.slice(-8).toUpperCase()}</Text>
            <Text style={styles.orderDate}>{formatOrderDate(item.NgayDat || item.NgayTao)}</Text>
          </View>

          <View style={styles.rightSummary}>
            <View style={[styles.statusBadge, { backgroundColor: getStatusColor(item.TrangThai) + '20' }]}>
              <Text style={[styles.statusText, { color: getStatusColor(item.TrangThai) }]}>{getStatusText(item.TrangThai)}</Text>
            </View>
            <TouchableOpacity style={styles.expandButton} onPress={() => toggleExpand(item)}>
              {loadingItemsId === item.DonHangID ? <ActivityIndicator size="small" color={COLORS.primary} /> : <Ionicons name={isExpanded ? 'chevron-up' : 'chevron-down'} size={20} color={COLORS.textSecondary} />}
            </TouchableOpacity>
          </View>
        </View>

        <View style={styles.orderDetailsRow}>
          <Text style={styles.totalAmountSmall}>
            {displayTotal > 0 ? formatVietnamCurrency(displayTotal) :
              (typeof item.TongTien === 'number' && item.TongTien > 0) ? formatVietnamCurrency(item.TongTien) : 'Đang cập nhật'}
          </Text>
          <Text style={styles.itemCountText}>
            {orderItems.length > 0 ? `${orderItems.length} sản phẩm` :
              (item as any).SoLuong ? `${(item as any).SoLuong} sản phẩm` : 'Chưa có thông tin'}
          </Text>
        </View>

        <View style={styles.orderActionsRow}>
          <View style={{ flexDirection: 'row', gap: 8 }}>
            {(item.TrangThai.toLowerCase() === 'chuaxuly' || item.TrangThai.toLowerCase() === 'pending') && (
              <TouchableOpacity style={styles.cancelButton} onPress={() => handleCancelOrder(item)}>
                <Text style={styles.cancelButtonText}>Hủy</Text>
              </TouchableOpacity>
            )}

            <TouchableOpacity style={styles.viewButton} onPress={() => handleOrderPress(item)}>
              <Text style={styles.viewButtonText}>Chi tiết</Text>
            </TouchableOpacity>
          </View>

          <TouchableOpacity style={styles.reorderButton} onPress={() => router.push('/(tabs)')}>
            <Text style={styles.reorderButtonText}>Mua lại</Text>
          </TouchableOpacity>
        </View>

        {isExpanded && (
          <View style={styles.itemsContainer}>
            {orderItems.length === 0 ? (
              <Text style={styles.emptyItemsText}>Không có chi tiết sản phẩm</Text>
            ) : (
              <>
                {orderItems.map((oi) => {
                  // ƯU TIÊN: Dùng DonGia từ database (backend đã tính đúng giá sale)
                  // Chỉ tính từ GiaGoc nếu không có DonGia
                  const donGia = toNumber(oi.DonGia || oi.donGia);
                  const giaGoc = toNumber(oi.GiaGoc || oi.price || 0);
                  const giamGia = toNumber(oi.GiamGia || 0);

                  // Nếu có DonGia thì dùng, không thì tính từ GiaGoc
                  const salePrice = donGia > 0 ? donGia : giaGoc * (1 - giamGia / 100);
                  const soLuong = oi.SoLuong || oi.quantity || 1;

                  return (
                    <View key={oi.GioHangID || oi.SanPhamID || oi.id} style={styles.itemRow}>
                      {oi.HinhAnh ? (
                        <Image source={{ uri: resolveImage(oi.HinhAnh) }} style={styles.itemThumb} />
                      ) : (
                        <View style={styles.itemThumbPlaceholder} />
                      )}
                      <View style={styles.itemMeta}>
                        <Text style={styles.itemName} numberOfLines={2}>{oi.TenSanPham || oi.name || 'Sản phẩm'}</Text>
                        <Text style={styles.itemDetail}>{formatVietnamCurrency(salePrice)} x {soLuong}</Text>
                        <Text style={styles.itemTotal}>{formatVietnamCurrency(salePrice * soLuong)}</Text>
                      </View>
                    </View>
                  );
                })}

                {/* Payment Details */}
                <View style={styles.paymentDetailsContainer}>
                  {(() => {
                    const promotionDiscount = toNumber(item.GiaTriKhuyenMai || item.GiamGia || 0);

                    // Backend lưu TongTien = SUBTOTAL (chưa trừ khuyến mãi)
                    // Vậy: subtotal = TongTien, total = TongTien - promotionDiscount
                    const subtotal = toNumber(item.TongTien) || 0;
                    const total = Math.max(0, subtotal - promotionDiscount);



                    return (
                      <>
                        <View style={styles.paymentDetailRow}>
                          <Text style={styles.paymentDetailLabel}>Tạm tính</Text>
                          <Text style={styles.paymentDetailValue}>
                            {formatVietnamCurrency(subtotal)}
                          </Text>
                        </View>

                        <View style={styles.paymentDetailRow}>
                          <Text style={styles.paymentDetailLabel}>Phí vận chuyển</Text>
                          <Text style={[styles.paymentDetailValue, { color: '#52c41a', fontWeight: 'bold' }]}>Miễn phí</Text>
                        </View>

                        {promotionDiscount > 0 && (
                          <View style={styles.paymentDetailRow}>
                            <Text style={[styles.paymentDetailLabel, { color: COLORS.success }]}>Giảm giá khuyến mãi</Text>
                            <Text style={[styles.paymentDetailValue, { color: COLORS.success, fontWeight: '600' }]}>
                              - {formatVietnamCurrency(promotionDiscount)}
                            </Text>
                          </View>
                        )}

                        <View style={styles.paymentSeparator} />

                        <View style={styles.paymentDetailRow}>
                          <Text style={styles.paymentTotalLabel}>Tổng cộng</Text>
                          <Text style={styles.paymentTotalValue}>{formatVietnamCurrency(total)}</Text>
                        </View>

                        <View style={styles.paymentSeparator} />

                        <View style={styles.paymentDetailRow}>
                          <Text style={styles.paymentDetailLabel}>Phương thức thanh toán</Text>
                          <Text style={styles.paymentMethodValue}>
                            {item.PhuongThucThanhToan === 'COD'
                              ? 'Thanh toán khi nhận hàng'
                              : item.PhuongThucThanhToan === 'ViDienTu'
                                ? 'Ví điện tử MoMo'
                                : item.PhuongThucThanhToan === 'TheNganHang'
                                  ? 'Thẻ ngân hàng'
                                  : 'Chuyển khoản'}
                          </Text>
                        </View>
                      </>
                    );
                  })()}
                </View>
              </>
            )}
          </View>
        )}
      </View>
    );
  };

  const toggleExpand = async (order: Order) => {
    const id = order.DonHangID;
    const isExpanded = expandedOrders.has(id);

    if (isExpanded) {
      const next = new Set(expandedOrders);
      next.delete(id);
      setExpandedOrders(next);
      return;
    }

    // expand
    if (itemsByOrder[id]) {
      setExpandedOrders(new Set(expandedOrders).add(id));
      return;
    }

    try {
      setLoadingItemsId(id);
      const orderItems = await orderService.getOrderItemsWithProducts(id);
      setItemsByOrder(prev => ({ ...prev, [id]: orderItems || [] }));
      setExpandedOrders(new Set(expandedOrders).add(id));
    } catch {
      // ignore
    } finally {
      setLoadingItemsId(null);
    }
  };

  // Tabs for statuses (use the backend status keys)
  const STATUSES = ['ChuaXuLy', 'DangGiao', 'HoanThanh', 'Huy'];
  const STATUS_LABELS: Record<string, string> = {
    ChuaXuLy: 'Chờ xử lý',
    DangGiao: 'Đang giao',
    HoanThanh: 'Hoàn thành',
    Huy: 'Đã hủy',
  };

  const groupedOrders = orders.reduce<Record<string, Order[]>>((acc, o) => {
    const key = (o.TrangThai || '') as string;
    if (!acc[key]) acc[key] = [];
    acc[key].push(o);
    return acc;
  }, {});

  const [selectedTab, setSelectedTab] = useState<string>(STATUSES[0]);
  const ordersForTab = groupedOrders[selectedTab] || [];



  const renderEmptyState = () => (
    <View style={styles.emptyContainer}>
      <Ionicons name="receipt-outline" size={64} color="#ccc" />
      <Text style={styles.emptyTitle}>Chưa có đơn hàng</Text>
      <Text style={styles.emptyText}>
        Bạn chưa có đơn hàng nào. Hãy bắt đầu mua sắm ngay!
      </Text>
      <TouchableOpacity
        style={styles.shopButton}
        onPress={() => router.push('/(tabs)')}
      >
        <Text style={styles.shopButtonText}>Mua sắm ngay</Text>
      </TouchableOpacity>
    </View>
  );

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color={COLORS.primary} />
        <Text style={styles.loadingText}>Đang tải đơn hàng...</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      {showHeader && (
        <View style={styles.header}>
          <Text style={styles.headerTitle}>Đơn hàng của tôi</Text>
          {orders.length > 0 && (
            <View style={styles.headerSubtitleContainer}>
              <Text style={styles.headerSubtitle}>
                Tổng: {orders.length} đơn hàng • {ordersForTab.length} đơn ở tab hiện tại
              </Text>
              <TouchableOpacity
                style={styles.refreshButton}
                onPress={() => loadOrders(true)}
                disabled={refreshing}
              >
                <Ionicons
                  name="refresh"
                  size={16}
                  color={refreshing ? COLORS.textSecondary : COLORS.primary}
                />
              </TouchableOpacity>
            </View>
          )}
        </View>
      )}

      <View style={styles.listContainer}>
        {orders.length === 0 ? (
          renderEmptyState()
        ) : (
          <>
            <View style={styles.tabsWrapper}>
              <FlatList
                data={STATUSES}
                horizontal
                showsHorizontalScrollIndicator={false}
                keyExtractor={(item) => item}
                contentContainerStyle={styles.tabsContainer}
                renderItem={({ item: s }) => {
                  const count = (groupedOrders[s] || []).length;
                  const active = s === selectedTab;
                  return (
                    <TouchableOpacity
                      key={s}
                      style={[styles.tabButton, active && styles.tabButtonActive]}
                      onPress={() => setSelectedTab(s)}
                    >
                      <Text style={[styles.tabText, active && styles.tabTextActive]}>{STATUS_LABELS[s]}</Text>
                      <View style={styles.tabCount}><Text style={styles.tabCountText}>{count}</Text></View>
                    </TouchableOpacity>
                  );
                }}
              />
            </View>

            <FlatList
              data={ordersForTab}
              renderItem={renderOrderItem}
              keyExtractor={(item) => item.DonHangID}
              showsVerticalScrollIndicator={true}
              refreshControl={
                <RefreshControl
                  refreshing={refreshing}
                  onRefresh={() => loadOrders(true)}
                  colors={[COLORS.primary]}
                  tintColor={COLORS.primary}
                />
              }
              ListEmptyComponent={() => (
                <View style={styles.emptyTabContainer}>
                  <Ionicons name="receipt-outline" size={48} color="#ccc" />
                  <Text style={styles.emptyTabText}>Không có đơn ở trạng thái &quot;{STATUS_LABELS[selectedTab]}&quot;</Text>
                  <Text style={styles.emptyTabSubtext}>Hãy chọn tab khác để xem đơn hàng</Text>
                </View>
              )}
              ListFooterComponent={() => (
                <View style={styles.listFooter}>
                  <Text style={styles.footerText}>
                    {ordersForTab.length > 0 ? `Hiển thị ${ordersForTab.length} đơn hàng` : ''}
                  </Text>
                </View>
              )}
              removeClippedSubviews={false}
              maxToRenderPerBatch={50}
              windowSize={51}
              initialNumToRender={50}
              contentContainerStyle={styles.flatListContent}
              style={styles.flatList}
            />
          </>
        )}
      </View>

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
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
    minHeight: '100%',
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
  header: {
    padding: 16,
    backgroundColor: COLORS.surface,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: COLORS.text,
  },
  headerSubtitleContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 4,
  },
  headerSubtitle: {
    fontSize: 14,
    color: COLORS.textSecondary,
    flex: 1,
  },
  refreshButton: {
    padding: 4,
    marginLeft: 8,
  },
  listContainer: {
    flex: 1,
    padding: 16,
  },
  flatList: {
    flex: 1,
  },
  flatListContent: {
    flexGrow: 1,
    paddingBottom: 20,
  },
  separator: {
    height: 8,
  },
  orderCard: {
    backgroundColor: COLORS.surface,
    borderRadius: 12,
    padding: 16,
    marginBottom: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 2,
    minHeight: 120,
  },
  orderHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 12,
  },
  orderInfo: {
    flex: 1,
  },
  orderId: {
    fontSize: 16,
    fontWeight: '600',
    color: COLORS.text,
  },
  orderDate: {
    fontSize: 14,
    color: COLORS.textSecondary,
    marginTop: 2,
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
  orderDetails: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-end',
  },
  priceInfo: {
    flex: 1,
  },
  totalAmount: {
    fontSize: 18,
    fontWeight: '700',
    color: COLORS.primary,
  },
  promotionText: {
    fontSize: 12,
    color: COLORS.success,
    marginTop: 2,
  },
  orderActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  cancelButton: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: COLORS.error,
  },
  cancelButtonText: {
    fontSize: 12,
    color: COLORS.error,
    fontWeight: '600',
  },
  viewButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 6,
    backgroundColor: COLORS.primary + '10',
    gap: 4,
  },
  viewButtonText: {
    fontSize: 12,
    color: COLORS.primary,
    fontWeight: '600',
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
    color: COLORS.text,
    marginTop: 16,
    marginBottom: 8,
  },
  emptyText: {
    fontSize: 14,
    color: COLORS.textSecondary,
    textAlign: 'center',
    lineHeight: 20,
    marginBottom: 24,
  },
  shopButton: {
    backgroundColor: COLORS.primary,
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 8,
  },
  shopButtonText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '600',
  },
  tabsWrapper: { marginBottom: 12 },
  tabsContainer: {
    flexDirection: 'row',
    paddingHorizontal: 16,
    gap: 8,
    paddingVertical: 4
  },
  tabButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 8,
    paddingHorizontal: 12,
    backgroundColor: '#fff',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: COLORS.border,
    minWidth: 100,
    justifyContent: 'center'
  },
  tabButtonActive: { backgroundColor: COLORS.primary + '10', borderColor: COLORS.primary },
  tabText: { fontSize: 13, color: COLORS.text, fontWeight: '600', marginRight: 8 },
  tabTextActive: { color: COLORS.primary },
  tabCount: { backgroundColor: COLORS.primary, paddingHorizontal: 6, paddingVertical: 2, borderRadius: 10 },
  tabCountText: { color: '#fff', fontSize: 12, fontWeight: '700' },
  emptyItemsText: { color: COLORS.textSecondary, fontSize: 13 },
  emptyTabContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 40,
    paddingHorizontal: 20,
  },
  emptyTabText: {
    fontSize: 16,
    fontWeight: '600',
    color: COLORS.text,
    marginTop: 12,
    textAlign: 'center',
  },
  emptyTabSubtext: {
    fontSize: 14,
    color: COLORS.textSecondary,
    marginTop: 4,
    textAlign: 'center',
  },
  listFooter: {
    paddingVertical: 20,
    alignItems: 'center',
  },
  footerText: {
    fontSize: 12,
    color: COLORS.textSecondary,
  },
  orderHeaderSmall: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 },
  leftSummary: { flexDirection: 'row', alignItems: 'center', flex: 1 },
  leftSummaryNoThumb: { flexDirection: 'column', justifyContent: 'center', flex: 1 },
  rightSummary: { flexDirection: 'row', alignItems: 'center' },
  orderDetailsRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 },
  totalAmountSmall: { fontSize: 16, fontWeight: '700', color: COLORS.primary },
  itemCountText: { fontSize: 13, color: COLORS.textSecondary },
  orderActionsRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 8 },
  reorderButton: { paddingHorizontal: 12, paddingVertical: 8, borderRadius: 8, backgroundColor: COLORS.primary + '08' },
  reorderButtonText: { color: COLORS.primary, fontWeight: '700' },
  itemsContainer: { marginTop: 12, borderTopWidth: 1, borderTopColor: COLORS.border, paddingTop: 12 },
  itemRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 10 },
  itemThumb: { width: 56, height: 56, borderRadius: 8, marginRight: 12, backgroundColor: '#fff' },
  itemThumbPlaceholder: { width: 56, height: 56, borderRadius: 8, marginRight: 12, backgroundColor: '#f0f2f5' },
  itemMeta: { flex: 1 },
  itemName: { fontSize: 14, color: COLORS.text, fontWeight: '600' },
  itemPricing: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 4 },
  itemPrice: { fontSize: 14, color: COLORS.primary, fontWeight: '700' },
  itemOriginalPrice: { fontSize: 12, color: COLORS.textSecondary, textDecorationLine: 'line-through' },
  itemDetail: { fontSize: 12, color: COLORS.textSecondary, marginTop: 4 },
  itemQty: { fontSize: 12, color: COLORS.textSecondary, marginTop: 4 },
  itemTotal: { fontSize: 14, color: COLORS.primary, fontWeight: '700', marginTop: 4 },
  expandButton: { padding: 8, marginLeft: 6 },
  paymentDetailsContainer: {
    marginTop: 16,
    paddingTop: 16,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
    gap: 12,
  },
  paymentDetailRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center'
  },
  paymentDetailLabel: {
    fontSize: 14,
    color: COLORS.textSecondary
  },
  paymentDetailValue: {
    fontSize: 14,
    fontWeight: '500',
    color: COLORS.text
  },
  paymentSeparator: {
    height: 1,
    backgroundColor: COLORS.border,
    marginVertical: 4
  },
  paymentTotalLabel: {
    fontSize: 16,
    fontWeight: '700',
    color: COLORS.text
  },
  paymentTotalValue: {
    fontSize: 16,
    fontWeight: '700',
    color: COLORS.primary
  },
  paymentMethodValue: {
    fontSize: 14,
    fontWeight: '600',
    color: COLORS.text
  },
});