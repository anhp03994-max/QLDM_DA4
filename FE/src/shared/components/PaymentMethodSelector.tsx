import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { PaymentMethod } from '@/core/api/paymentService';

interface PaymentMethodSelectorProps {
  paymentMethods: PaymentMethod[];
  selectedMethod: string;
  onSelectMethod: (methodId: string) => void;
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

export default function PaymentMethodSelector({
  paymentMethods,
  selectedMethod,
  onSelectMethod,
}: PaymentMethodSelectorProps) {
  const getMethodIcon = (methodId: string): keyof typeof Ionicons.glyphMap => {
    switch (methodId) {
      case 'COD':
        return 'cash-outline';
      case 'CARD':
        return 'card';
      case 'QR':
        return 'qr-code';
      case 'MOMO':
        return 'wallet';
      default:
        return 'card-outline';
    }
  };

  const getMethodColor = (methodId: string): string => {
    switch (methodId) {
      case 'COD':
        return '#00C853';
      case 'CARD':
        return '#004d99';
      case 'QR':
        return '#1E88E5';
      case 'MOMO':
        return '#A50064'; // MoMo brand color
      default:
        return COLORS.primary;
    }
  };

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Phương thức thanh toán</Text>
      <View style={styles.methodsList}>
        {paymentMethods.map((method) => {
          const isSelected = selectedMethod === method.id;
          const icon = getMethodIcon(method.id);
          const color = getMethodColor(method.id);

          return (
            <TouchableOpacity
              key={method.id}
              style={[
                styles.methodItem,
                isSelected && styles.methodItemSelected,
                isSelected && { borderColor: color }
              ]}
              onPress={() => onSelectMethod(method.id)}
              disabled={!method.enabled}
            >
              <View style={styles.methodContent}>
                <View style={[styles.iconContainer, { backgroundColor: `${color}15` }]}>
                  <Ionicons
                    name={icon}
                    size={24}
                    color={method.enabled ? color : COLORS.textSecondary}
                  />
                </View>

                <View style={styles.methodInfo}>
                  <View style={styles.methodHeader}>
                    <Text style={[
                      styles.methodName,
                      !method.enabled && styles.methodNameDisabled
                    ]}>
                      {method.name}
                    </Text>
                    {!method.enabled && (
                      <View style={styles.disabledBadge}>
                        <Text style={styles.disabledText}>Tạm dừng</Text>
                      </View>
                    )}
                  </View>

                  <Text style={[
                    styles.methodDescription,
                    !method.enabled && styles.methodDescriptionDisabled
                  ]}>
                    {method.description}
                  </Text>

                  <View style={styles.methodFeatures}>
                    {method.supportsQR && (
                      <View style={styles.featureTag}>
                        <Ionicons name="qr-code" size={12} color={COLORS.primary} />
                        <Text style={styles.featureText}>QR Code</Text>
                      </View>
                    )}
                    {method.supportsWallet && (
                      <View style={styles.featureTag}>
                        <Ionicons name="wallet" size={12} color={COLORS.primary} />
                        <Text style={styles.featureText}>Ví điện tử</Text>
                      </View>
                    )}
                    {method.requiresCardDetails && (
                      <View style={styles.featureTag}>
                        <Ionicons name="card" size={12} color={COLORS.primary} />
                        <Text style={styles.featureText}>Thẻ</Text>
                      </View>
                    )}
                    {method.requiresBankDetails && (
                      <View style={styles.featureTag}>
                        <Ionicons name="business" size={12} color={COLORS.primary} />
                        <Text style={styles.featureText}>Ngân hàng</Text>
                      </View>
                    )}
                  </View>
                </View>

                <View style={styles.radioContainer}>
                  <Ionicons
                    name={isSelected ? 'radio-button-on' : 'radio-button-off'}
                    size={24}
                    color={isSelected ? color : COLORS.textSecondary}
                  />
                </View>
              </View>
            </TouchableOpacity>
          );
        })}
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
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
  },
  title: {
    fontSize: 18,
    fontWeight: '700',
    color: COLORS.text,
    marginBottom: 16,
  },
  methodsList: {
    gap: 12,
  },
  methodItem: {
    borderWidth: 2,
    borderColor: COLORS.border,
    borderRadius: 12,
    backgroundColor: COLORS.surface,
    overflow: 'hidden',
  },
  methodItemSelected: {
    borderWidth: 2,
    backgroundColor: `${COLORS.primary}05`,
  },
  methodContent: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
  },
  iconContainer: {
    width: 48,
    height: 48,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 16,
  },
  methodInfo: {
    flex: 1,
  },
  methodHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 4,
  },
  methodName: {
    fontSize: 16,
    fontWeight: '600',
    color: COLORS.text,
    flex: 1,
  },
  methodNameDisabled: {
    color: COLORS.textSecondary,
  },
  disabledBadge: {
    backgroundColor: COLORS.textSecondary,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 4,
    marginLeft: 8,
  },
  disabledText: {
    color: 'white',
    fontSize: 10,
    fontWeight: '600',
  },
  methodDescription: {
    fontSize: 14,
    color: COLORS.textSecondary,
    marginBottom: 8,
    lineHeight: 18,
  },
  methodDescriptionDisabled: {
    color: COLORS.textSecondary,
    opacity: 0.6,
  },
  methodFeatures: {
    flexDirection: 'row',
    gap: 8,
  },
  featureTag: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: `${COLORS.primary}10`,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
    gap: 4,
  },
  featureText: {
    fontSize: 10,
    color: COLORS.primary,
    fontWeight: '600',
  },
  radioContainer: {
    marginLeft: 12,
  },
});
