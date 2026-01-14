import React, { useState, useEffect, useRef, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TextInput,
  TouchableOpacity,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Image,
  // Dimensions, // Not used
  StatusBar,
} from 'react-native';
import { Stack, router, useLocalSearchParams } from 'expo-router';
import { useAuth } from '@/shared/context/AuthContext';
import apiClient from '@/core/api/client';
import { Ionicons } from '@expo/vector-icons';
import { promotionService } from '@/core/api/promotionService';
import { orderService, CreateOrderRequest } from '@/core/api/orderService';
import { Toast } from '@/shared/components/toast';
import { useToast, useConfirmation } from '@/shared/hooks';
import { formatVietnamCurrency, toNumber } from '@/shared/utils/currency';
import { getFirstImageUrl } from '@/shared/utils/imageUtils';
import PromotionBottomSheet from '@/shared/components/PromotionBottomSheet';
import { paymentService, PaymentMethod } from '@/core/api/paymentService';
import PaymentMethodSelector from '@/shared/components/PaymentMethodSelector';
import CardPaymentForm from '@/shared/components/CardPaymentForm';
import { ConfirmationDialog } from '@/shared/components/ConfirmationDialog';

// const { width } = Dimensions.get('window'); // Not used

// Original color scheme
const COLORS = {
  primary: '#004d99',     // Original blue
  secondary: '#004D40',   // Dark teal
  success: '#00C853',     // Green
  warning: '#FF9800',     // Amber
  error: '#dc3545',       // Original red
  background: '#f5f5f5',  // Original background
  surface: '#FFFFFF',     // White
  text: '#212121',        // Dark gray
  textSecondary: '#757575', // Medium gray
  border: '#E0E0E0',      // Light border
  accent: '#dc3545',      // Original accent
};


interface CartItem {
  GioHangID: string;
  SanPhamID: string;
  TenSanPham: string;
  GiaGoc: number;
  GiamGia: number;
  SoLuong: number;
  HinhAnh: string | string[];
}

interface OrderForm {
  hoTen: string;
  soDienThoai: string;
  diaChi: string;
  ghiChu: string;
  email?: string;
  phuongThucThanhToan: 'COD' | 'CARD' | 'QR';
}

interface AppliedPromotion {
  maKhuyenMai: string;
  moTa: string;
  soTienGiam: number;
  phanTramGiam: number;
}

