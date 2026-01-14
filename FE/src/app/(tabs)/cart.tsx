import React, { useState, useEffect, useCallback } from 'react';
import { View, Text, StyleSheet, FlatList, Image, TouchableOpacity, ActivityIndicator } from 'react-native';
import apiClient from '@/core/api/client';
import { emit } from '@/shared/utils/eventBus';
import { useAuth } from '@/shared/context/AuthContext';
import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect } from '@react-navigation/native';
import { router } from 'expo-router';
import { formatVietnamCurrency } from '@/shared/utils/currency';
import { getFirstImageUrl } from '@/shared/utils/imageUtils';
import { checkInventoryBeforeAdd } from '@/core/api/cartService';
import { useConfirmation } from '@/shared/hooks';
import { ConfirmationDialog } from '@/shared/components/ConfirmationDialog';

type CartItem = {
  GioHangID: string;
  KhachHangID: string;
  SanPhamID: string;
  SoLuong: number;
  NgayTao: string;
  TenSanPham: string;
  GiaGoc: number;
  GiamGia: number;
  HinhAnh: string | string[];
};

// ...existing code...
const PRIMARY_COLOR = '#004d99';
const ACCENT_COLOR = '#dc3545';

export default function CartScreen() {
  const { user } = useAuth();
  const { confirmation, showDeleteConfirmation, showSuccessMessage, showErrorMessage } = useConfirmation();
  const [cart, setCart] = useState<CartItem[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [selectedItems, setSelectedItems] = useState<Set<string>>(new Set());
  const [selectAll, setSelectAll] = useState<boolean>(false);

  // Fetch cart data from backend
  const fetchCart = useCallback(async () => {
    if (!user?.UserID) {
      setCart([]);
      setSelectedItems(new Set());
      setSelectAll(false);
      setLoading(false);
      return;
    }
    
    try {
      setLoading(true);
      
      // Use correct endpoint: GET /giohang/:khachHangID
      const response = await apiClient.get(`/giohang/${user.UserID}`);
      
      if (Array.isArray(response.data)) {
        setCart(response.data);
        // Auto-select all items when cart loads
        const allItemIds = new Set(response.data.map((item: CartItem) => item.SanPhamID));
        setSelectedItems(allItemIds);
        setSelectAll(response.data.length > 0);
      } else {
        setCart([]);
        setSelectedItems(new Set());
        setSelectAll(false);
      }
      
    } catch (error: any) {
      
      // Try to get error message from response
      const errorMsg = error?.response?.data?.message || error?.message || 'Không thể tải giỏ hàng';
      
      // Only show error if not 404 (cart might be empty)
      if (error?.response?.status !== 404) {
        showErrorMessage(errorMsg);
      }
      setCart([]);
      setSelectedItems(new Set());
      setSelectAll(false);
    } finally {
      setLoading(false);
    }
  }, [user?.UserID, showErrorMessage]);

  // Refresh cart when screen is focused
  useFocusEffect(
    useCallback(() => {
      fetchCart();
    }, [fetchCart])
  );

  // Also refresh when user changes
  useEffect(() => {
    fetchCart();
  }, [fetchCart]);

  const increaseQty = async (sanPhamId: string) => {
    if (!user?.UserID) return;
    
    const item = cart.find(i => i.SanPhamID === sanPhamId);
    if (!item) return;
    
    const newQty = item.SoLuong + 1;
    
    // Check inventory before updating
    try {
      const inventoryCheck = await checkInventoryBeforeAdd(sanPhamId, newQty);
      
      if (!inventoryCheck.available) {
        if (inventoryCheck.isTimeout) {
          // Timeout message - could be logged for debugging
          console.log(`⚠️ Không thể kiểm tra tồn kho cho sản phẩm ${item.TenSanPham}. Vui lòng kiểm tra kết nối mạng và thử lại.`);
        }
        
        // No error message shown to user
        return;
      }
    } catch {
      // Continue with update if inventory check fails
    }
    
    // Update UI optimistically
    setCart(cart.map(i => 
      i.SanPhamID === sanPhamId ? { ...i, SoLuong: newQty } : i
    ));
    
    try {
      // Use correct endpoint: PUT /giohang/:gioHangID with { SoLuong }
      await apiClient.put(`/giohang/${item.GioHangID}`, { SoLuong: newQty });
      
      // No need to revert since optimistic update was successful
      // notify header/count listeners
      emit('cartUpdated');
    } catch {
      // Revert UI
      setCart(cart.map(i => 
        i.SanPhamID === sanPhamId ? { ...i, SoLuong: item.SoLuong } : i
      ));
      showErrorMessage('Không thể cập nhật số lượng');
    }
  };

  const decreaseQty = async (sanPhamId: string) => {
    if (!user?.UserID) return;
    
    const item = cart.find(i => i.SanPhamID === sanPhamId);
    if (!item) return;
    
    if (item.SoLuong <= 1) {
      // If quantity is 1, remove item instead
      removeItem(sanPhamId);
      return;
    }
    
    const newQty = item.SoLuong - 1;
    
    // Update UI optimistically
    setCart(cart.map(i => 
      i.SanPhamID === sanPhamId ? { ...i, SoLuong: newQty } : i
    ));
    
    try {
      // Use correct endpoint: PUT /giohang/:gioHangID with { SoLuong }
      await apiClient.put(`/giohang/${item.GioHangID}`, { SoLuong: newQty });
      
      // No need to revert since optimistic update was successful
      // notify header/count listeners
      emit('cartUpdated');
    } catch {
      // Revert UI
      setCart(cart.map(i => 
        i.SanPhamID === sanPhamId ? { ...i, SoLuong: item.SoLuong } : i
      ));
      showErrorMessage('Không thể cập nhật số lượng');
    }
  };

  const removeItem = async (sanPhamId: string) => {
    if (!user?.UserID) return;
    
    const item = cart.find(i => i.SanPhamID === sanPhamId);
    if (!item) return;
    
    showDeleteConfirmation(
      item.TenSanPham,
      async () => {
        // Remove from UI optimistically
        const originalCart = [...cart];
        setCart(cart.filter(i => i.SanPhamID !== sanPhamId));
        
        try {
          // Use correct endpoint: DELETE /giohang/:gioHangID
          await apiClient.delete(`/giohang/${item.GioHangID}`);
          
          showSuccessMessage('Đã xóa sản phẩm khỏi giỏ hàng');
          // UI already updated optimistically
          emit('cartUpdated');
        } catch {
          // Revert UI
          setCart(originalCart);
          showErrorMessage('Không thể xóa sản phẩm');
        }
      },
      'khỏi giỏ hàng'
    );
  };

  // Selection functions
  const toggleSelectItem = (sanPhamId: string) => {
    const newSelected = new Set(selectedItems);
    if (newSelected.has(sanPhamId)) {
      newSelected.delete(sanPhamId);
    } else {
      newSelected.add(sanPhamId);
    }
    setSelectedItems(newSelected);
    setSelectAll(newSelected.size === cart.length);
  };

  const toggleSelectAll = () => {
    if (selectAll) {
      setSelectedItems(new Set());
      setSelectAll(false);
    } else {
      const allItemIds = new Set(cart.map(item => item.SanPhamID));
      setSelectedItems(allItemIds);
      setSelectAll(true);
    }
  };

  const selectedCartItems = cart.filter(item => selectedItems.has(item.SanPhamID));
  
  const totalPrice = selectedCartItems.reduce((sum, item) => {
    const salePrice = item.GiaGoc * (1 - (item.GiamGia || 0) / 100);
    return sum + (salePrice * item.SoLuong);
  }, 0);

  const renderItem = ({ item }: { item: CartItem }) => {
    const salePrice = item.GiaGoc * (1 - (item.GiamGia || 0) / 100);
    // Use utility function to get first image URL
    const imageUrl = getFirstImageUrl(item.HinhAnh);
    const isSelected = selectedItems.has(item.SanPhamID);
    
    return (
      <View style={styles.card}>
        <TouchableOpacity 
          style={styles.checkboxContainer}
          onPress={() => toggleSelectItem(item.SanPhamID)}
        >
          <View style={[styles.checkbox, isSelected && styles.checkboxSelected]}>
            {isSelected && (
              <Ionicons name="checkmark" size={16} color="white" />
            )}
          </View>
        </TouchableOpacity>
        <Image source={{ uri: imageUrl }} style={styles.image} />
        <View style={styles.info}>
          <Text style={styles.name} numberOfLines={2}>{item.TenSanPham}</Text>
          <Text style={styles.price}>{formatVietnamCurrency(salePrice)}</Text>
          <View style={styles.quantityRow}>
            <TouchableOpacity style={styles.qtyBtn} onPress={() => decreaseQty(item.SanPhamID)}>
              <Text style={styles.qtyBtnText}>-</Text>
            </TouchableOpacity>
            <Text style={styles.quantity}>{item.SoLuong}</Text>
            <TouchableOpacity style={styles.qtyBtn} onPress={() => increaseQty(item.SanPhamID)}>
              <Text style={styles.qtyBtnText}>+</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.deleteBtn} onPress={() => removeItem(item.SanPhamID)}>
              <Ionicons name="trash-outline" size={18} color={ACCENT_COLOR} />
            </TouchableOpacity>
          </View>
        </View>
      </View>
    );
  };

  // Loading state
  if (loading) {
    return (
      <View style={styles.centerContainer}>
        <ActivityIndicator size="large" color={PRIMARY_COLOR} />
        <Text style={styles.loadingText}>Đang tải giỏ hàng...</Text>
      </View>
    );
  }

  // Not logged in
  if (!user) {
    return (
      <View style={styles.centerContainer}>
        <Ionicons name="person-outline" size={64} color="#ccc" />
        <Text style={styles.emptyText}>Vui lòng đăng nhập để xem giỏ hàng</Text>
      </View>
    );
  }

  // Empty cart
  if (cart.length === 0) {
    return (
      <View style={styles.centerContainer}>
        <Ionicons name="cart-outline" size={64} color="#ccc" />
        <Text style={styles.emptyText}>Giỏ hàng trống</Text>
        <Text style={styles.emptySubtext}>Hãy thêm sản phẩm vào giỏ hàng</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <View style={styles.headerContainer}>
        <View style={styles.header}>
          <Text style={styles.title}>🛍️ Giỏ hàng ({cart.reduce((total, item) => total + item.SoLuong, 0)} sản phẩm)</Text>
          <TouchableOpacity onPress={fetchCart} style={styles.refreshBtn}>
            <Ionicons name="refresh-outline" size={24} color={PRIMARY_COLOR} />
          </TouchableOpacity>
        </View>
        
        <View style={styles.selectAllContainer}>
          <TouchableOpacity 
            style={styles.selectAllButton}
            onPress={toggleSelectAll}
          >
            <View style={[styles.checkbox, selectAll && styles.checkboxSelected]}>
              {selectAll && (
                <Ionicons name="checkmark" size={16} color="white" />
              )}
            </View>
            <Text style={styles.selectAllText}>
              {selectAll ? 'Bỏ chọn tất cả' : 'Chọn tất cả'} ({selectedItems.size}/{cart.length})
            </Text>
          </TouchableOpacity>
        </View>
      </View>

      <FlatList
        data={cart}
        renderItem={renderItem}
        keyExtractor={item => item.SanPhamID}
        contentContainerStyle={{ paddingBottom: 120 }}
        showsVerticalScrollIndicator={false}
        refreshing={loading}
        onRefresh={fetchCart}
      />
      
      <View style={styles.footer}>
        <View style={styles.totalContainer}>
          <Text style={styles.selectedCount}>
            Chọn: {selectedItems.size}/{cart.length} sản phẩm
          </Text>
          <Text style={styles.total}>Tổng: {formatVietnamCurrency(totalPrice)}</Text>
        </View>
        <TouchableOpacity 
          style={[styles.checkoutBtn, selectedItems.size === 0 && styles.disabledButton]}
          onPress={() => {
            if (selectedItems.size === 0) {
              showErrorMessage('Vui lòng chọn sản phẩm để thanh toán');
              return;
            }
            // Pass selected items to checkout
            router.push({
              pathname: '/checkout',
              params: {
                selectedItems: Array.from(selectedItems).join(','),
                fromCart: 'true'
              }
            });
          }}
          disabled={selectedItems.size === 0}
        >
          <Text style={styles.checkoutText}>Thanh toán ({selectedItems.size})</Text>
        </TouchableOpacity>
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
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f4f6f9', padding: 16 },
  headerContainer: {
    marginBottom: 12,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  selectAllContainer: {
    backgroundColor: 'white',
    borderRadius: 8,
    padding: 12,
    marginBottom: 8,
  },
  selectAllButton: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  selectAllText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333',
    marginLeft: 12,
  },
  title: { fontSize: 22, fontWeight: '700', color: PRIMARY_COLOR },
  refreshBtn: {
    padding: 8,
  },
  card: {
    flexDirection: 'row',
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 12,
    marginBottom: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.1,
    shadowRadius: 6,
    elevation: 3,
    alignItems: 'center',
  },
  checkboxContainer: {
    padding: 8,
    marginRight: 12,
  },
  checkbox: {
    width: 24,
    height: 24,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: '#ddd',
    backgroundColor: 'white',
    justifyContent: 'center',
    alignItems: 'center',
  },
  checkboxSelected: {
    backgroundColor: PRIMARY_COLOR,
    borderColor: PRIMARY_COLOR,
  },
  image: { width: 100, height: 80, borderRadius: 8, marginRight: 12 },
  info: { flex: 1, justifyContent: 'space-between' },
  name: { fontSize: 16, fontWeight: '600', color: '#333' },
  price: { fontSize: 15, fontWeight: '700', color: ACCENT_COLOR, marginVertical: 4 },
  quantityRow: { flexDirection: 'row', alignItems: 'center', marginTop: 8 },
  qtyBtn: {
    width: 32, height: 32,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#ccc',
    justifyContent: 'center',
    alignItems: 'center',
  },
  qtyBtnText: { fontSize: 18, fontWeight: 'bold', color: PRIMARY_COLOR },
  quantity: { marginHorizontal: 12, fontSize: 16, fontWeight: '600', color: '#333' },
  footer: {
    position: 'absolute',
    bottom: 0, left: 0, right: 0,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 16,
    backgroundColor: '#fff',
    borderTopWidth: 1,
    borderTopColor: '#eee',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -2 },
    shadowOpacity: 0.05,
    shadowRadius: 6,
    elevation: 5,
  },
  totalContainer: {
    flex: 1,
  },
  selectedCount: {
    fontSize: 14,
    color: '#666',
    marginBottom: 4,
  },
  total: { fontSize: 18, fontWeight: '700', color: PRIMARY_COLOR },
  checkoutBtn: {
    backgroundColor: ACCENT_COLOR,
    paddingVertical: 12,
    paddingHorizontal: 24,
    borderRadius: 8,
  },
  checkoutText: { color: '#fff', fontWeight: '700', fontSize: 16 },
  
  // New styles
  centerContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#f4f6f9',
  },
  emptyText: {
    fontSize: 18,
    color: '#666',
    marginTop: 16,
    fontWeight: '600',
  },
  emptySubtext: {
    fontSize: 14,
    color: '#999',
    marginTop: 8,
  },
  loadingText: {
    marginTop: 12,
    fontSize: 16,
    color: '#666',
  },
  deleteBtn: {
    marginLeft: 12,
    padding: 4,
  },
  disabledButton: {
    opacity: 0.5,
  },
});
