import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Image,
  ActivityIndicator,
  TouchableOpacity,
  Alert,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as Clipboard from 'expo-clipboard';
import { formatVietnamCurrency } from '@/shared/utils/currency';

interface QRCodeDisplayProps {
  qrCode?: string;
  qrContent?: string;
  amount: number;
  orderDescription: string;
  paymentMethod: string;
  onRefresh?: () => void;
  refreshing?: boolean;
  onConfirmPayment?: () => void;
  isConfirming?: boolean;
}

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

export default function QRCodeDisplay({
  qrCode,
  qrContent,
  amount,
  orderDescription,
  paymentMethod,
  onRefresh,
  refreshing = false,
  onConfirmPayment,
  isConfirming = false,
}: QRCodeDisplayProps) {
  const [copied, setCopied] = useState(false);
  const [imageLoading, setImageLoading] = useState(true);
  const [imageError, setImageError] = useState(false);

  const handleCopyQRContent = async () => {
    if (qrContent) {
      try {
        await Clipboard.setStringAsync(qrContent);
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
      } catch {
        Alert.alert('Lỗi', 'Không thể sao chép nội dung QR');
      }
    }
  };

  const handleConfirmPayment = () => {
    if (onConfirmPayment) {
      onConfirmPayment();
    }
  };

  const getPaymentMethodInfo = () => {
    switch (paymentMethod) {
      case 'QR':
        return {
          title: 'Thanh toán bằng QR Code',
          subtitle: 'Quét mã QR bằng ứng dụng ngân hàng',
          icon: 'qr-code',
          instructions: [
            '1. Mở ứng dụng ngân hàng của bạn',
            '2. Chọn chức năng "Quét mã QR"',
            '3. Quét mã QR bên dưới',
            '4. Kiểm tra thông tin và xác nhận thanh toán'
          ]
        };
      default:
        return {
          title: 'Thanh toán',
          subtitle: 'Vui lòng hoàn tất thanh toán',
          icon: 'card',
          instructions: []
        };
    }
  };

  const paymentInfo = getPaymentMethodInfo();

  if (refreshing) {
    return (
      <View style={styles.container}>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={COLORS.primary} />
          <Text style={styles.loadingText}>Đang tạo mã thanh toán...</Text>
        </View>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <Ionicons name={paymentInfo.icon as any} size={32} color={COLORS.primary} />
        <View style={styles.headerText}>
          <Text style={styles.title}>{paymentInfo.title}</Text>
          <Text style={styles.subtitle}>{paymentInfo.subtitle}</Text>
        </View>
        {onRefresh && (
          <TouchableOpacity onPress={onRefresh} style={styles.refreshButton}>
            <Ionicons name="refresh" size={24} color={COLORS.primary} />
          </TouchableOpacity>
        )}
      </View>

      {/* Amount */}
      <View style={styles.amountContainer}>
        <Text style={styles.amountLabel}>Số tiền thanh toán</Text>
        <Text style={styles.amount}>{formatVietnamCurrency(amount)}</Text>
        <Text style={styles.amountSubtext}>VND</Text>
      </View>

      {/* Order Description */}
      <View style={styles.descriptionContainer}>
        <Text style={styles.descriptionLabel}>Nội dung</Text>
        <Text style={styles.description}>{orderDescription}</Text>
      </View>

      {/* QR Code */}
      {qrCode && (
        <View style={styles.qrContainer}>
          <View style={styles.qrImageContainer}>
            {imageLoading && (
              <View style={styles.qrLoadingContainer}>
                <ActivityIndicator size="large" color={COLORS.primary} />
                <Text style={styles.qrLoadingText}>Đang tải mã QR...</Text>
              </View>
            )}
            {imageError && (
              <View style={styles.errorContainer}>
                <Ionicons name="alert-circle" size={48} color={COLORS.accent} />
                <Text style={styles.errorText}>Không thể tải hình ảnh QR</Text>
                <Text style={[styles.errorText, { fontSize: 12, marginTop: 8 }]}>
                  Vui lòng sử dụng nội dung QR bên dưới
                </Text>
              </View>
            )}
            <Image 
              source={{ 
                uri: qrCode,
                cache: 'force-cache'
              }} 
              style={[styles.qrCode, { opacity: imageLoading || imageError ? 0 : 1 }]}
              onLoad={() => {
                console.log('QR Code image loaded successfully:', qrCode);
                setImageLoading(false);
                setImageError(false);
              }}
              onError={(error) => {
                console.error('Error loading QR Code image:', error.nativeEvent.error, qrCode);
                setImageLoading(false);
                setImageError(true);
              }}
              resizeMode="contain"
              onLoadStart={() => {
                console.log('QR Code image loading started:', qrCode);
                setImageLoading(true);
                setImageError(false);
              }}
            />
          </View>
          <Text style={styles.qrHint}>
            Quét mã QR bằng ứng dụng ngân hàng
          </Text>
          {imageError && qrContent && (
            <View style={styles.fallbackContainer}>
              <Text style={styles.fallbackTitle}>Nội dung QR Code:</Text>
              <View style={styles.fallbackContent}>
                <Text style={styles.fallbackText}>{qrContent}</Text>
              </View>
            </View>
          )}
        </View>
      )}

      {/* QR Content Display (when no QR image available) */}
      {!qrCode && qrContent && (
        <View style={styles.qrContentDisplay}>
          <View style={styles.qrPlaceholder}>
            <Ionicons name="qr-code" size={64} color={COLORS.primary} />
            <Text style={styles.qrPlaceholderText}>QR Code</Text>
          </View>
          <Text style={styles.qrHint}>
            Thông tin thanh toán (Demo)
          </Text>
        </View>
      )}

      {/* QR Content for copying */}
      {qrContent && (
        <View style={styles.qrContentContainer}>
          <Text style={styles.qrContentLabel}>Thông tin thanh toán:</Text>
          <View style={styles.paymentInfoCard}>
            <View style={styles.paymentInfoRow}>
              <Ionicons name="person" size={16} color={COLORS.primary} />
              <Text style={styles.paymentInfoLabel}>Người nhận:</Text>
              <Text style={styles.paymentInfoValue}>
                {qrContent.split('\n')[0] || 'N/A'}
              </Text>
            </View>
            
            <View style={styles.paymentInfoRow}>
              <Ionicons name="card" size={16} color={COLORS.primary} />
              <Text style={styles.paymentInfoLabel}>Số tài khoản:</Text>
              <Text style={styles.paymentInfoValue}>
                {qrContent.split('\n')[1]?.replace('Số tài khoản: ', '') || 'N/A'}
              </Text>
            </View>
            
            <View style={styles.paymentInfoRow}>
              <Ionicons name="cash" size={16} color={COLORS.primary} />
              <Text style={styles.paymentInfoLabel}>Số tiền:</Text>
              <Text style={[styles.paymentInfoValue, styles.amountValue]}>
                {formatVietnamCurrency(amount)}
              </Text>
            </View>
            
            <View style={styles.paymentInfoRow}>
              <Ionicons name="document-text" size={16} color={COLORS.primary} />
              <Text style={styles.paymentInfoLabel}>Nội dung:</Text>
              <Text style={styles.paymentInfoValue}>
                {qrContent.split('\n')[3]?.replace('Nội dung: ', '') || orderDescription}
              </Text>
            </View>
          </View>
          
          <View style={styles.qrContentWrapper}>
            <Text style={styles.qrContentLabel}>Nội dung QR Code (để sao chép):</Text>
            <View style={styles.qrContentBox}>
              <Text style={styles.qrContent} numberOfLines={3}>
                {qrContent}
              </Text>
              <TouchableOpacity
                onPress={handleCopyQRContent}
                style={styles.copyButton}
              >
                <Ionicons 
                  name={copied ? "checkmark" : "copy"} 
                  size={20} 
                  color={copied ? COLORS.success : COLORS.primary} 
                />
              </TouchableOpacity>
            </View>
          </View>
        </View>
      )}

      {/* Instructions */}
      {paymentInfo.instructions.length > 0 && (
        <View style={styles.instructionsContainer}>
          <Text style={styles.instructionsTitle}>Hướng dẫn thanh toán:</Text>
          {paymentInfo.instructions.map((instruction, index) => (
            <Text key={index} style={styles.instruction}>
              {instruction}
            </Text>
          ))}
        </View>
      )}

      {/* Action Buttons */}
      <View style={styles.actionButtons}>
        {paymentMethod === 'QR' && qrContent && onConfirmPayment && (
          <TouchableOpacity
            onPress={handleConfirmPayment}
            style={[styles.actionButton, styles.primaryButton, isConfirming && styles.disabledButton]}
            disabled={isConfirming}
          >
            {isConfirming ? (
              <ActivityIndicator size="small" color="white" />
            ) : (
              <Ionicons name="checkmark-circle" size={20} color="white" />
            )}
            <Text style={styles.primaryButtonText}>
              {isConfirming ? 'Đang xác nhận...' : 'Xác nhận thanh toán'}
            </Text>
          </TouchableOpacity>
        )}
        
        {onRefresh && (
          <TouchableOpacity
            onPress={onRefresh}
            style={[styles.actionButton, styles.secondaryButton]}
          >
            <Ionicons name="refresh" size={20} color={COLORS.primary} />
            <Text style={styles.secondaryButtonText}>Làm mới</Text>
          </TouchableOpacity>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: COLORS.surface,
    borderRadius: 16,
    padding: 20,
    margin: 16,
    elevation: 4,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
  },
  loadingContainer: {
    alignItems: 'center',
    paddingVertical: 40,
  },
  loadingText: {
    marginTop: 16,
    fontSize: 16,
    color: COLORS.textSecondary,
    fontWeight: '500',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 20,
  },
  headerText: {
    flex: 1,
    marginLeft: 12,
  },
  title: {
    fontSize: 20,
    fontWeight: '700',
    color: COLORS.text,
  },
  subtitle: {
    fontSize: 14,
    color: COLORS.textSecondary,
    marginTop: 4,
  },
  refreshButton: {
    padding: 8,
    borderRadius: 8,
    backgroundColor: `${COLORS.primary}10`,
  },
  amountContainer: {
    backgroundColor: COLORS.background,
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
    alignItems: 'center',
  },
  amountLabel: {
    fontSize: 14,
    color: COLORS.textSecondary,
    marginBottom: 8,
  },
  amount: {
    fontSize: 24,
    fontWeight: '800',
    color: COLORS.primary,
  },
  amountSubtext: {
    fontSize: 12,
    color: COLORS.textSecondary,
    marginTop: 4,
    fontWeight: '500',
  },
  descriptionContainer: {
    marginBottom: 20,
  },
  descriptionLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: COLORS.text,
    marginBottom: 8,
  },
  description: {
    fontSize: 16,
    color: COLORS.textSecondary,
    lineHeight: 22,
  },
  qrContainer: {
    alignItems: 'center',
    marginBottom: 20,
  },
  qrImageContainer: {
    position: 'relative',
    width: 280,
    height: 280,
    borderRadius: 16,
    backgroundColor: '#FFFFFF',
    marginBottom: 16,
    borderWidth: 2,
    borderColor: '#E0E0E0',
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  qrCode: {
    width: 280,
    height: 280,
    borderRadius: 16,
  },
  qrLoadingContainer: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: COLORS.background,
  },
  qrLoadingText: {
    marginTop: 10,
    fontSize: 14,
    color: COLORS.textSecondary,
  },
  errorContainer: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: COLORS.background,
  },
  errorText: {
    marginTop: 10,
    fontSize: 14,
    color: COLORS.accent,
    textAlign: 'center',
  },
  qrHint: {
    fontSize: 14,
    color: COLORS.textSecondary,
    textAlign: 'center',
  },
  qrContentDisplay: {
    alignItems: 'center',
    marginBottom: 20,
  },
  qrPlaceholder: {
    width: 200,
    height: 200,
    borderRadius: 12,
    backgroundColor: COLORS.background,
    borderWidth: 2,
    borderColor: COLORS.border,
    borderStyle: 'dashed',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },
  qrPlaceholderText: {
    fontSize: 16,
    color: COLORS.textSecondary,
    fontWeight: '600',
    marginTop: 8,
  },
  qrContentContainer: {
    marginBottom: 20,
  },
  qrContentLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: COLORS.text,
    marginBottom: 8,
  },
  paymentInfoCard: {
    backgroundColor: COLORS.background,
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  paymentInfoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  paymentInfoLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: COLORS.text,
    marginLeft: 8,
    marginRight: 8,
    minWidth: 80,
  },
  paymentInfoValue: {
    fontSize: 14,
    color: COLORS.textSecondary,
    flex: 1,
    fontWeight: '500',
  },
  amountValue: {
    fontSize: 16,
    fontWeight: '700',
    color: COLORS.primary,
  },
  qrContentWrapper: {
    marginTop: 8,
  },
  qrContentBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.background,
    borderRadius: 8,
    padding: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginTop: 8,
  },
  qrContent: {
    flex: 1,
    fontSize: 12,
    color: COLORS.textSecondary,
    fontFamily: 'monospace',
  },
  copyButton: {
    padding: 8,
    marginLeft: 8,
  },
  instructionsContainer: {
    marginBottom: 20,
  },
  instructionsTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: COLORS.text,
    marginBottom: 12,
  },
  instruction: {
    fontSize: 14,
    color: COLORS.textSecondary,
    lineHeight: 20,
    marginBottom: 8,
  },
  actionButtons: {
    gap: 12,
  },
  actionButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 16,
    paddingHorizontal: 20,
    borderRadius: 12,
    gap: 8,
  },
  primaryButton: {
    backgroundColor: COLORS.primary,
    elevation: 2,
    shadowColor: COLORS.primary,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 4,
  },
  primaryButtonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: '600',
  },
  secondaryButton: {
    backgroundColor: COLORS.surface,
    borderWidth: 2,
    borderColor: COLORS.primary,
  },
  secondaryButtonText: {
    color: COLORS.primary,
    fontSize: 16,
    fontWeight: '600',
  },
  disabledButton: {
    opacity: 0.6,
  },
  fallbackContainer: {
    marginTop: 16,
    padding: 16,
    backgroundColor: '#FFF3CD',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#FFEAA7',
  },
  fallbackTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: '#856404',
    marginBottom: 8,
  },
  fallbackContent: {
    backgroundColor: '#FFFFFF',
    padding: 12,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: '#E0E0E0',
  },
  fallbackText: {
    fontSize: 12,
    color: '#333333',
    fontFamily: 'monospace',
    lineHeight: 16,
  },
});
