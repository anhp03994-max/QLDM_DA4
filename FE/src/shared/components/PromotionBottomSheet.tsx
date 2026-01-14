import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Modal,
  ScrollView,
  ActivityIndicator,
  Dimensions,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { promotionService } from '@/core/api/promotionService';
import type { KhuyenMai } from '@/core/api/promotionService';
import { formatVietnamCurrency } from '@/shared/utils/currency';
import dayjs from 'dayjs';
import { router } from 'expo-router';

const { height: SCREEN_HEIGHT } = Dimensions.get('window');
const COLORS = {
  primary: '#004d99',
  success: '#10b981',
  warning: '#f59e0b',
  error: '#ef4444',
  background: '#f0f2f5',
  border: '#e5e7eb',
  textPrimary: '#111827',
  textSecondary: '#6b7280',
};

interface PromotionBottomSheetProps {
  visible: boolean;
  onClose: () => void;
  onSelectPromotion: (code: string) => void;
  currentTotal: number;
}

const PromotionBottomSheet: React.FC<PromotionBottomSheetProps> = ({
  visible,
  onClose,
  onSelectPromotion,
  currentTotal,
}) => {
  const [promotions, setPromotions] = useState<KhuyenMai[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (visible) {
      loadPromotions();
    }
  }, [visible]);

  const loadPromotions = async () => {
    setLoading(true);
    try {
      console.log('Loading promotions...');
      const data = await promotionService.getActivePromotions();
      console.log('Promotions loaded:', data);
      setPromotions(data || []);
    } catch (error) {
      console.error('Error loading promotions:', error);
      setPromotions([]); // Ensure empty array on error
    } finally {
      setLoading(false);
    }
  };

  const handleSelectPromotion = (code: string) => {
    onSelectPromotion(code);
    onClose();
  };

  const calculateDiscount = (promotion: KhuyenMai) => {
    const discount = Math.min(
      (currentTotal * Number(promotion.PhanTramGiam)) / 100,
      Number(promotion.GiamToiDa)
    );
    return discount;
  };

  const renderPromotionCard = (promotion: KhuyenMai) => {
    const discount = calculateDiscount(promotion);
    const isExpiringSoon = dayjs(promotion.NgayKetThuc).diff(dayjs(), 'day') <= 3;

    return (
      <TouchableOpacity
        key={promotion.KhuyenMaiID}
        style={styles.promotionCard}
        onPress={() => handleSelectPromotion(promotion.MaKhuyenMai)}
        activeOpacity={0.7}
      >
        <View style={styles.promotionHeader}>
          <View style={styles.promotionTag}>
            <Ionicons name="pricetag" size={16} color="#fff" />
            <Text style={styles.promotionCode}>{promotion.MaKhuyenMai}</Text>
          </View>
          {isExpiringSoon && (
            <View style={styles.expiringSoonBadge}>
              <Ionicons name="time-outline" size={12} color={COLORS.warning} />
              <Text style={styles.expiringSoonText}>Sắp hết hạn</Text>
            </View>
          )}
        </View>

        <Text style={styles.promotionDescription}>{promotion.MoTa}</Text>

        <View style={styles.promotionDetails}>
          <View style={styles.detailRow}>
            <Ionicons name="gift-outline" size={14} color={COLORS.primary} />
            <Text style={styles.detailText}>
              Giảm {promotion.PhanTramGiam}% tối đa {formatVietnamCurrency(Number(promotion.GiamToiDa))}
            </Text>
          </View>
          <View style={styles.detailRow}>
            <Ionicons name="calendar-outline" size={14} color={COLORS.textSecondary} />
            <Text style={styles.detailText}>
              HSD: {dayjs(promotion.NgayKetThuc).format('DD/MM/YYYY')}
            </Text>
          </View>
        </View>

        <View style={styles.promotionFooter}>
          <View style={styles.savingInfo}>
            <Text style={styles.savingLabel}>Bạn tiết kiệm:</Text>
            <Text style={styles.savingValue}>
              {formatVietnamCurrency(discount)}
            </Text>
          </View>
          <View style={styles.applyButton}>
            <Text style={styles.applyButtonText}>Áp dụng</Text>
            <Ionicons name="arrow-forward" size={16} color={COLORS.primary} />
          </View>
        </View>
      </TouchableOpacity>
    );
  };

  return (
    <Modal
      visible={visible}
      animationType="slide"
      transparent
      onRequestClose={onClose}
      presentationStyle="overFullScreen"
    >
      <View style={styles.overlay}>
        <TouchableOpacity
          style={styles.overlayTouch}
          activeOpacity={1}
          onPress={onClose}
        />
        <View style={styles.bottomSheet}>
          <TouchableOpacity 
            style={styles.header}
            activeOpacity={0.9}
            onPress={() => {}} // Prevent close when touching header
          >
            <TouchableOpacity 
              style={styles.dragHandle} 
              onPress={onClose}
              activeOpacity={0.7}
            />
            <View style={styles.headerContent}>
              <View style={styles.headerLeft}>
                <Ionicons name="pricetag" size={24} color={COLORS.primary} />
                <Text style={styles.headerTitle}>Chọn mã khuyến mãi</Text>
              </View>
              <TouchableOpacity onPress={onClose} style={styles.closeButton}>
                <Ionicons name="close" size={24} color={COLORS.textSecondary} />
              </TouchableOpacity>
            </View>
          </TouchableOpacity>

          {loading ? (
            <View style={styles.loadingContainer}>
              <ActivityIndicator size="large" color={COLORS.primary} />
              <Text style={styles.loadingText}>Đang tải mã khuyến mãi...</Text>
            </View>
          ) : promotions.length === 0 ? (
            <View style={styles.emptyContainer}>
              <Ionicons name="gift-outline" size={64} color={COLORS.textSecondary} />
              <Text style={styles.emptyTitle}>Chưa có mã khuyến mãi</Text>
              <Text style={styles.emptySubtitle}>
                Các mã khuyến mãi sẽ xuất hiện tại đây
              </Text>
            </View>
          ) : (
            <ScrollView
              style={styles.content}
              showsVerticalScrollIndicator={false}
              contentContainerStyle={styles.contentContainer}
            >
              <View style={styles.promotionCount}>
                <Ionicons name="ticket-outline" size={18} color={COLORS.primary} />
                <Text style={styles.promotionCountText}>
                  {promotions.length} mã khuyến mãi có sẵn
                </Text>
              </View>

              {promotions.map(renderPromotionCard)}

              {/* Explore more promotions button */}
              <TouchableOpacity
                style={styles.exploreMoreButton}
                onPress={() => {
                  onClose();
                  router.push('/(tabs)/promotions');
                }}
                activeOpacity={0.7}
              >
                <View style={styles.exploreMoreContent}>
                  <Ionicons name="gift-outline" size={24} color={COLORS.primary} />
                  <View style={styles.exploreMoreText}>
                    <Text style={styles.exploreMoreTitle}>Khám phá thêm ưu đãi</Text>
                    <Text style={styles.exploreMoreSubtitle}>Xem tất cả chương trình khuyến mãi</Text>
                  </View>
                  <Ionicons name="chevron-forward" size={20} color={COLORS.primary} />
                </View>
              </TouchableOpacity>

              <View style={styles.bottomPadding} />
            </ScrollView>
          )}
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'flex-end',
  },
  overlayTouch: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
  },
  bottomSheet: {
    backgroundColor: '#fff',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    maxHeight: SCREEN_HEIGHT * 0.85,
    minHeight: SCREEN_HEIGHT * 0.6,
    flex: 1,
  },
  header: {
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  dragHandle: {
    width: 50,
    height: 5,
    backgroundColor: COLORS.textSecondary,
    borderRadius: 3,
    alignSelf: 'center',
    marginBottom: 12,
    opacity: 0.6,
  },
  headerContent: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: COLORS.textPrimary,
  },
  closeButton: {
    padding: 4,
  },
  content: {
    flex: 1,
  },
  contentContainer: {
    padding: 16,
  },
  promotionCount: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 16,
    paddingHorizontal: 4,
  },
  promotionCountText: {
    fontSize: 14,
    color: COLORS.textSecondary,
  },
  promotionCard: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  promotionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  promotionTag: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.primary,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
    gap: 6,
  },
  promotionCode: {
    color: '#fff',
    fontSize: 14,
    fontWeight: 'bold',
  },
  expiringSoonBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#fef3c7',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
    gap: 4,
  },
  expiringSoonText: {
    fontSize: 11,
    color: COLORS.warning,
    fontWeight: '600',
  },
  promotionDescription: {
    fontSize: 15,
    color: COLORS.textPrimary,
    marginBottom: 12,
    lineHeight: 20,
  },
  promotionDetails: {
    gap: 8,
    marginBottom: 12,
  },
  detailRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  detailText: {
    fontSize: 13,
    color: COLORS.textSecondary,
  },
  promotionFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
  },
  savingInfo: {
    flex: 1,
  },
  savingLabel: {
    fontSize: 12,
    color: COLORS.textSecondary,
  },
  savingValue: {
    fontSize: 18,
    fontWeight: 'bold',
    color: COLORS.success,
  },
  applyButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 16,
    paddingVertical: 8,
    backgroundColor: `${COLORS.primary}10`,
    borderRadius: 8,
  },
  applyButtonText: {
    fontSize: 14,
    fontWeight: '600',
    color: COLORS.primary,
  },
  loadingContainer: {
    padding: 40,
    alignItems: 'center',
    gap: 12,
  },
  loadingText: {
    fontSize: 14,
    color: COLORS.textSecondary,
  },
  emptyContainer: {
    padding: 40,
    alignItems: 'center',
    gap: 12,
  },
  emptyTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: COLORS.textPrimary,
  },
  emptySubtitle: {
    fontSize: 14,
    color: COLORS.textSecondary,
    textAlign: 'center',
  },
  bottomPadding: {
    height: 20,
  },
  exploreMoreButton: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 16,
    marginTop: 8,
    marginBottom: 12,
    borderWidth: 2,
    borderColor: COLORS.primary,
    borderStyle: 'dashed',
  },
  exploreMoreContent: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  exploreMoreText: {
    flex: 1,
    marginLeft: 12,
  },
  exploreMoreTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: COLORS.primary,
    marginBottom: 2,
  },
  exploreMoreSubtitle: {
    fontSize: 13,
    color: COLORS.textSecondary,
  },
});

export default PromotionBottomSheet;