export default function CheckoutScreen() {
  const { user } = useAuth();
  const params = useLocalSearchParams();
  const { toast, showSuccess, showError, hideToast } = useToast();
  const { confirmation, showConfirmation, showErrorMessage } = useConfirmation();

  // Get selected items from params
  const selectedItemIds = useMemo(() =>
    params.selectedItems ? (params.selectedItems as string).split(',') : [],
    [params.selectedItems]
  );
  const fromCart = params.fromCart === 'true';
  const fromProduct = params.fromProduct === 'true';
  const productData = params.productData ? JSON.parse(params.productData as string) : null;
  const [cart, setCart] = useState<CartItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  // Promotion states
  const [promotionCode, setPromotionCode] = useState('');
  const [appliedPromotion, setAppliedPromotion] = useState<AppliedPromotion | null>(null);
  const [applyingPromotion, setApplyingPromotion] = useState(false);
  const [showPromotionSheet, setShowPromotionSheet] = useState(false);
  const [promotionError, setPromotionError] = useState<string | null>(null);
  const debounceTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Payment methods state
  const [paymentMethods, setPaymentMethods] = useState<PaymentMethod[]>([]);
  const [loadingPaymentMethods, setLoadingPaymentMethods] = useState(false);

  // Card payment state
  const [showCardPaymentForm, setShowCardPaymentForm] = useState(false);


  const [form, setForm] = useState<OrderForm>({
    hoTen: user?.HoTen || '',
    soDienThoai: user?.SoDienThoai || '',
    diaChi: user?.DiaChi || '',
    ghiChu: '',
    email: user?.Email || '',
    phuongThucThanhToan: 'COD',
  });

  // Update form when user data changes
  useEffect(() => {
    if (user) {
      setForm(prev => ({
        ...prev,
        hoTen: user.HoTen || '',
        soDienThoai: user.SoDienThoai || '',
        diaChi: user.DiaChi || '',
        email: user.Email || '',
      }));
    }
  }, [user]);

  // Cleanup debounce timer on unmount
  useEffect(() => {
    return () => {
      if (debounceTimerRef.current) {
        clearTimeout(debounceTimerRef.current);
      }
    };
  }, []);

  // Load payment methods
  useEffect(() => {
    const loadPaymentMethods = async () => {
      setLoadingPaymentMethods(true);
      try {
        const methods = await paymentService.getPaymentMethods();
        console.log('Loaded payment methods:', methods);
        setPaymentMethods(methods);
      } catch (error) {
        console.error('Error loading payment methods:', error);
        // Fallback to default payment methods
        const defaultMethods = [
          { id: 'COD', name: 'Thanh toán khi nhận hàng', description: 'Thanh toán tiền mặt khi nhận hàng', icon: 'cash-outline', enabled: true },
          { id: 'CARD', name: 'Thanh toán bằng thẻ', description: 'Thanh toán bằng thẻ tín dụng/ghi nợ', icon: 'card', enabled: true },
          { id: 'QR', name: 'QR Code ngân hàng', description: 'Quét mã QR để thanh toán qua ngân hàng', icon: 'qr-code', enabled: true },
        ];
        setPaymentMethods(defaultMethods);
      } finally {
        setLoadingPaymentMethods(false);
      }
    };

    loadPaymentMethods();
  }, []);

  // Load cart data when component mounts or user changes
  useEffect(() => {
    const fetchCart = async () => {
      if (!user?.UserID) {
        router.replace('/(auth)/login');
        return;
      }

      try {
        setLoading(true);

        // If coming from product with direct data, create cart item from product data
        if (fromProduct && productData) {
          const cartItem: CartItem = {
            GioHangID: `temp-${Date.now()}`, // Temporary ID for direct purchase
            SanPhamID: productData.SanPhamID,
            TenSanPham: productData.TenSanPham,
            HinhAnh: productData.HinhAnh,
            GiaGoc: productData.GiaGoc,
            GiamGia: productData.GiamGia,
            SoLuong: productData.SoLuong
          };
          setCart([cartItem]);
          setLoading(false);
          return;
        }

        const response = await apiClient.get(`/giohang/${user.UserID}`);

        if (Array.isArray(response.data) && response.data.length > 0) {
          let cartItems = response.data;

          // Filter selected items if coming from cart with selections or from product
          if ((fromCart || fromProduct) && selectedItemIds.length > 0) {
            cartItems = response.data.filter((item: CartItem) =>
              selectedItemIds.includes(item.SanPhamID)
            );
          }

          if (cartItems.length > 0) {
            // Set cart items immediately without inventory check for faster loading
            setCart(cartItems);
          } else {
            showErrorMessage('Vui lòng chọn sản phẩm để thanh toán');
            setTimeout(() => router.back(), 2000);
          }
        } else {
          showErrorMessage('Vui lòng thêm sản phẩm vào giỏ hàng trước khi thanh toán');
          setTimeout(() => router.back(), 2000);
        }
      } catch (error: any) {
        if (error?.response?.status === 404 || (Array.isArray(error?.response?.data) && error.response.data.length === 0)) {
          showErrorMessage('Vui lòng thêm sản phẩm vào giỏ hàng trước khi thanh toán');
          setTimeout(() => router.back(), 2000);
        } else {
          showErrorMessage('Không thể tải giỏ hàng');
        }
      } finally {
        setLoading(false);
      }
    };

    fetchCart();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?.UserID]); // Only depend on user ID to prevent infinite loops

  // Calculate totals
  const calculateTotal = () => {
    const subtotal = cart.reduce((sum, item) => {
      // THỐNG NHẤT: Dùng toNumber() để đảm bảo kiểu dữ liệu
      const giaGoc = toNumber(item.GiaGoc);
      const giamGia = toNumber(item.GiamGia) || 0;
      const salePrice = giaGoc * (1 - giamGia / 100);

      // LOG: Debug giá sản phẩm trong checkout
      console.log(`[CHECKOUT] ${item.TenSanPham}:`, {
        GiaGoc_raw: item.GiaGoc,
        GiaGoc_converted: giaGoc,
        GiamGia_raw: item.GiamGia,
        GiamGia_converted: giamGia,
        SoLuong: item.SoLuong,
        salePrice,
        total: salePrice * item.SoLuong
      });

      return sum + (salePrice * item.SoLuong);
    }, 0);

    const shipping = 0; // Free shipping
    const promotionDiscount = appliedPromotion?.soTienGiam || 0;
    const total = Math.max(0, Math.round(subtotal - promotionDiscount)); // Round to avoid decimals

    console.log('[CHECKOUT] Payment Summary:', {
      subtotal,
      shipping,
      promotionDiscount,
      total,
      appliedPromotion
    });

    return { subtotal, shipping, promotionDiscount, total };
  };

  const { subtotal, shipping, promotionDiscount, total } = calculateTotal();

  // Auto-apply promotion code when typing (with debounce)
  const handlePromotionCodeChange = (code: string) => {
    setPromotionCode(code);
    setPromotionError(null); // Clear error when typing

    // Clear previous timer
    if (debounceTimerRef.current) {
      clearTimeout(debounceTimerRef.current);
    }

    // If code is empty, clear applied promotion immediately
    if (!code.trim()) {
      setAppliedPromotion(null);
      setPromotionError(null);
      return;
    }

    // Auto-apply when code length is sufficient with debounce
    if (code.trim().length >= 4) {
      debounceTimerRef.current = setTimeout(() => {
        checkAndApplyPromotionCode(code.trim());
      }, 800); // 800ms debounce
    }
  };

  // Check and apply promotion code
  const checkAndApplyPromotionCode = async (code: string) => {
    if (applyingPromotion) return; // Prevent multiple simultaneous requests

    setApplyingPromotion(true);
    setPromotionError(null);

    try {
      const currentSubtotal = subtotal; // Don't include shipping in promotion calculation
      console.log('Applying promotion:', { code, currentSubtotal });
      const result = await promotionService.applyPromotion(code, currentSubtotal);
      console.log('Promotion result:', result);

      if (result.success && result.data) {
        console.log('Promotion applied successfully:', result.data);
        setAppliedPromotion({
          maKhuyenMai: result.data.khuyenMai.MaKhuyenMai,
          moTa: result.data.khuyenMai.MoTa,
          soTienGiam: result.data.soTienGiam,
          phanTramGiam: toNumber(result.data.khuyenMai.PhanTramGiam),
        });
        setPromotionError(null);
        showSuccess(`Đã áp dụng mã "${code}"! Giảm ${formatVietnamCurrency(result.data.soTienGiam)}`);
      } else {
        // If promotion code is invalid, clear any existing applied promotion
        setAppliedPromotion(null);
        const errorMessage = result.message || 'Mã khuyến mãi không hợp lệ hoặc đã hết hạn';
        setPromotionError(errorMessage);
        // Show toast for immediate feedback
        if (code.length >= 3) {
          showError(errorMessage);
        }
      }
    } catch {
      setAppliedPromotion(null);
      const errorMessage = 'Không thể kiểm tra mã khuyến mãi';
      setPromotionError(errorMessage);
      if (code.length >= 3) {
        showError(errorMessage);
      }
    } finally {
      setApplyingPromotion(false);
    }
  };

  // Manual apply promotion (for button click)
  const applyPromotionCode = async () => {
    if (!promotionCode.trim()) {
      showError('Vui lòng nhập mã khuyến mãi');
      return;
    }
    await checkAndApplyPromotionCode(promotionCode.trim());
  };

  // Remove applied promotion
  const removePromotion = () => {
    setAppliedPromotion(null);
    setPromotionCode('');
    setPromotionError(null);
  };

  // Handle select promotion from sheet
  const handleSelectPromotion = async (code: string) => {
    setPromotionCode(code);
    await checkAndApplyPromotionCode(code);
  };

  // Handle payment method selection
  const handleSelectMethod = (methodId: string) => {
    if (methodId === 'CARD') {
      setForm({ ...form, phuongThucThanhToan: methodId as any });
      setShowCardPaymentForm(true);
    } else {
      setForm({ ...form, phuongThucThanhToan: methodId as any });
    }
  };

  // Handle card payment success
  const handleCardPaymentSuccess = async (paymentData: any) => {
    setShowCardPaymentForm(false);

    try {
      // Create order after successful payment (không cần loading vì đã thanh toán thành công)
      await createOrderAfterCardPayment(paymentData);
      showSuccess('Thanh toán bằng thẻ thành công!');
    } catch (error) {
      console.error('Error after card payment:', error);
      showError('Đã thanh toán nhưng có lỗi khi tạo đơn hàng');
    }
  };

  // Handle card payment cancel
  const handleCardPaymentCancel = () => {
    setShowCardPaymentForm(false);
    setForm({ ...form, phuongThucThanhToan: 'COD' });
  };

  // Create order after card payment
  const createOrderAfterCardPayment = async (paymentData: any) => {
    console.log('Creating order after card payment...', paymentData);

    try {
      const orderData: CreateOrderRequest = {
        khachHangId: user?.UserID || '',
        hoTen: form.hoTen, // Luôn lấy từ form (thông tin thủ công)
        soDienThoai: form.soDienThoai, // Luôn lấy từ form (thông tin thủ công)
        diaChi: form.diaChi, // Luôn lấy từ form (thông tin thủ công)
        ghiChu: form.ghiChu,
        phuongThucThanhToan: 'CARD', // Force CARD cho thanh toán thẻ
        tongTien: Math.round(subtotal), // Ensure integer amount
        phiVanChuyen: shipping,
        giaTriKhuyenMai: appliedPromotion?.soTienGiam || 0,
        maKhuyenMai: appliedPromotion?.maKhuyenMai,
        trangThai: 'CONFIRMED',
        email: form.email, // Luôn lấy từ form (thông tin thủ công)
        chiTiet: cart.map(item => ({
          sanPhamId: item.SanPhamID,
          tenSanPham: item.TenSanPham,
          soLuong: item.SoLuong,
          donGia: Math.round(toNumber(item.GiaGoc) * (1 - toNumber(item.GiamGia) / 100)),
          giamGia: item.GiamGia,
          thanhTien: Math.round(toNumber(item.GiaGoc) * (1 - toNumber(item.GiamGia) / 100) * item.SoLuong),
        })),
      };

      console.log('Sending order data:', orderData);
      const result = await orderService.createOrder(orderData);
      console.log('Order creation result:', result);

      if (result.success) {
        const orderId = result.data?.DonHangID || result.maDonHang;
        console.log('Order created successfully:', orderId);

        // Clear cart items
        try {
          if (fromCart && selectedItemIds.length > 0) {
            const removePromises = cart.map(item =>
              apiClient.delete(`/giohang/${item.GioHangID}`)
            );
            await Promise.allSettled(removePromises);
          } else {
            await apiClient.delete('/giohang/clear', {
              headers: { 'x-user-id': user?.UserID }
            }).catch(() => { });
          }
          console.log('Cart cleared');
        } catch (cartError) {
          console.error('Error clearing cart:', cartError);
          // Không throw error
        }

        // Navigate to success page
        console.log('Navigating to order success...');
        router.replace({
          pathname: '/order-success',
          params: {
            maDonHang: result.maDonHang || `DH${Date.now()}`,
            orderId: orderId,
            cartItems: JSON.stringify(cart),
          }
        });
      } else {
        console.error('Order creation failed:', result);
        throw new Error(result.message || 'Không thể tạo đơn hàng');
      }
    } catch (error: any) {
      console.error('Create order after card payment error:', error);
      throw error; // Re-throw để handleCardPaymentSuccess xử lý
    }
  };


  // Validate form - yêu cầu nhập thông tin thủ công cho Card Payment
  const validateForm = () => {
    // Cho Card Payment, luôn yêu cầu nhập thông tin thủ công
    if (form.phuongThucThanhToan === 'CARD') {
      if (!form.hoTen.trim()) {
        showError('Vui lòng nhập họ tên');
        return false;
      }
      if (!form.soDienThoai.trim() || form.soDienThoai.length < 10) {
        showError('Vui lòng nhập số điện thoại hợp lệ');
        return false;
      }
      if (!form.diaChi.trim()) {
        showError('Vui lòng nhập địa chỉ');
        return false;
      }
      if (!form.email || !form.email.trim()) {
        showError('Vui lòng nhập email để nhận hóa đơn');
        return false;
      }
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!emailRegex.test(form.email)) {
        showError('Vui lòng nhập email hợp lệ');
        return false;
      }
    } else {
      // Cho COD và VietQR, ưu tiên thông tin từ user, fallback về form
      const customerName = user?.HoTen || form.hoTen;
      const customerPhone = user?.SoDienThoai || form.soDienThoai;
      const customerAddress = user?.DiaChi || form.diaChi;
      const customerEmail = user?.Email || form.email;

      if (!customerName.trim()) {
        showError('Vui lòng cập nhật họ tên trong tài khoản');
        return false;
      }
      if (!customerPhone.trim() || customerPhone.length < 10) {
        showError('Vui lòng cập nhật số điện thoại trong tài khoản');
        return false;
      }
      if (!customerAddress.trim()) {
        showError('Vui lòng cập nhật địa chỉ trong tài khoản');
        return false;
      }
      // Email validation - only if email is provided
      if (customerEmail && customerEmail.trim()) {
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        if (!emailRegex.test(customerEmail)) {
          showError('Vui lòng nhập email hợp lệ');
          return false;
        }
      }
    }
    return true;
  };

  // Check inventory availability before submitting order (streamlined for reliability)
  const checkInventoryAvailability = async () => {
    try {
      console.log('Buy now - Direct checkout:', { productID: cart[0]?.SanPhamID, quantity: cart[0]?.SoLuong, userID: user?.UserID });

      // Skip frontend inventory check to avoid timeout issues
      // Backend will handle inventory validation during order creation
      console.log('Skipping frontend inventory check - backend will validate stock during order creation');
      return true;

      /* 
      // Original inventory check code - disabled due to timeout issues
      // Use batch API for better performance - single request for all products
      try {
        const productIds = cart.map(item => item.SanPhamID);
        const response = await apiClient.post('/tonkho/batch-check', { productIds });
        const inventoryData = response.data;
        
        // Create inventory map for quick lookup
        const inventoryMap: { [key: string]: number } = {};
        inventoryData.forEach((item: any) => {
          inventoryMap[item.SanPhamID] = item.SoLuongTon || 0;
        });
        
        // Check stock availability for each cart item
        const outOfStockItems = cart.filter(item => {
          const soLuongTon = inventoryMap[item.SanPhamID] || 0;
          return soLuongTon < item.SoLuong;
        }).map(item => ({
          tenSanPham: item.TenSanPham,
          soLuongTon: inventoryMap[item.SanPhamID] || 0,
          soLuongDat: item.SoLuong
        }));

        if (outOfStockItems.length > 0) {
          const messages = outOfStockItems.map(item =>
            `${item.tenSanPham}: còn ${item.soLuongTon} sản phẩm (đặt ${item.soLuongDat})`
          ).join('\n');

          // No error message shown to user
          return false;
        }
        
        return true;
        
      } catch (batchError: any) {
        console.warn('Batch inventory check failed, falling back to individual checks:', batchError?.message);
        
        // Fallback to individual checks with retry mechanism
        const inventoryPromises = cart.map(async (item) => {
          const maxRetries = 2;
          
          for (let attempt = 0; attempt <= maxRetries; attempt++) {
            try {
              const response = await Promise.race([
                apiClient.get(`/tonkho/${item.SanPhamID}`),
                new Promise((_, reject) => 
                  setTimeout(() => reject(new Error('Timeout')), 8000)
                )
              ]);
              
              return {
                sanPhamId: item.SanPhamID,
                tenSanPham: item.TenSanPham,
                soLuongTon: (response as any).data?.SoLuongTon || 0,
                soLuongDat: item.SoLuong
              };
            } catch (apiError: any) {
              console.warn(`Failed to check inventory for ${item.SanPhamID} (attempt ${attempt + 1}):`, apiError?.message || 'Unknown error');
              
              // If not the last attempt, wait before retrying
              if (attempt < maxRetries) {
                await new Promise(resolve => setTimeout(resolve, 1000 * (attempt + 1))); // Exponential backoff
              }
            }
          }
          
          // If all retries failed, assume product is in stock to not block checkout
          console.warn(`All retries failed for ${item.SanPhamID}, assuming in stock`);
          return {
            sanPhamId: item.SanPhamID,
            tenSanPham: item.TenSanPham,
            soLuongTon: 999, // Assume plenty in stock
            soLuongDat: item.SoLuong
          };
        });

        const inventoryChecks = await Promise.allSettled(inventoryPromises);

        // Filter successful results
        const successfulChecks = inventoryChecks
          .filter(result => result.status === 'fulfilled')
          .map(result => result.value);

        const outOfStockItems = successfulChecks.filter(
          item => item.soLuongTon < item.soLuongDat
        );

        if (outOfStockItems.length > 0) {
          const messages = outOfStockItems.map(item =>
            `${item.tenSanPham}: còn ${item.soLuongTon} sản phẩm (đặt ${item.soLuongDat})`
          ).join('\n');

          // No error message shown to user
          return false;
        }

        return true;
      }
      */

    } catch (error) {
      console.error('Error checking inventory:', error);
      // If inventory check fails completely, allow order to proceed (backend will handle it)
      return true;
    }
  };

  // Submit order (optimized)
  const handleSubmitOrder = async () => {
    if (!validateForm()) return;

    // Show confirmation dialog first (faster UX)
    showConfirmation({
      title: 'Xác nhận đặt hàng',
      message: `Tổng thanh toán: ${formatVietnamCurrency(total)}\nPhương thức: ${form.phuongThucThanhToan === 'COD' ? 'Thanh toán khi nhận hàng' : 'Chuyển khoản'
        }`,
      confirmText: 'Đặt hàng',
      cancelText: 'Hủy',
      type: 'info',
      onConfirm: async () => {
        setSubmitting(true);
        try {
          // Check inventory availability only after user confirms
          const inventoryAvailable = await checkInventoryAvailability();
          if (!inventoryAvailable) {
            setSubmitting(false);
            return;
          }
          // Handle different payment methods
          if (form.phuongThucThanhToan === 'COD') {
            // For traditional payment methods, create order immediately
            const orderData: CreateOrderRequest = {
              khachHangId: user?.UserID || '',
              hoTen: user?.HoTen || form.hoTen,
              soDienThoai: user?.SoDienThoai || form.soDienThoai,
              diaChi: user?.DiaChi || form.diaChi,
              ghiChu: form.ghiChu,
              phuongThucThanhToan: form.phuongThucThanhToan,
              tongTien: Math.round(subtotal),
              phiVanChuyen: shipping,
              maKhuyenMai: appliedPromotion?.maKhuyenMai,
              giaTriKhuyenMai: appliedPromotion?.soTienGiam || 0,
              trangThai: 'PENDING',
              email: user?.Email || form.email, // Thêm email để gửi hóa đơn
              chiTiet: cart.map(item => ({
                sanPhamId: item.SanPhamID,
                tenSanPham: item.TenSanPham,
                soLuong: item.SoLuong,
                donGia: Math.round(toNumber(item.GiaGoc) * (1 - toNumber(item.GiamGia || 0) / 100)),
                giamGia: item.GiamGia || 0,
                thanhTien: Math.round((toNumber(item.GiaGoc) * (1 - toNumber(item.GiamGia || 0) / 100)) * item.SoLuong)
              }))
            };

            const result = await orderService.createOrder(orderData);

            if (result.success) {
              // Clear selected items from cart after successful order
              if (fromCart && selectedItemIds.length > 0) {
                // Remove only selected items from cart
                const removePromises = cart.map(item =>
                  apiClient.delete(`/giohang/${item.GioHangID}`)
                );
                await Promise.allSettled(removePromises);
              } else {
                // Clear entire cart if not from selective checkout
                await apiClient.delete('/giohang/clear', {
                  headers: { 'x-user-id': user?.UserID }
                }).catch(() => { }); // Ignore error if endpoint doesn't exist
              }

              // Go to success page
              const orderId = result.data?.DonHangID || result.maDonHang;
              router.replace({
                pathname: '/order-success',
                params: {
                  maDonHang: result.maDonHang || `DH${Date.now()}`,
                  orderId: orderId,
                  cartItems: JSON.stringify(cart), // Pass cart items for display
                }
              });
            }
          } else {
            // For online payment methods (VNPay, VietQR), go to payment page WITHOUT creating order yet
            const tempOrderId = `TEMP_${Date.now()}`;
            console.log('Navigating to payment with params:', {
              orderId: tempOrderId,
              amount: total.toString(),
              paymentMethod: form.phuongThucThanhToan,
              total,
              subtotal,
              shipping
            });

            router.replace({
              pathname: '/payment',
              params: {
                orderId: tempOrderId,
                amount: total.toString(),
                orderDescription: `Thanh toán đơn hàng ${tempOrderId}`,
                paymentMethod: form.phuongThucThanhToan,
                customerInfo: JSON.stringify({
                  name: user?.HoTen || form.hoTen,
                  phone: user?.SoDienThoai || form.soDienThoai,
                  email: user?.Email || form.email,
                }),
                // Pass order data for creating order after successful payment
                orderData: JSON.stringify({
                  khachHangId: user?.UserID || '',
                  hoTen: user?.HoTen || form.hoTen,
                  soDienThoai: user?.SoDienThoai || form.soDienThoai,
                  diaChi: user?.DiaChi || form.diaChi,
                  ghiChu: form.ghiChu,
                  phuongThucThanhToan: form.phuongThucThanhToan,
                  tongTien: Math.round(subtotal),
                  phiVanChuyen: shipping,
                  maKhuyenMai: appliedPromotion?.maKhuyenMai,
                  giaTriKhuyenMai: appliedPromotion?.soTienGiam || 0,
                  trangThai: 'PENDING',
                  chiTiet: cart.map(item => ({
                    sanPhamId: item.SanPhamID,
                    tenSanPham: item.TenSanPham,
                    soLuong: item.SoLuong,
                    donGia: Math.round(toNumber(item.GiaGoc) * (1 - toNumber(item.GiamGia || 0) / 100)),
                    giamGia: item.GiamGia || 0,
                    thanhTien: Math.round((toNumber(item.GiaGoc) * (1 - toNumber(item.GiamGia || 0) / 100)) * item.SoLuong)
                  }))
                }),
                cartItems: JSON.stringify(cart),
                fromCart: fromCart.toString(),
                selectedItemIds: selectedItemIds.join(',')
              }
            });
          }
        } catch (error: any) {
          console.error('Order submission error:', error);
          console.error('Error details:', error?.response?.data);

          const errorMessage = error?.response?.data?.message ||
            error?.response?.data?.error ||
            error?.message ||
            'Không thể đặt hàng. Vui lòng thử lại.';

          showErrorMessage(errorMessage);
        } finally {
          setSubmitting(false);
        }
      }
    });
  };

  if (loading) {
    return (
      <View style={styles.centerContainer}>
        <ActivityIndicator size="large" color={COLORS.primary} />
        <Text style={styles.loadingText}>Đang tải thông tin...</Text>
      </View>
    );
  }

  if (!user) {
    return (
      <View style={styles.centerContainer}>
        <Text>Vui lòng đăng nhập để thanh toán</Text>
        <TouchableOpacity
          style={styles.loginButton}
          onPress={() => router.push('/(auth)/login')}
        >
          <Text style={styles.loginButtonText}>Đăng nhập</Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <StatusBar backgroundColor={COLORS.surface} barStyle="dark-content" />
      <Stack.Screen
        options={{
          title: 'Thanh toán',
          headerShown: true,
          headerStyle: {
            backgroundColor: COLORS.surface,
            ...(Platform.OS === 'ios' && { shadowOpacity: 0 }),
            ...(Platform.OS === 'android' && { elevation: 0 }),
          },
          headerTintColor: COLORS.text,
          headerTitleStyle: {
            fontWeight: '700',
            fontSize: 18,
          },
          headerLeft: () => (
            <TouchableOpacity
              onPress={() => router.back()}
              style={styles.headerButton}
            >
              <Ionicons name="chevron-back" size={28} color={COLORS.primary} />
            </TouchableOpacity>
          ),
        }}
      />

      <KeyboardAvoidingView
        style={styles.keyboardContainer}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >

        <ScrollView
          style={styles.scrollView}
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.scrollContent}
        >
          {/* Progress indicator */}
          <View style={styles.progressContainer}>
            <View style={styles.progressBar}>
              <View style={[styles.progressFill, { width: '100%' }]} />
            </View>
            <Text style={styles.progressText}>Bước 2/2: Xác nhận đặt hàng</Text>
          </View>

          {/* Shipping Information - MOVED TO TOP */}
          <View style={styles.modernSection}>
            <View style={styles.sectionHeader}>
              <Ionicons name="location-outline" size={24} color={COLORS.primary} />
              <Text style={styles.modernSectionTitle}>Thông tin giao hàng</Text>
            </View>

            {/* Display shipping info with update button */}
            <View style={styles.shippingInfoDisplay}>
              {(user?.HoTen || form.hoTen) && (user?.SoDienThoai || form.soDienThoai) && (user?.DiaChi || form.diaChi) ? (
                <>
                  <View style={styles.customerInfoRow}>
                    <Text style={styles.customerName}>{user?.HoTen || form.hoTen}</Text>
                    <View style={styles.dividerDot} />
                    <Text style={styles.customerPhone}>{user?.SoDienThoai || form.soDienThoai}</Text>
                  </View>

                  <Text style={styles.customerAddress}>{user?.DiaChi || form.diaChi}</Text>

                  <TouchableOpacity
                    style={styles.updateInfoButton}
                    onPress={() => router.push('/(tabs)/account')}
                  >
                    <Ionicons name="create-outline" size={16} color={COLORS.primary} />
                    <Text style={styles.updateInfoText}>Cập nhật</Text>
                  </TouchableOpacity>
                </>
              ) : (
                <View style={styles.missingInfoContainer}>
                  <Ionicons name="information-circle-outline" size={24} color={COLORS.warning} />
                  <View style={styles.missingInfoContent}>
                    <Text style={styles.missingInfoTitle}>Chưa có thông tin giao hàng</Text>
                    <Text style={styles.missingInfoDesc}>Vui lòng cập nhật thông tin trong tài khoản</Text>
                    <TouchableOpacity
                      style={styles.addInfoButton}
                      onPress={() => router.push('/(tabs)/account')}
                    >
                      <Text style={styles.addInfoButtonText}>Cập nhật ngay</Text>
                    </TouchableOpacity>
                  </View>
                </View>
              )}
            </View>

            {/* Note field */}
            <View style={styles.noteSection}>
              <Text style={styles.inputLabel}>Ghi chú</Text>
              <TextInput
                style={[styles.input, styles.textArea]}
                value={form.ghiChu}
                onChangeText={(text) => setForm({ ...form, ghiChu: text })}
                placeholder="Ghi chú cho đơn hàng (không bắt buộc)"
                multiline
                numberOfLines={2}
              />
            </View>

            {/* Customer Information Fields - Show for Card Payment */}
            {form.phuongThucThanhToan === 'CARD' && (
              <>
                <View style={styles.noteSection}>
                  <Text style={styles.inputLabel}>Họ và tên *</Text>
                  <TextInput
                    style={styles.input}
                    value={form.hoTen}
                    onChangeText={(text) => setForm({ ...form, hoTen: text })}
                    placeholder="Nhập họ và tên"
                    autoCapitalize="words"
                  />
                </View>

                <View style={styles.noteSection}>
                  <Text style={styles.inputLabel}>Số điện thoại *</Text>
                  <TextInput
                    style={styles.input}
                    value={form.soDienThoai}
                    onChangeText={(text) => setForm({ ...form, soDienThoai: text })}
                    placeholder="Nhập số điện thoại"
                    keyboardType="phone-pad"
                  />
                </View>

                <View style={styles.noteSection}>
                  <Text style={styles.inputLabel}>Địa chỉ *</Text>
                  <TextInput
                    style={[styles.input, styles.textArea]}
                    value={form.diaChi}
                    onChangeText={(text) => setForm({ ...form, diaChi: text })}
                    placeholder="Nhập địa chỉ giao hàng"
                    multiline
                    numberOfLines={2}
                  />
                </View>

                <View style={styles.noteSection}>
                  <Text style={styles.inputLabel}>Email nhận hóa đơn *</Text>
                  <TextInput
                    style={styles.input}
                    value={form.email}
                    onChangeText={(text) => setForm({ ...form, email: text })}
                    placeholder="Nhập email để nhận hóa đơn điện tử"
                    keyboardType="email-address"
                    autoCapitalize="none"
                    autoCorrect={false}
                  />
                  <Text style={styles.inputHint}>
                    📧 Hóa đơn điện tử sẽ được gửi đến email này
                  </Text>
                </View>
              </>
            )}
          </View>

          {/* Order Summary - MOVED AFTER SHIPPING INFO */}
          <View style={styles.modernSection}>
            <View style={styles.sectionHeader}>
              <Ionicons name="receipt-outline" size={24} color={COLORS.primary} />
              <Text style={styles.modernSectionTitle}>Đơn hàng ({cart.length} sản phẩm)</Text>
            </View>
            {cart.map((item, index) => {
              // LOG: Xem cấu trúc đầy đủ của cart item
              if (index === 0) {
                console.log('[CHECKOUT] Cart item structure:', JSON.stringify(item, null, 2));
                console.log('[CHECKOUT] Cart item keys:', Object.keys(item));
              }

              const salePrice = item.GiaGoc * (1 - (item.GiamGia || 0) / 100);
              const imageUrl = getFirstImageUrl(item.HinhAnh);

              return (
                <View key={index} style={styles.orderItem}>
                  <Image source={{ uri: imageUrl }} style={styles.itemImage} />
                  <View style={styles.itemContent}>
                    <Text style={styles.itemName} numberOfLines={2}>
                      {item.TenSanPham}
                    </Text>
                    <Text style={styles.itemDetail}>
                      {formatVietnamCurrency(salePrice)} x {item.SoLuong}
                    </Text>
                    <Text style={styles.itemTotal}>
                      {formatVietnamCurrency(salePrice * item.SoLuong)}
                    </Text>
                  </View>
                </View>
              );
            })}

            {/* Price breakdown card */}
            <View style={styles.priceCard}>
              <View style={styles.priceRow}>
                <Text style={styles.priceLabel}>Tạm tính</Text>
                <Text style={styles.priceValue}>{formatVietnamCurrency(subtotal)}</Text>
              </View>

              <View style={styles.priceRow}>
                <View style={styles.shippingInfo}>
                  <Ionicons name="bicycle" size={16} color={COLORS.primary} />
                  <Text style={styles.priceLabel}>Phí vận chuyển</Text>
                </View>
                <Text style={[styles.priceValue, { color: '#52c41a', fontWeight: 'bold' }]}>Miễn phí</Text>
              </View>

              {appliedPromotion && promotionDiscount > 0 && (
                <View style={styles.priceRow}>
                  <View style={styles.discountInfo}>
                    <Ionicons name="pricetag" size={16} color={COLORS.success} />
                    <Text style={styles.discountLabel}>Khuyến mãi ({appliedPromotion.maKhuyenMai})</Text>
                  </View>
                  <Text style={styles.discountValue}>-{formatVietnamCurrency(promotionDiscount)}</Text>
                </View>
              )}

              <View style={styles.priceDivider} />

              <View style={styles.totalPriceRow}>
                <Text style={styles.totalLabel}>Tổng cộng</Text>
                <View style={styles.totalValueContainer}>
                  {appliedPromotion && promotionDiscount > 0 && (
                    <Text style={styles.originalTotal}>{formatVietnamCurrency(subtotal)}</Text>
                  )}
                  <Text style={styles.totalValue}>{formatVietnamCurrency(total)}</Text>
                </View>
              </View>
            </View>
          </View>

          {/* Promotion Code Section */}
          <View style={styles.modernSection}>
            <View style={styles.sectionHeader}>
              <Ionicons name="pricetag-outline" size={24} color={COLORS.primary} />
              <Text style={styles.modernSectionTitle}>Mã khuyến mãi</Text>
            </View>

            {!appliedPromotion ? (
              <>
                <View style={styles.promotionInput}>
                  <View style={styles.inputContainer}>
                    <View style={styles.promotionInputWrapper}>
                      <TextInput
                        style={styles.promotionCodeInput}
                        value={promotionCode}
                        onChangeText={handlePromotionCodeChange}
                        placeholder="Nhập mã khuyến mãi"
                        autoCapitalize="characters"
                        editable={!applyingPromotion}
                      />
                      {applyingPromotion && (
                        <View style={styles.checkingIndicator}>
                          <ActivityIndicator size="small" color={COLORS.primary} />
                        </View>
                      )}
                      {appliedPromotion && (
                        <View style={styles.successIndicator}>
                          <Ionicons name="checkmark-circle" size={20} color={COLORS.success} />
                        </View>
                      )}
                      {promotionError && !applyingPromotion && !appliedPromotion && (
                        <View style={styles.errorIndicator}>
                          <Ionicons name="close-circle" size={20} color={COLORS.error} />
                        </View>
                      )}
                    </View>
                    <TouchableOpacity
                      style={[styles.applyPromotionButton, applyingPromotion && styles.disabledButton]}
                      onPress={applyPromotionCode}
                      disabled={applyingPromotion || !promotionCode.trim()}
                    >
                      {applyingPromotion ? (
                        <ActivityIndicator color="#fff" size="small" />
                      ) : (
                        <Text style={styles.applyPromotionButtonText}>Kiểm tra</Text>
                      )}
                    </TouchableOpacity>
                  </View>
                </View>

                {/* Error message */}
                {promotionError && (
                  <View style={styles.promotionErrorContainer}>
                    <Ionicons name="warning-outline" size={16} color={COLORS.error} />
                    <Text style={styles.promotionErrorText}>{promotionError}</Text>
                  </View>
                )}

                {/* Browse promotions button */}
                <TouchableOpacity
                  style={styles.browsePromotionsButton}
                  onPress={() => setShowPromotionSheet(true)}
                >
                  <Ionicons name="ticket-outline" size={18} color={COLORS.primary} />
                  <Text style={styles.browsePromotionsText}>Xem tất cả mã khuyến mãi</Text>
                  <Ionicons name="chevron-forward" size={18} color={COLORS.primary} />
                </TouchableOpacity>
              </>

            ) : (
              <View style={styles.appliedPromotionContainer}>
                <View style={styles.appliedPromotionInfo}>
                  <View style={styles.appliedPromotionHeader}>
                    <Ionicons name="checkmark-circle" size={20} color="#28a745" />
                    <Text style={styles.appliedPromotionTitle}>{appliedPromotion.maKhuyenMai}</Text>
                  </View>
                  <Text style={styles.appliedPromotionDesc}>
                    {appliedPromotion.moTa}
                  </Text>
                  <Text style={styles.appliedPromotionDiscount}>
                    Giảm {formatVietnamCurrency(promotionDiscount)} (-{appliedPromotion.phanTramGiam}%)
                  </Text>
                </View>
                <TouchableOpacity
                  style={styles.removePromotionButton}
                  onPress={removePromotion}
                >
                  <Ionicons name="close" size={20} color="#dc3545" />
                </TouchableOpacity>
              </View>
            )}
          </View>


          {/* Payment Method */}
          {!loadingPaymentMethods && paymentMethods.length > 0 ? (
            <PaymentMethodSelector
              paymentMethods={paymentMethods}
              selectedMethod={form.phuongThucThanhToan}
              onSelectMethod={handleSelectMethod}
            />
          ) : (
            <View style={styles.modernSection}>
              <View style={styles.sectionHeader}>
                <Ionicons name="card-outline" size={24} color={COLORS.primary} />
                <Text style={styles.modernSectionTitle}>Phương thức thanh toán</Text>
              </View>
              <View style={styles.loadingPaymentContainer}>
                <ActivityIndicator size="small" color={COLORS.primary} />
                <Text style={styles.loadingPaymentText}>Đang tải phương thức thanh toán...</Text>
              </View>
            </View>
          )}

          <View style={styles.bottomSpacing} />
        </ScrollView>

        {/* Bottom Button */}
        <View style={styles.bottomContainer}>
          <View style={styles.orderSummaryMini}>
            <Text style={styles.orderSummaryText}>Tổng thanh toán</Text>
            <Text style={styles.orderSummaryAmount}>{formatVietnamCurrency(total)}</Text>
          </View>

          <TouchableOpacity
            style={[styles.modernSubmitButton, submitting && styles.disabledButton]}
            onPress={handleSubmitOrder}
            disabled={submitting}
          >
            {submitting ? (
              <ActivityIndicator color="#fff" size="small" />
            ) : (
              <>
                <Ionicons name="checkmark-circle" size={24} color="white" />
                <Text style={styles.modernSubmitButtonText}>Xác nhận đặt hàng</Text>
              </>
            )}
          </TouchableOpacity>
        </View>
      </KeyboardAvoidingView>

      <Toast
        visible={toast.visible}
        message={toast.message}
        type={toast.type}
        onHide={hideToast}
      />

      {/* Promotion Bottom Sheet */}
      <PromotionBottomSheet
        visible={showPromotionSheet}
        onClose={() => setShowPromotionSheet(false)}
        onSelectPromotion={handleSelectPromotion}
        currentTotal={subtotal}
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

      {/* Card Payment Form Modal */}
      {showCardPaymentForm && (
        <View style={styles.modalOverlay}>
          <View style={styles.modalContainer}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Thanh toán bằng thẻ</Text>
              <TouchableOpacity
                style={styles.modalCloseButton}
                onPress={handleCardPaymentCancel}
              >
                <Ionicons name="close" size={24} color={COLORS.text} />
              </TouchableOpacity>
            </View>
            <View style={styles.modalContent}>
              <CardPaymentForm
                orderId={`TEMP_${Date.now()}`}
                amount={total}
                orderDescription={`Thanh toán đơn hàng TEMP_${Date.now()}`}
                onPaymentSuccess={handleCardPaymentSuccess}
                onCancel={handleCardPaymentCancel}
                customerEmail={user?.Email || form.email}
                customerPhone={user?.SoDienThoai || form.soDienThoai}
                customerName={user?.HoTen || form.hoTen}
              />
            </View>
          </View>
        </View>
      )}

    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  keyboardContainer: {
    flex: 1,
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    paddingBottom: 120,
  },
  headerButton: {
    padding: 10,
    marginLeft: -4,
    borderRadius: 20,
    backgroundColor: `${COLORS.primary}15`,
  },
  centerContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: COLORS.background,
  },
  loadingText: {
    marginTop: 12,
    fontSize: 16,
    color: COLORS.textSecondary,
    fontWeight: '500',
  },
  loginButton: {
    marginTop: 20,
    paddingHorizontal: 32,
    paddingVertical: 16,
    backgroundColor: COLORS.primary,
    borderRadius: 12,
    elevation: 3,
    shadowColor: COLORS.primary,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 4,
  },
  loginButtonText: {
    color: COLORS.surface,
    fontWeight: '700',
    fontSize: 16,
  },

  // Progress indicator
  progressContainer: {
    paddingHorizontal: 20,
    paddingVertical: 16,
    backgroundColor: COLORS.surface,
    marginBottom: 8,
  },
  progressBar: {
    height: 4,
    backgroundColor: COLORS.border,
    borderRadius: 2,
    marginBottom: 8,
  },
  progressFill: {
    height: '100%',
    backgroundColor: COLORS.primary,
    borderRadius: 2,
  },
  progressText: {
    fontSize: 12,
    color: COLORS.textSecondary,
    fontWeight: '600',
    textAlign: 'center',
  },
  // Modern sections
  modernSection: {
    backgroundColor: COLORS.surface,
    marginHorizontal: 16,
    marginBottom: 12,
    borderRadius: 16,
    padding: 20,
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
  },
  modernSectionTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: COLORS.text,
    marginLeft: 12,
  },
  // Order items
  orderItem: {
    flexDirection: 'row',
    paddingVertical: 12,
    alignItems: 'center',
    backgroundColor: COLORS.background,
    marginVertical: 4,
    borderRadius: 12,
    paddingHorizontal: 12,
  },
  itemImage: {
    width: 64,
    height: 64,
    borderRadius: 12,
    backgroundColor: COLORS.border,
    marginRight: 16,
  },
  itemContent: {
    flex: 1,
  },
  itemName: {
    fontSize: 15,
    color: COLORS.text,
    marginBottom: 4,
    fontWeight: '600',
  },
  itemDetail: {
    fontSize: 13,
    color: COLORS.textSecondary,
    marginBottom: 4,
  },
  itemTotal: {
    fontSize: 16,
    fontWeight: '700',
    color: COLORS.primary,
  },
  // Price card
  priceCard: {
    backgroundColor: COLORS.background,
    borderRadius: 12,
    padding: 16,
    marginTop: 16,
  },
  priceRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 8,
  },
  priceLabel: {
    fontSize: 15,
    color: COLORS.textSecondary,
    fontWeight: '500',
    marginLeft: 6,
  },
  priceValue: {
    fontSize: 15,
    color: COLORS.text,
    fontWeight: '600',
  },
  shippingInfo: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  discountInfo: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  discountLabel: {
    fontSize: 15,
    color: COLORS.success,
    fontWeight: '600',
    marginLeft: 6,
  },
  discountValue: {
    fontSize: 15,
    color: COLORS.success,
    fontWeight: '700',
  },
  priceDivider: {
    height: 1,
    backgroundColor: COLORS.border,
    marginVertical: 12,
  },
  totalPriceRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 8,
  },
  totalLabel: {
    fontSize: 18,
    fontWeight: '700',
    color: COLORS.text,
  },
  totalValue: {
    fontSize: 20,
    fontWeight: '800',
    color: COLORS.primary,
  },
  totalValueContainer: {
    alignItems: 'flex-end',
  },
  originalTotal: {
    fontSize: 14,
    color: COLORS.textSecondary,
    textDecorationLine: 'line-through',
    marginBottom: 2,
  },
  // Input styles
  inputLabel: {
    fontSize: 15,
    fontWeight: '600',
    color: COLORS.text,
    marginBottom: 8,
    marginTop: 16,
  },
  inputHint: {
    fontSize: 12,
    color: COLORS.textSecondary,
    marginTop: 4,
    fontStyle: 'italic',
  },
  input: {
    borderWidth: 2,
    borderColor: COLORS.border,
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 14,
    fontSize: 16,
    color: COLORS.text,
    backgroundColor: COLORS.surface,
    fontWeight: '500',
  },
  textArea: {
    minHeight: 80,
    textAlignVertical: 'top',
  },
  // Payment options
  paymentOption: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    borderWidth: 2,
    borderColor: COLORS.border,
    borderRadius: 12,
    marginBottom: 12,
    backgroundColor: COLORS.surface,
  },
  paymentOptionActive: {
    borderColor: COLORS.primary,
    backgroundColor: `${COLORS.primary}10`,
  },
  paymentInfo: {
    marginLeft: 16,
    flex: 1,
  },
  paymentTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: COLORS.text,
  },
  paymentDesc: {
    fontSize: 13,
    color: COLORS.textSecondary,
    marginTop: 4,
  },
  // Bottom section
  bottomSpacing: {
    height: 20,
  },
  modalOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 1000,
  },
  modalContainer: {
    backgroundColor: COLORS.surface,
    borderRadius: 16,
    margin: 20,
    maxHeight: '95%',
    width: '95%',
    elevation: 10,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    flex: 1,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 20,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: COLORS.text,
  },
  modalCloseButton: {
    padding: 8,
    borderRadius: 20,
    backgroundColor: COLORS.background,
  },
  modalContent: {
    flex: 1,
    padding: 0,
  },
  bottomContainer: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: COLORS.surface,
    paddingHorizontal: 20,
    paddingTop: 16,
    paddingBottom: Platform.OS === 'ios' ? 32 : 20,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    elevation: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -4 },
    shadowOpacity: 0.15,
    shadowRadius: 12,
  },
  orderSummaryMini: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  orderSummaryText: {
    fontSize: 16,
    color: COLORS.textSecondary,
    fontWeight: '500',
  },
  orderSummaryAmount: {
    fontSize: 22,
    fontWeight: '800',
    color: COLORS.primary,
  },
  modernSubmitButton: {
    backgroundColor: COLORS.primary,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: 18,
    paddingHorizontal: 24,
    borderRadius: 16,
    elevation: 4,
    shadowColor: COLORS.primary,
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.3,
    shadowRadius: 6,
  },
  modernSubmitButtonText: {
    color: COLORS.surface,
    fontSize: 18,
    fontWeight: '700',
    marginLeft: 8,
  },
  disabledButton: {
    opacity: 0.6,
  },
  // Promotion styles  
  promotionInput: {
    marginBottom: 16,
  },
  inputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  promotionInputWrapper: {
    flex: 1,
    position: 'relative',
  },
  promotionCodeInput: {
    borderWidth: 2,
    borderColor: COLORS.border,
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 14,
    paddingRight: 50, // Make room for indicators
    fontSize: 16,
    color: COLORS.text,
    backgroundColor: COLORS.surface,
    textTransform: 'uppercase',
    fontWeight: '600',
  },
  checkingIndicator: {
    position: 'absolute',
    right: 16,
    top: '50%',
    transform: [{ translateY: -10 }],
  },
  successIndicator: {
    position: 'absolute',
    right: 16,
    top: '50%',
    transform: [{ translateY: -10 }],
  },
  errorIndicator: {
    position: 'absolute',
    right: 16,
    top: '50%',
    transform: [{ translateY: -10 }],
  },
  applyPromotionButton: {
    backgroundColor: COLORS.primary,
    paddingHorizontal: 20,
    paddingVertical: 14,
    borderRadius: 12,
    minWidth: 90,
    alignItems: 'center',
    elevation: 2,
    shadowColor: COLORS.primary,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
  },
  applyPromotionButtonText: {
    color: COLORS.surface,
    fontSize: 15,
    fontWeight: '700',
  },
  browsePromotionsButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 14,
    paddingHorizontal: 16,
    borderRadius: 12,
    borderWidth: 1.5,
    borderColor: COLORS.primary,
    backgroundColor: `${COLORS.primary}05`,
    marginTop: 12,
  },
  browsePromotionsText: {
    fontSize: 15,
    fontWeight: '600',
    color: COLORS.primary,
  },
  promotionErrorContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 8,
    paddingHorizontal: 4,
    gap: 6,
  },
  promotionErrorText: {
    fontSize: 13,
    color: COLORS.error,
    fontWeight: '500',
    flex: 1,
  },
  appliedPromotionContainer: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    backgroundColor: `${COLORS.success}15`,
    borderRadius: 12,
    padding: 16,
    borderWidth: 2,
    borderColor: `${COLORS.success}30`,
    marginBottom: 16,
  },
  appliedPromotionInfo: {
    flex: 1,
  },
  appliedPromotionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 6,
  },
  appliedPromotionTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: COLORS.text,
    marginLeft: 8,
  },
  appliedPromotionDesc: {
    fontSize: 13,
    color: COLORS.textSecondary,
    marginBottom: 6,
    lineHeight: 18,
  },
  appliedPromotionDiscount: {
    fontSize: 15,
    fontWeight: '700',
    color: COLORS.success,
  },
  removePromotionButton: {
    padding: 8,
    borderRadius: 8,
    backgroundColor: `${COLORS.error}20`,
  },
  explorePromotionsButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: COLORS.primary,
    borderRadius: 12,
    paddingVertical: 12,
    paddingHorizontal: 16,
    backgroundColor: `${COLORS.primary}08`,
  },
  explorePromotionsText: {
    fontSize: 15,
    color: COLORS.primary,
    marginLeft: 8,
    fontWeight: '700',
  },

  // Customer info display styles
  shippingInfoDisplay: {
    backgroundColor: COLORS.background,
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  customerInfoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  customerName: {
    fontSize: 16,
    fontWeight: '600',
    color: COLORS.text,
  },
  dividerDot: {
    width: 4,
    height: 4,
    borderRadius: 2,
    backgroundColor: COLORS.textSecondary,
    marginHorizontal: 8,
  },
  customerPhone: {
    fontSize: 16,
    fontWeight: '500',
    color: COLORS.text,
  },
  customerAddress: {
    fontSize: 15,
    color: COLORS.textSecondary,
    lineHeight: 20,
    marginBottom: 12,
  },
  updateInfoButton: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: COLORS.primary,
    backgroundColor: `${COLORS.primary}08`,
  },
  updateInfoText: {
    fontSize: 14,
    color: COLORS.primary,
    fontWeight: '600',
    marginLeft: 4,
  },
  noteSection: {
    marginTop: 8,
  },

  // Missing info styles
  missingInfoContainer: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    padding: 4,
  },
  missingInfoContent: {
    flex: 1,
    marginLeft: 12,
  },
  missingInfoTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: COLORS.text,
    marginBottom: 4,
  },
  missingInfoDesc: {
    fontSize: 14,
    color: COLORS.textSecondary,
    marginBottom: 12,
    lineHeight: 20,
  },
  addInfoButton: {
    backgroundColor: COLORS.primary,
    paddingVertical: 8,
    paddingHorizontal: 16,
    borderRadius: 8,
    alignSelf: 'flex-start',
  },
  addInfoButtonText: {
    fontSize: 14,
    color: COLORS.surface,
    fontWeight: '600',
  },

  // Loading payment styles
  loadingPaymentContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 20,
    gap: 12,
  },
  loadingPaymentText: {
    fontSize: 14,
    color: COLORS.textSecondary,
    fontWeight: '500',
  },
});