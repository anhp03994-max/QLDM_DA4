import React, { useState, useEffect, useCallback, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  Linking,
  StatusBar,
} from 'react-native';
import { Stack, router, useLocalSearchParams } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '@/shared/context/AuthContext';
import { paymentService, PaymentResponse, MoMoPaymentResponse } from '@/core/api/paymentService';
import { orderService, CreateOrderRequest } from '@/core/api/orderService';
import apiClient from '@/core/api/client';
import QRCodeDisplay from '@/shared/components/QRCodeDisplay';
import { formatVietnamCurrency } from '@/shared/utils/currency';
import { useToast, useConfirmation } from '@/shared/hooks';
import { ConfirmationDialog } from '@/shared/components/ConfirmationDialog';
import { Toast } from '@/shared/components/toast';

const COLORS = {
  primary: '#004d99',
  secondary: '#004D40',
  success: '#00C853',
  warning: '#FF9800',
  error: '#dc3545',
  background: '#f5f5f5',
  surface: '#FFFFFF',
  text: '#212121',
  textSecondary: '#757575',
  border: '#E0E0E0',
  accent: '#dc3545',
};

interface PaymentScreenParams {
  orderId: string;
  amount: string;
  orderDescription: string;
  paymentMethod: 'QR' | 'MOMO'; // Thêm MOMO
  customerInfo?: string;
  orderData?: string; // JSON string of order data
  cartItems?: string; // JSON string of cart items
  fromCart?: string;
  selectedItemIds?: string;
}

