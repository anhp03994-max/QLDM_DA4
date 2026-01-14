import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Alert,
  Platform,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { KhuyenMai } from '@/core/api/promotionService';
import * as Clipboard from 'expo-clipboard';
import { formatVietnamCurrency, toNumber } from '@/shared/utils/currency';
const PRIMARY_COLOR = '#004d99';
const ACCENT_COLOR = '#dc3545';
const SUCCESS_COLOR = '#28a745';

interface PromotionCardProps {
  promotion: KhuyenMai;
  onApply?: (code: string) => void;
  showApplyButton?: boolean;
}

export default function PromotionCard({ 
  promotion, 
  onApply, 
  showApplyButton = false 
}: PromotionCardProps) {
  const [copied, setCopied] = useState(false);

  // Format percentage to remove unnecessary decimal places
  const formatPercentage = (value: number | string): string => {
    const numValue = toNumber(value);
    // Remove .00 by using parseInt, but keep decimal if needed
    return numValue % 1 === 0 ? numValue.toString() : numValue.toFixed(1);
  };

  // Sao chép mã khuyến mãi
  const copyToClipboard = async () => {
    try {
      await Clipboard.setStringAsync(promotion.MaKhuyenMai);
      setCopied(true);
      
      // Reset trạng thái sau 2 giây
      setTimeout(() => setCopied(false), 2000);
      
      // Hiển thị thông báo
      if (Platform.OS === 'ios' || Platform.OS === 'android') {
        Alert.alert('Thành công', `Đã sao chép mã: ${promotion.MaKhuyenMai}`);
      }
    } catch (error) {
      Alert.alert('Lỗi', 'Không thể sao chép mã khuyến mãi');
    }
  };

  // Format ngày tháng
  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('vi-VN');
  };

  // Kiểm tra mã còn hiệu lực không
  const isExpired = () => {
    const now = new Date();
    const endDate = new Date(promotion.NgayKetThuc);
    return now > endDate;
  };

  // Tính số ngày còn lại
  const getDaysLeft = () => {
    const now = new Date();
    const endDate = new Date(promotion.NgayKetThuc);
    const diffTime = endDate.getTime() - now.getTime();
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    return Math.max(0, diffDays);
  };

  const daysLeft = getDaysLeft();
  const expired = isExpired();

  return (
    <View style={[styles.card, expired && styles.expiredCard]}>
      {/* Header với mã khuyến mãi */}
      <View style={styles.header}>
        <View style={styles.codeContainer}>
          <Text style={styles.codeText}>{promotion.MaKhuyenMai}</Text>
        </View>
        
        <TouchableOpacity
          style={[styles.copyButton, copied && styles.copiedButton]}
          onPress={copyToClipboard}
          disabled={expired}
        >
          <Ionicons 
            name={copied ? "checkmark" : "copy"} 
            size={16} 
            color="#fff" 
          />
          <Text style={styles.copyButtonText}>
            {copied ? 'Đã sao chép' : 'Sao chép'}
          </Text>
        </TouchableOpacity>
      </View>

      {/* Thông tin khuyến mãi */}
      <View style={styles.content}>
        <Text style={styles.description} numberOfLines={2}>
          {promotion.MoTa}
        </Text>

        <View style={styles.discountInfo}>
          <Text style={styles.discountText}>
            Giảm {formatPercentage(promotion.PhanTramGiam)}%
            {toNumber(promotion.GiamToiDa) > 0 && (
              <Text style={styles.maxDiscountText}>
                {' '}(tối đa {formatVietnamCurrency(toNumber(promotion.GiamToiDa))})
              </Text>
            )}
          </Text>
        </View>

        {/* Thời hạn */}
        <View style={styles.timeInfo}>
          <Ionicons name="time-outline" size={14} color="#666" />
          <Text style={styles.timeText}>
            {expired ? (
              <Text style={styles.expiredText}>Đã hết hạn</Text>
            ) : (
              <>
                Còn {daysLeft} ngày • Đến {formatDate(promotion.NgayKetThuc)}
              </>
            )}
          </Text>
        </View>

        {/* Giới hạn sử dụng */}
        {toNumber(promotion.GioiHanSuDung) > 0 && (
          <View style={styles.limitInfo}>
            <Ionicons name="people-outline" size={14} color="#666" />
            <Text style={styles.limitText}>
              Giới hạn: {toNumber(promotion.GioiHanSuDung)} lượt sử dụng
            </Text>
          </View>
        )}
      </View>

      {/* Nút áp dụng */}
      {showApplyButton && onApply && (
        <TouchableOpacity
          style={[styles.applyButton, expired && styles.disabledButton]}
          onPress={() => onApply(promotion.MaKhuyenMai)}
          disabled={expired}
        >
          <Text style={[styles.applyButtonText, expired && styles.disabledText]}>
            {expired ? 'Đã hết hạn' : 'Áp dụng ngay'}
          </Text>
        </TouchableOpacity>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    borderLeftWidth: 4,
    borderLeftColor: PRIMARY_COLOR,
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
  },
  expiredCard: {
    opacity: 0.6,
    borderLeftColor: '#ccc',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  codeContainer: {
    backgroundColor: '#f8f9fa',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#e9ecef',
    borderStyle: 'dashed',
  },
  codeText: {
    fontSize: 16,
    fontWeight: '700',
    color: PRIMARY_COLOR,
    letterSpacing: 1,
  },
  copyButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: PRIMARY_COLOR,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 6,
  },
  copiedButton: {
    backgroundColor: SUCCESS_COLOR,
  },
  copyButtonText: {
    color: '#fff',
    fontSize: 12,
    fontWeight: '600',
    marginLeft: 4,
  },
  content: {
    marginBottom: 12,
  },
  description: {
    fontSize: 14,
    color: '#333',
    marginBottom: 8,
    lineHeight: 20,
  },
  discountInfo: {
    marginBottom: 8,
  },
  discountText: {
    fontSize: 16,
    fontWeight: '700',
    color: ACCENT_COLOR,
  },
  maxDiscountText: {
    fontSize: 12,
    fontWeight: '400',
    color: '#666',
  },
  timeInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 4,
  },
  timeText: {
    fontSize: 12,
    color: '#666',
    marginLeft: 4,
  },
  expiredText: {
    color: ACCENT_COLOR,
    fontWeight: '600',
  },
  limitInfo: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  limitText: {
    fontSize: 12,
    color: '#666',
    marginLeft: 4,
  },
  applyButton: {
    backgroundColor: PRIMARY_COLOR,
    paddingVertical: 10,
    borderRadius: 8,
    alignItems: 'center',
  },
  applyButtonText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '600',
  },
  disabledButton: {
    backgroundColor: '#ccc',
  },
  disabledText: {
    color: '#999',
  },
});