export default function PaymentScreen() {
  const { user } = useAuth();
  const params = useLocalSearchParams() as unknown as PaymentScreenParams;
  const { showSuccess, showError } = useToast();
  const { confirmation, showErrorMessage } = useConfirmation();

  // Toast functions
  const showToast = useCallback((message: string, type: 'success' | 'error' = 'success') => {
    setToast({ visible: true, message, type });
  }, []);

  const hideToast = useCallback(() => {
    setToast({ visible: false, message: '', type: 'success' });
  }, []);

  // Show confirmation dialog
  const showPaymentConfirmDialog = useCallback(() => {
    setShowConfirmDialog(true);
  }, []);


  // Handle cancel payment choice
  const handleCancelChoice = useCallback(() => {
    setShowConfirmDialog(false);
    showToast('Đã hủy xác nhận thanh toán', 'error');
  }, [showToast]);

  // Debug logging
  console.log('PaymentScreen params:', params);

  // Parse params first
  const orderId = params.orderId;
  const amount = parseFloat(params.amount);
  const orderDescription = params.orderDescription;
  const paymentMethod = params.paymentMethod;
  const customerInfo = params.customerInfo ? JSON.parse(params.customerInfo) : null;

  const [paymentData, setPaymentData] = useState<PaymentResponse | MoMoPaymentResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [processing, setProcessing] = useState(false);
  const [toast, setToast] = useState({ visible: false, message: '', type: 'success' as 'success' | 'error' });
  const [showConfirmDialog, setShowConfirmDialog] = useState(false);
  const paymentCreatedRef = useRef(false);

  // Store params in refs to avoid dependency issues
  const paramsRef = useRef({
    orderId,
    amount,
    orderDescription,
    paymentMethod,
    customerInfo
  });

  // Update refs when params change
  useEffect(() => {
    paramsRef.current = {
      orderId,
      amount,
      orderDescription,
      paymentMethod,
      customerInfo
    };
  }, [orderId, amount, orderDescription, paymentMethod, customerInfo]);

  // Create order after successful payment
  const createOrderAfterPayment = useCallback(async () => {
    try {
      if (!params.orderData) {
        throw new Error('Không có dữ liệu đơn hàng');
      }

      const orderData: CreateOrderRequest = JSON.parse(params.orderData);

      // Create the order
      const result = await orderService.createOrder(orderData);

      if (result.success) {
        // Clear cart items
        if (params.fromCart === 'true' && params.selectedItemIds) {
          const cartItems = JSON.parse(params.cartItems || '[]');
          const removePromises = cartItems.map((item: any) =>
            apiClient.delete(`/giohang/${item.GioHangID}`)
          );
          await Promise.allSettled(removePromises);
        } else {
          await apiClient.delete('/giohang/clear', {
            headers: { 'x-user-id': user?.UserID }
          }).catch(() => { });
        }

        // Navigate to success page
        const orderId = result.data?.DonHangID || result.maDonHang;
        router.replace({
          pathname: '/order-success',
          params: {
            maDonHang: result.maDonHang || `DH${Date.now()}`,
            orderId: orderId,
            cartItems: params.cartItems,
          }
        });
      } else {
        showError('Không thể tạo đơn hàng sau thanh toán thành công');
      }
    } catch (error: any) {
      console.error('Create order after payment error:', error);
      showError('Có lỗi xảy ra khi tạo đơn hàng');
    }
  }, [params.orderData, params.fromCart, params.selectedItemIds, params.cartItems, user?.UserID, showError]);

  // Process payment confirmation after user confirms
  const processPaymentConfirmation = useCallback(async () => {
    console.log('Starting payment confirmation process...');
    if (!paymentData?.paymentId) {
      console.log('No payment data found');
      showToast('Không có thông tin thanh toán để xác nhận', 'error');
      return;
    }

    console.log('Payment data found:', paymentData);
    setProcessing(true);
    try {
      // Call backend to confirm payment and send QR code via email
      const response = await apiClient.post('/payment/confirm-payment', {
        paymentId: paymentData.paymentId,
        qrCode: paymentData.qrCode,
        qrImageUrl: paymentData.qrImageUrl, // Thêm qrImageUrl
        qrContent: paymentData.qrContent,
        amount: amount,
        orderDescription: orderDescription,
        customerEmail: user?.Email || customerInfo?.email
      });

      if (response.data.success) {
        console.log('Payment confirmation successful, creating order...');
        // Tạo order ngay lập tức
        createOrderAfterPayment();
      } else {
        console.log('Payment confirmation failed:', response.data.message);
        showToast(response.data.message || 'Không thể xác nhận thanh toán', 'error');
        showError(response.data.message || 'Không thể xác nhận thanh toán');
      }
    } catch (error: any) {
      console.error('Confirm payment error:', error);
      showToast('Có lỗi xảy ra khi xác nhận thanh toán', 'error');
      showError('Có lỗi xảy ra khi xác nhận thanh toán');
    } finally {
      setProcessing(false);
    }
  }, [paymentData, amount, orderDescription, user?.Email, customerInfo?.email, showToast, showSuccess, showError, createOrderAfterPayment]);

  // Handle confirm payment choice
  const handleConfirmChoice = useCallback(() => {
    console.log('User confirmed payment, proceeding...');
    setShowConfirmDialog(false);
    // Proceed with payment confirmation
    processPaymentConfirmation();
  }, [processPaymentConfirmation]);

  // Handle confirm payment for QR - show dialog first
  const handleConfirmPayment = useCallback(() => {
    if (!paymentData?.paymentId) {
      showToast('Không có thông tin thanh toán để xác nhận', 'error');
      return;
    }

    // Show confirmation dialog
    showPaymentConfirmDialog();
  }, [paymentData, showToast, showPaymentConfirmDialog]);

  const createPayment = useCallback(async () => {
    const { orderId, amount, orderDescription, paymentMethod, customerInfo } = paramsRef.current;

    setLoading(true);
    try {
      let response: PaymentResponse | MoMoPaymentResponse;

      const paymentRequest = {
        orderId,
        amount,
        orderDescription,
        customerInfo: customerInfo || {
          name: user?.HoTen || '',
          phone: user?.SoDienThoai || '',
          email: user?.Email || '',
        },
        orderData: params.orderData // Thêm orderData để backend tạo đơn hàng
      };

      console.log('Creating payment with request:', paymentRequest);
      console.log('Payment method:', paymentMethod);

      switch (paymentMethod) {
        case 'QR':
          console.log('Creating VietQR payment...');
          response = await paymentService.createVietQRPayment(paymentRequest);
          break;

        case 'MOMO':
          console.log('Creating MoMo payment...');
          response = await paymentService.createMoMoPayment(paymentRequest);
          break;

        default:
          throw new Error('Phương thức thanh toán không được hỗ trợ');
      }

      console.log('Payment response:', response);

      if (response.success) {
        setPaymentData(response);

        // Xử lý theo từng phương thức thanh toán
        if (paymentMethod === 'QR') {
          showSuccess('QR code đã được tạo thành công! Vui lòng thanh toán và chờ admin xác nhận.');
        } else if (paymentMethod === 'MOMO') {
          showSuccess('Đã tạo thanh toán MoMo thành công!');

          // Lưu thông tin đơn hàng vào AsyncStorage để Order Success có thể đọc
          try {
            const AsyncStorage = require('@react-native-async-storage/async-storage').default;
            await AsyncStorage.setItem(`order_${orderId}`, JSON.stringify({
              orderData: params.orderData,
              cartItems: params.cartItems,
              amount: params.amount,
              orderDescription: params.orderDescription,
              customerInfo: params.customerInfo,
            }));
            console.log('Saved order data to AsyncStorage for orderId:', orderId);
          } catch (storageError) {
            console.error('Error saving to AsyncStorage:', storageError);
          }

          // Tự động mở MoMo app nếu có deeplink
          const momoResponse = response as MoMoPaymentResponse;
          if (momoResponse.deeplink) {
            try {
              const supported = await Linking.canOpenURL(momoResponse.deeplink);
              if (supported) {
                await Linking.openURL(momoResponse.deeplink);
              } else if (momoResponse.payUrl) {
                // Fallback to web if deeplink not supported
                await Linking.openURL(momoResponse.payUrl);
              }
            } catch (linkError) {
              console.error('Error opening MoMo link:', linkError);
            }
          }
        }
      } else {
        throw new Error(response.message || 'Không thể tạo thanh toán');
      }
    } catch (error: any) {
      console.error('Payment creation error:', error);

      // Xử lý lỗi VietQR đặc biệt
      if (error.message && error.message.includes('Chưa cấu hình thông tin tài khoản ngân hàng cho VietQR')) {
        showError('VietQR đang ở chế độ demo. Vui lòng chọn phương thức thanh toán khác.');
      } else {
        showError(error.message || 'Có lỗi xảy ra khi tạo thanh toán');
      }
    } finally {
      setLoading(false);
    }
  }, [user?.HoTen, user?.SoDienThoai, user?.Email, showSuccess, showError, createOrderAfterPayment]);

  // Validate params and create payment once on mount
  useEffect(() => {
    // Prevent multiple calls
    if (paymentCreatedRef.current) {
      return;
    }

    const { orderId, amount, paymentMethod } = paramsRef.current;

    // Validate required params
    if (!orderId || isNaN(amount) || !paymentMethod) {
      console.error('Missing or invalid payment params:', {
        orderId,
        amount,
        paymentMethod,
        amountType: typeof amount,
        amountValue: params.amount
      });
      showErrorMessage('Thiếu thông tin thanh toán. Vui lòng thử lại.');
      setTimeout(() => router.back(), 2000);
      return;
    }

    // Validate payment method
    if (!['QR', 'MOMO'].includes(paymentMethod)) {
      console.error('Invalid payment method:', paymentMethod);
      showErrorMessage(`Phương thức thanh toán "${paymentMethod}" không được hỗ trợ.`);
      setTimeout(() => router.back(), 2000);
      return;
    }

    // Validate amount
    if (amount <= 0) {
      console.error('Invalid amount:', amount);
      showErrorMessage('Số tiền thanh toán không hợp lệ.');
      setTimeout(() => router.back(), 2000);
      return;
    }

    // Mark as created and create payment
    paymentCreatedRef.current = true;
    createPayment();
  }, [createPayment, showErrorMessage, params.amount]);


  const handleOpenPayment = async () => {
    if (!paymentData?.paymentUrl) return;

    setProcessing(true);
    try {
      const supported = await Linking.canOpenURL(paymentData.paymentUrl);
      if (supported) {
        await Linking.openURL(paymentData.paymentUrl);
      } else {
        showErrorMessage('Không thể mở liên kết thanh toán. Vui lòng thử lại.');
      }
    } catch (error) {
      console.error('Error opening payment URL:', error);
      showErrorMessage('Không thể mở ứng dụng thanh toán');
    }
  };

  const handleRefresh = () => {
    paymentCreatedRef.current = false;
    setPaymentData(null);
    createPayment();
  };


  const getPaymentMethodTitle = () => {
    switch (paymentMethod) {
      case 'QR':
        return 'Thanh toán QR Code';
      case 'MOMO':
        return 'Thanh toán MoMo';
      default:
        return 'Thanh toán';
    }
  };

  if (loading) {
    return (
      <View style={styles.container}>
        <StatusBar backgroundColor={COLORS.surface} barStyle="dark-content" />
        <Stack.Screen
          options={{
            title: getPaymentMethodTitle(),
            headerShown: true,
            headerStyle: { backgroundColor: COLORS.surface },
            headerTintColor: COLORS.text,
          }}
        />

        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={COLORS.primary} />
          <Text style={styles.loadingText}>Đang tạo yêu cầu thanh toán...</Text>
        </View>
      </View>
    );
  }

  if (!paymentData || !paymentData.success) {
    return (
      <View style={styles.container}>
        <StatusBar backgroundColor={COLORS.surface} barStyle="dark-content" />
        <Stack.Screen
          options={{
            title: getPaymentMethodTitle(),
            headerShown: true,
            headerStyle: { backgroundColor: COLORS.surface },
            headerTintColor: COLORS.text,
          }}
        />

        <View style={styles.errorContainer}>
          <Ionicons name="alert-circle" size={64} color={COLORS.error} />
          <Text style={styles.errorTitle}>Không thể tạo thanh toán</Text>
          <Text style={styles.errorMessage}>
            {paymentData?.message || 'Có lỗi xảy ra khi tạo yêu cầu thanh toán'}
          </Text>

          <TouchableOpacity
            style={styles.retryButton}
            onPress={handleRefresh}
          >
            <Ionicons name="refresh" size={20} color="white" />
            <Text style={styles.retryButtonText}>Thử lại</Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <StatusBar backgroundColor={COLORS.surface} barStyle="dark-content" />
      <Stack.Screen
        options={{
          title: getPaymentMethodTitle(),
          headerShown: true,
          headerStyle: { backgroundColor: COLORS.surface },
          headerTintColor: COLORS.text,
        }}
      />

      <ScrollView style={styles.scrollView} showsVerticalScrollIndicator={false}>
        {/* QR Code Display for VietQR */}
        {paymentMethod === 'QR' && (
          <QRCodeDisplay
            qrCode={paymentData.qrCode}
            qrContent={paymentData.qrContent}
            amount={amount}
            orderDescription={orderDescription}
            paymentMethod={paymentMethod}
            onRefresh={handleRefresh}
            refreshing={loading}
            onConfirmPayment={handleConfirmPayment}
            isConfirming={processing}
          />
        )}

        {/* MoMo Payment Display */}
        {paymentMethod === 'MOMO' && (
          <View style={styles.momoContainer}>
            <View style={styles.momoHeader}>
              <Ionicons name="wallet" size={48} color="#A50064" />
              <Text style={styles.momoTitle}>Thanh toán MoMo</Text>
              <Text style={styles.momoSubtitle}>
                Nhấn nút bên dưới để mở ứng dụng MoMo và hoàn tất thanh toán
              </Text>
            </View>

            <View style={styles.amountContainer}>
              <Text style={styles.amountLabel}>Số tiền</Text>
              <Text style={styles.amount}>{formatVietnamCurrency(amount)}</Text>
            </View>

            {/* MoMo Action Buttons */}
            <View style={styles.momoActions}>
              {(() => {
                const momoData = paymentData as MoMoPaymentResponse;
                return (
                  <>
                    {momoData.deeplink && (
                      <TouchableOpacity
                        style={[styles.momoButton, styles.momoButtonPrimary]}
                        onPress={async () => {
                          try {
                            const supported = await Linking.canOpenURL(momoData.deeplink!);
                            if (supported) {
                              await Linking.openURL(momoData.deeplink!);
                            } else {
                              showError('Không thể mở ứng dụng MoMo');
                            }
                          } catch (error) {
                            console.error('Error opening MoMo app:', error);
                            showError('Có lỗi khi mở ứng dụng MoMo');
                          }
                        }}
                      >
                        <Ionicons name="phone-portrait" size={24} color="white" />
                        <Text style={styles.momoButtonText}>Mở ứng dụng MoMo</Text>
                      </TouchableOpacity>
                    )}

                    {momoData.payUrl && (
                      <TouchableOpacity
                        style={[styles.momoButton, styles.momoButtonSecondary]}
                        onPress={async () => {
                          try {
                            await Linking.openURL(momoData.payUrl!);
                          } catch (error) {
                            console.error('Error opening MoMo web:', error);
                            showError('Có lỗi khi mở trang thanh toán');
                          }
                        }}
                      >
                        <Ionicons name="globe" size={24} color="#A50064" />
                        <Text style={[styles.momoButtonText, { color: '#A50064' }]}>Thanh toán qua Web</Text>
                      </TouchableOpacity>
                    )}
                  </>
                );
              })()}
            </View>

            {/* MoMo Instructions */}
            <View style={styles.momoInstructions}>
              <Text style={styles.instructionsTitle}>Hướng dẫn thanh toán:</Text>
              <View style={styles.instructionItem}>
                <Ionicons name="checkmark-circle" size={20} color="#00C853" />
                <Text style={styles.instructionText}>Nhấn "Mở ứng dụng MoMo"</Text>
              </View>
              <View style={styles.instructionItem}>
                <Ionicons name="checkmark-circle" size={20} color="#00C853" />
                <Text style={styles.instructionText}>Xác nhận thanh toán trong app MoMo</Text>
              </View>
              <View style={styles.instructionItem}>
                <Ionicons name="checkmark-circle" size={20} color="#00C853" />
                <Text style={styles.instructionText}>Chờ xác nhận từ hệ thống</Text>
              </View>
            </View>

            {/* Refresh Button */}
            <TouchableOpacity
              style={styles.refreshButton}
              onPress={handleRefresh}
            >
              <Ionicons name="refresh" size={20} color={COLORS.primary} />
              <Text style={styles.refreshButtonText}>Tạo lại thanh toán</Text>
            </TouchableOpacity>
          </View>
        )}

        {/* Payment URL - removed VNPay */}
        {false && (
          <View style={styles.paymentUrlContainer}>
            <View style={styles.paymentInfo}>
              <Ionicons
                name="card"
                size={48}
                color={COLORS.primary}
              />
              <Text style={styles.paymentTitle}>
                Thanh toán VNPay
              </Text>
              <Text style={styles.paymentSubtitle}>
                Nhấn nút bên dưới để chuyển đến trang thanh toán
              </Text>
            </View>

            <View style={styles.amountContainer}>
              <Text style={styles.amountLabel}>Số tiền</Text>
              <Text style={styles.amount}>{formatVietnamCurrency(amount)}</Text>
            </View>

            <TouchableOpacity
              style={[styles.paymentButton, processing && styles.paymentButtonDisabled]}
              onPress={handleOpenPayment}
              disabled={processing}
            >
              {processing ? (
                <ActivityIndicator color="white" size="small" />
              ) : (
                <>
                  <Ionicons name="arrow-forward" size={24} color="white" />
                  <Text style={styles.paymentButtonText}>
                    Thanh toán VNPay
                  </Text>
                </>
              )}
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.refreshButton}
              onPress={handleRefresh}
            >
              <Ionicons name="refresh" size={20} color={COLORS.primary} />
              <Text style={styles.refreshButtonText}>Tạo lại thanh toán</Text>
            </TouchableOpacity>
          </View>
        )}


        {/* Payment Status */}
        <View style={styles.statusContainer}>
          <Text style={styles.statusTitle}>Trạng thái thanh toán</Text>
          <View style={styles.statusRow}>
            <View style={styles.statusIndicator} />
            <Text style={styles.statusText}>Chờ thanh toán</Text>
          </View>
          <Text style={styles.statusDescription}>
            Vui lòng hoàn tất thanh toán để xác nhận đơn hàng
          </Text>
        </View>

        {/* Order Info */}
        <View style={styles.orderInfoContainer}>
          <Text style={styles.orderInfoTitle}>Thông tin đơn hàng</Text>
          <View style={styles.orderInfoRow}>
            <Text style={styles.orderInfoLabel}>Mã đơn hàng:</Text>
            <Text style={styles.orderInfoValue}>{orderId}</Text>
          </View>
          <View style={styles.orderInfoRow}>
            <Text style={styles.orderInfoLabel}>Nội dung:</Text>
            <Text style={styles.orderInfoValue}>{orderDescription}</Text>
          </View>
          <View style={styles.orderInfoRow}>
            <Text style={styles.orderInfoLabel}>Số tiền:</Text>
            <Text style={styles.orderInfoValue}>{formatVietnamCurrency(amount)}</Text>
          </View>
        </View>
      </ScrollView>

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

      {/* Payment Confirmation Dialog */}
      <ConfirmationDialog
        visible={showConfirmDialog}
        title="Xác nhận thanh toán"
        message="Bạn có chắc chắn muốn xác nhận thanh toán QR này không?"
        confirmText="Xác nhận"
        cancelText="Hủy"
        type="info"
        onConfirm={handleConfirmChoice}
        onCancel={handleCancelChoice}
      />

      {/* Toast */}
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
    backgroundColor: COLORS.background,
  },
  scrollView: {
    flex: 1,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: COLORS.background,
  },
  loadingText: {
    marginTop: 16,
    fontSize: 16,
    color: COLORS.textSecondary,
    fontWeight: '500',
  },
  errorContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: COLORS.background,
    padding: 32,
  },
  errorTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: COLORS.text,
    marginTop: 16,
    marginBottom: 8,
  },
  errorMessage: {
    fontSize: 16,
    color: COLORS.textSecondary,
    textAlign: 'center',
    lineHeight: 22,
    marginBottom: 24,
  },
  retryButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.primary,
    paddingVertical: 12,
    paddingHorizontal: 24,
    borderRadius: 12,
    gap: 8,
  },
  retryButtonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: '600',
  },
  paymentUrlContainer: {
    backgroundColor: COLORS.surface,
    borderRadius: 16,
    padding: 24,
    margin: 16,
    elevation: 4,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
  },
  paymentInfo: {
    alignItems: 'center',
    marginBottom: 24,
  },
  paymentTitle: {
    fontSize: 22,
    fontWeight: '700',
    color: COLORS.text,
    marginTop: 12,
    marginBottom: 8,
  },
  paymentSubtitle: {
    fontSize: 16,
    color: COLORS.textSecondary,
    textAlign: 'center',
    lineHeight: 22,
  },
  amountContainer: {
    backgroundColor: COLORS.background,
    borderRadius: 12,
    padding: 20,
    alignItems: 'center',
    marginBottom: 24,
  },
  amountLabel: {
    fontSize: 14,
    color: COLORS.textSecondary,
    marginBottom: 8,
  },
  amount: {
    fontSize: 28,
    fontWeight: '800',
    color: COLORS.primary,
  },
  paymentButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.primary,
    paddingVertical: 16,
    paddingHorizontal: 24,
    borderRadius: 12,
    marginBottom: 16,
    gap: 8,
    elevation: 4,
    shadowColor: COLORS.primary,
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.3,
    shadowRadius: 6,
  },
  paymentButtonDisabled: {
    opacity: 0.6,
  },
  paymentButtonText: {
    color: 'white',
    fontSize: 18,
    fontWeight: '700',
  },
  refreshButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.surface,
    borderWidth: 2,
    borderColor: COLORS.primary,
    paddingVertical: 12,
    paddingHorizontal: 20,
    borderRadius: 12,
    gap: 8,
  },
  refreshButtonText: {
    color: COLORS.primary,
    fontSize: 16,
    fontWeight: '600',
  },
  statusContainer: {
    backgroundColor: COLORS.surface,
    borderRadius: 16,
    padding: 20,
    margin: 16,
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
  },
  statusTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: COLORS.text,
    marginBottom: 12,
  },
  statusRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  statusIndicator: {
    width: 12,
    height: 12,
    borderRadius: 6,
    backgroundColor: COLORS.warning,
    marginRight: 12,
  },
  statusText: {
    fontSize: 16,
    fontWeight: '600',
    color: COLORS.text,
  },
  statusDescription: {
    fontSize: 14,
    color: COLORS.textSecondary,
    lineHeight: 20,
  },
  orderInfoContainer: {
    backgroundColor: COLORS.surface,
    borderRadius: 16,
    padding: 20,
    margin: 16,
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
  },
  orderInfoTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: COLORS.text,
    marginBottom: 16,
  },
  orderInfoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  orderInfoLabel: {
    fontSize: 14,
    color: COLORS.textSecondary,
    fontWeight: '500',
  },
  orderInfoValue: {
    fontSize: 14,
    color: COLORS.text,
    fontWeight: '600',
    flex: 1,
    textAlign: 'right',
  },
  // MoMo Styles
  momoContainer: {
    backgroundColor: COLORS.surface,
    borderRadius: 16,
    padding: 24,
    margin: 16,
    elevation: 4,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
  },
  momoHeader: {
    alignItems: 'center',
    marginBottom: 24,
  },
  momoTitle: {
    fontSize: 22,
    fontWeight: '700',
    color: COLORS.text,
    marginTop: 12,
    marginBottom: 8,
  },
  momoSubtitle: {
    fontSize: 16,
    color: COLORS.textSecondary,
    textAlign: 'center',
    lineHeight: 22,
  },
  momoActions: {
    gap: 12,
    marginBottom: 24,
  },
  momoButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 16,
    paddingHorizontal: 24,
    borderRadius: 12,
    gap: 8,
    elevation: 3,
  },
  momoButtonPrimary: {
    backgroundColor: '#A50064',
    shadowColor: '#A50064',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.3,
    shadowRadius: 6,
  },
  momoButtonSecondary: {
    backgroundColor: COLORS.surface,
    borderWidth: 2,
    borderColor: '#A50064',
  },
  momoButtonText: {
    color: 'white',
    fontSize: 18,
    fontWeight: '700',
  },
  momoInstructions: {
    backgroundColor: `${COLORS.primary}05`,
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
  },
  instructionsTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: COLORS.text,
    marginBottom: 12,
  },
  instructionItem: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
    gap: 12,
  },
  instructionText: {
    fontSize: 14,
    color: COLORS.text,
    flex: 1,
  },
});
