import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  Alert,
  ScrollView,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { paymentService } from '@/core/api/paymentService';

interface CardPaymentFormProps {
  orderId: string;
  amount: number;
  orderDescription: string;
  onPaymentSuccess: (paymentData: any) => void;
  onCancel: () => void;
  customerEmail?: string;
  customerPhone?: string;
  customerName?: string;
}

interface CardDetails {
  cardNumber: string;
  expiryDate: string;
  cvv: string;
  cardholderName: string;
  email: string;
  phone: string;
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
  cardGradient: ['#667eea', '#764ba2'],
};

export default function CardPaymentForm({
  orderId,
  amount,
  orderDescription,
  onPaymentSuccess,
  onCancel,
  customerEmail = '',
  customerPhone = '',
  customerName = '',
}: CardPaymentFormProps) {
  const [cardDetails, setCardDetails] = useState<CardDetails>({
    cardNumber: '',
    expiryDate: '',
    cvv: '',
    cardholderName: '',
    email: '',
    phone: '',
  });

  const [loading, setLoading] = useState(false);
  const [focusedField, setFocusedField] = useState<string | null>(null);
  const [cardType, setCardType] = useState<string>('unknown');
  const [expiryError, setExpiryError] = useState<string | null>(null);

  // Hàm test tự động điền thông tin
  const fillTestData = () => {
    const testData: CardDetails = {
      cardNumber: '4242 4242 4242 4242', // Test Visa card
      expiryDate: '12/25', // Future expiry date
      cvv: '123',
      cardholderName: 'NGUYEN VAN A',
      email: 'test@example.com',
      phone: '0123456789',
    };
    
    setCardDetails(testData);
    setCardType('visa');
    setExpiryError(null);
  };

  const handleInputChange = (field: keyof CardDetails, value: string) => {
    let formattedValue = value;

    // Format card number
    if (field === 'cardNumber') {
      formattedValue = formatCardNumber(value);
      setCardType(detectCardType(value));
    }
    // Format expiry date
    else if (field === 'expiryDate') {
      formattedValue = formatExpiryDate(value);
      // Real-time validation for expiry date
      if (formattedValue.length === 5) {
        const isValid = validateExpiryDate(formattedValue);
        if (!isValid) {
          setExpiryError('Ngày hết hạn không hợp lệ hoặc đã hết hạn');
        } else {
          setExpiryError(null);
        }
      } else {
        setExpiryError(null);
      }
    }
    // Limit CVV to 3-4 digits
    else if (field === 'cvv') {
      formattedValue = value.replace(/\D/g, '').slice(0, 4);
    }
    // Limit phone to 10-11 digits
    else if (field === 'phone') {
      formattedValue = value.replace(/\D/g, '').slice(0, 11);
    }

    setCardDetails(prev => ({
      ...prev,
      [field]: formattedValue,
    }));
  };

  const formatCardNumber = (value: string) => {
    const v = value.replace(/\s+/g, '').replace(/[^0-9]/gi, '');
    const matches = v.match(/\d{4,16}/g);
    const match = matches && matches[0] || '';
    const parts = [];
    for (let i = 0, len = match.length; i < len; i += 4) {
      parts.push(match.substring(i, i + 4));
    }
    return parts.join(' ');
  };

  const formatExpiryDate = (value: string) => {
    const v = value.replace(/\D/g, '');
    if (v.length >= 2) {
      return v.substring(0, 2) + '/' + v.substring(2, 4);
    }
    return v;
  };

  const detectCardType = (cardNumber: string) => {
    const num = cardNumber.replace(/\s/g, '');
    
    if (/^4/.test(num)) return 'visa';
    if (/^5[1-5]/.test(num)) return 'mastercard';
    if (/^3[47]/.test(num)) return 'amex';
    if (/^35/.test(num)) return 'jcb';
    if (/^6/.test(num)) return 'discover';
    
    return 'unknown';
  };

  const getCardIcon = () => {
    switch (cardType) {
      case 'visa':
        return '💳';
      case 'mastercard':
        return '💳';
      case 'amex':
        return '💳';
      case 'jcb':
        return '💳';
      default:
        return '💳';
    }
  };

  const getCardTypeColor = () => {
    switch (cardType) {
      case 'visa':
        return '#1A1F71';
      case 'mastercard':
        return '#EB001B';
      case 'amex':
        return '#006FCF';
      case 'jcb':
        return '#007B49';
      default:
        return COLORS.primary;
    }
  };

  const validateForm = (): boolean => {
    if (!cardDetails.email.trim() || !cardDetails.email.includes('@')) {
      Alert.alert('Lỗi', 'Vui lòng nhập email hợp lệ');
      return false;
    }
    if (!cardDetails.cardNumber.trim() || cardDetails.cardNumber.replace(/\s/g, '').length < 13) {
      Alert.alert('Lỗi', 'Vui lòng nhập số thẻ hợp lệ');
      return false;
    }
    if (!cardDetails.expiryDate.trim() || cardDetails.expiryDate.length < 5) {
      Alert.alert('Lỗi', 'Vui lòng nhập ngày hết hạn thẻ');
      return false;
    }
    
    // Validate expiry date
    if (!validateExpiryDate(cardDetails.expiryDate)) {
      Alert.alert('Lỗi', 'Ngày hết hạn thẻ không hợp lệ hoặc đã hết hạn');
      return false;
    }
    
    if (!cardDetails.cvv.trim() || cardDetails.cvv.length < 3) {
      Alert.alert('Lỗi', 'Vui lòng nhập mã CVV');
      return false;
    }
    if (!cardDetails.cardholderName.trim()) {
      Alert.alert('Lỗi', 'Vui lòng nhập tên chủ thẻ');
      return false;
    }
    if (!cardDetails.phone.trim() || cardDetails.phone.length < 10) {
      Alert.alert('Lỗi', 'Vui lòng nhập số điện thoại hợp lệ');
      return false;
    }
    return true;
  };

  const validateExpiryDate = (expiryDate: string): boolean => {
    if (!expiryDate || expiryDate.length !== 5) {
      return false;
    }

    const [monthStr, yearStr] = expiryDate.split('/');
    const month = parseInt(monthStr, 10);
    const year = parseInt('20' + yearStr, 10); // Convert 2-digit year to 4-digit

    // Check if month is valid (1-12)
    if (month < 1 || month > 12) {
      return false;
    }

    // Check if year is valid (current year onwards)
    const currentDate = new Date();
    const currentYear = currentDate.getFullYear();
    const currentMonth = currentDate.getMonth() + 1; // getMonth() returns 0-11

    // If year is less than current year, it's expired
    if (year < currentYear) {
      return false;
    }

    // If year is current year, check if month has passed
    if (year === currentYear && month < currentMonth) {
      return false;
    }

    // If year is too far in the future (more than 10 years), consider invalid
    if (year > currentYear + 10) {
      return false;
    }

    return true;
  };

  const handleSubmit = async () => {
    if (!validateForm()) return;

    setLoading(true);
    try {
      const cardPaymentRequest = {
        orderId,
        amount,
        orderDescription,
        cardDetails: {
          cardNumber: cardDetails.cardNumber.replace(/\s/g, ''),
          expiryDate: cardDetails.expiryDate,
          cvv: cardDetails.cvv,
          cardholderName: cardDetails.cardholderName,
        },
        customerInfo: {
          name: cardDetails.cardholderName,
          email: cardDetails.email,
          phone: cardDetails.phone,
        }
      };

      console.log('Sending card payment request:', {
        orderId,
        amount,
        orderDescription,
        cardDetails: {
          cardNumber: cardDetails.cardNumber.replace(/\s/g, '').slice(-4) + '****',
          expiryDate: cardDetails.expiryDate,
          cvv: '***',
          cardholderName: cardDetails.cardholderName,
        },
        customerInfo: {
          name: cardDetails.cardholderName,
          email: cardDetails.email,
          phone: cardDetails.phone,
        }
      });

      const response = await paymentService.createCardPayment(cardPaymentRequest);
      
      console.log('Card payment response:', response);

      if (response.success) {
        // Thêm thông tin phương thức thanh toán vào response
        const paymentData = {
          ...response,
          paymentMethod: response.paymentMethod || 'CARD',
          paymentMethodName: response.paymentMethodName || 'Thanh toán bằng thẻ',
          cardInfo: response.cardInfo || {
            last4: cardDetails.cardNumber.slice(-4),
            type: detectCardType(cardDetails.cardNumber)
          }
        };
        
        console.log('Card payment success:', paymentData);
        onPaymentSuccess(paymentData);
      } else {
        Alert.alert('Lỗi', response.message || 'Không thể xử lý thanh toán');
      }
    } catch (error: any) {
      console.error('Card payment error:', error);
      Alert.alert('Lỗi', error.message || 'Có lỗi xảy ra khi thanh toán');
    } finally {
      setLoading(false);
    }
  };

  return (
    <ScrollView style={styles.container} showsVerticalScrollIndicator={false}>
      {/* Header */}
      <View style={styles.header}>
        <View style={styles.headerContent}>
          <View style={[styles.cardIcon, { backgroundColor: getCardTypeColor() }]}>
            <Text style={styles.cardEmoji}>{getCardIcon()}</Text>
          </View>
          <View style={styles.headerText}>
            <Text style={styles.title}>Thanh toán bằng thẻ</Text>
            <Text style={styles.subtitle}>Nhập thông tin thẻ để thanh toán</Text>
          </View>
        </View>
      </View>

      {/* Test Button */}
      <View style={styles.testSection}>
        <TouchableOpacity style={styles.testButton} onPress={fillTestData}>
          <Text style={styles.testButtonText}>🧪 Test - Tự điền thông tin</Text>
        </TouchableOpacity>
      </View>

      {/* Card Preview */}
      <View style={[styles.cardPreview, { borderColor: getCardTypeColor() }]}>
        <View style={styles.cardContent}>
          <View style={styles.cardTop}>
            <Text style={styles.cardType}>{cardType.toUpperCase()}</Text>
            <Text style={styles.chip}>💳</Text>
          </View>
          <View style={styles.cardMiddle}>
            <Text style={styles.cardNumber}>
              {cardDetails.cardNumber || '•••• •••• •••• ••••'}
            </Text>
          </View>
          <View style={styles.cardBottom}>
            <View>
              <Text style={styles.cardLabel}>TÊN CHỦ THẺ</Text>
              <Text style={styles.cardValue}>
                {cardDetails.cardholderName || 'NGUYỄN VĂN A'}
              </Text>
            </View>
            <View>
              <Text style={styles.cardLabel}>HẾT HẠN</Text>
              <Text style={styles.cardValue}>
                {cardDetails.expiryDate || '••/••'}
              </Text>
            </View>
          </View>
        </View>
      </View>

      {/* Form Fields */}
      <View style={styles.formContainer}>
        {/* Email */}
        <View style={styles.inputGroup}>
          <Text style={styles.label}>Email *</Text>
          <TextInput
            style={[
              styles.input,
              focusedField === 'email' && styles.inputFocused
            ]}
            value={cardDetails.email}
            onChangeText={(value) => handleInputChange('email', value)}
            placeholder="nguyenvan@gmail.com"
            keyboardType="email-address"
            autoCapitalize="none"
            onFocus={() => setFocusedField('email')}
            onBlur={() => setFocusedField(null)}
          />
        </View>

        {/* Phone */}
        <View style={styles.inputGroup}>
          <Text style={styles.label}>Số điện thoại *</Text>
          <TextInput
            style={[
              styles.input,
              focusedField === 'phone' && styles.inputFocused
            ]}
            value={cardDetails.phone}
            onChangeText={(value) => handleInputChange('phone', value)}
            placeholder="0123456789"
            keyboardType="phone-pad"
            onFocus={() => setFocusedField('phone')}
            onBlur={() => setFocusedField(null)}
          />
        </View>

        {/* Card Number */}
        <View style={styles.inputGroup}>
          <Text style={styles.label}>Số thẻ *</Text>
          <TextInput
            style={[
              styles.input,
              focusedField === 'cardNumber' && styles.inputFocused
            ]}
            value={cardDetails.cardNumber}
            onChangeText={(value) => handleInputChange('cardNumber', value)}
            placeholder="1234 5678 9012 3456"
            keyboardType="numeric"
            maxLength={19}
            onFocus={() => setFocusedField('cardNumber')}
            onBlur={() => setFocusedField(null)}
          />
        </View>

        {/* Cardholder Name */}
        <View style={styles.inputGroup}>
          <Text style={styles.label}>Tên chủ thẻ *</Text>
          <TextInput
            style={[
              styles.input,
              focusedField === 'cardholderName' && styles.inputFocused
            ]}
            value={cardDetails.cardholderName}
            onChangeText={(value) => handleInputChange('cardholderName', value)}
            placeholder="NGUYỄN VĂN A"
            autoCapitalize="characters"
            onFocus={() => setFocusedField('cardholderName')}
            onBlur={() => setFocusedField(null)}
          />
        </View>

        {/* Expiry Date and CVV */}
        <View style={styles.row}>
          <View style={[styles.inputGroup, { flex: 1, marginRight: 8 }]}>
            <Text style={styles.label}>Ngày hết hạn *</Text>
            <TextInput
              style={[
                styles.input,
                focusedField === 'expiryDate' && styles.inputFocused,
                expiryError && styles.inputError
              ]}
              value={cardDetails.expiryDate}
              onChangeText={(value) => handleInputChange('expiryDate', value)}
              placeholder="MM/YY"
              keyboardType="numeric"
              maxLength={5}
              onFocus={() => setFocusedField('expiryDate')}
              onBlur={() => setFocusedField(null)}
            />
            {expiryError && (
              <Text style={styles.errorText}>{expiryError}</Text>
            )}
          </View>
          <View style={[styles.inputGroup, { flex: 1, marginLeft: 8 }]}>
            <Text style={styles.label}>CVV *</Text>
            <TextInput
              style={[
                styles.input,
                focusedField === 'cvv' && styles.inputFocused
              ]}
              value={cardDetails.cvv}
              onChangeText={(value) => handleInputChange('cvv', value)}
              placeholder="123"
              keyboardType="numeric"
              maxLength={4}
              secureTextEntry
              onFocus={() => setFocusedField('cvv')}
              onBlur={() => setFocusedField(null)}
            />
          </View>
        </View>

        {/* Security Info */}
        <View style={styles.securityInfo}>
          <Ionicons name="shield-checkmark" size={20} color={COLORS.success} />
          <Text style={styles.securityText}>
            Thông tin thẻ được mã hóa và bảo mật
          </Text>
        </View>
      </View>

      {/* Action Buttons */}
      <View style={styles.buttonContainer}>
        <TouchableOpacity
          style={styles.cancelButton}
          onPress={onCancel}
          disabled={loading}
        >
          <Text style={styles.cancelButtonText}>Hủy</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.submitButton, loading && styles.disabledButton]}
          onPress={handleSubmit}
          disabled={loading}
        >
          <Ionicons name="card" size={20} color="white" />
          <Text style={styles.submitButtonText}>
            {loading ? 'Đang xử lý...' : 'Thanh toán'}
          </Text>
        </TouchableOpacity>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  header: {
    backgroundColor: COLORS.surface,
    padding: 20,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  headerContent: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  cardIcon: {
    width: 50,
    height: 50,
    borderRadius: 25,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 15,
  },
  cardEmoji: {
    fontSize: 24,
  },
  headerText: {
    flex: 1,
  },
  title: {
    fontSize: 20,
    fontWeight: '700',
    color: COLORS.text,
    marginBottom: 4,
  },
  subtitle: {
    fontSize: 14,
    color: COLORS.textSecondary,
  },
  cardPreview: {
    margin: 20,
    borderRadius: 16,
    borderWidth: 2,
    backgroundColor: COLORS.surface,
    elevation: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
  },
  cardContent: {
    padding: 20,
    minHeight: 180,
    justifyContent: 'space-between',
  },
  cardTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  cardType: {
    fontSize: 16,
    fontWeight: '700',
    color: COLORS.text,
  },
  chip: {
    fontSize: 24,
  },
  cardMiddle: {
    alignItems: 'center',
    marginVertical: 20,
  },
  cardNumber: {
    fontSize: 20,
    fontWeight: '600',
    color: COLORS.text,
    letterSpacing: 2,
  },
  cardBottom: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  cardLabel: {
    fontSize: 10,
    color: COLORS.textSecondary,
    fontWeight: '600',
    marginBottom: 4,
  },
  cardValue: {
    fontSize: 14,
    fontWeight: '600',
    color: COLORS.text,
  },
  formContainer: {
    backgroundColor: COLORS.surface,
    margin: 20,
    padding: 20,
    borderRadius: 16,
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
  },
  inputGroup: {
    marginBottom: 20,
  },
  label: {
    fontSize: 14,
    fontWeight: '600',
    color: COLORS.text,
    marginBottom: 8,
  },
  input: {
    borderWidth: 2,
    borderColor: COLORS.border,
    borderRadius: 12,
    padding: 16,
    fontSize: 16,
    color: COLORS.text,
    backgroundColor: COLORS.surface,
  },
  inputFocused: {
    borderColor: COLORS.primary,
    backgroundColor: `${COLORS.primary}05`,
  },
  inputError: {
    borderColor: COLORS.error,
    backgroundColor: `${COLORS.error}05`,
  },
  errorText: {
    color: COLORS.error,
    fontSize: 12,
    marginTop: 4,
    fontWeight: '500',
  },
  row: {
    flexDirection: 'row',
  },
  securityInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: `${COLORS.success}10`,
    padding: 12,
    borderRadius: 8,
    marginTop: 10,
  },
  securityText: {
    marginLeft: 8,
    fontSize: 14,
    color: COLORS.success,
    fontWeight: '500',
  },
  buttonContainer: {
    flexDirection: 'row',
    padding: 20,
    gap: 12,
  },
  cancelButton: {
    flex: 1,
    padding: 16,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: COLORS.border,
    alignItems: 'center',
    backgroundColor: COLORS.surface,
  },
  cancelButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: COLORS.textSecondary,
  },
  submitButton: {
    flex: 2,
    padding: 16,
    borderRadius: 12,
    backgroundColor: COLORS.primary,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    elevation: 4,
    shadowColor: COLORS.primary,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 4,
  },
  submitButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: 'white',
  },
  disabledButton: {
    opacity: 0.6,
  },
  // Test button styles
  testSection: {
    marginVertical: 15,
    paddingHorizontal: 20,
  },
  testButton: {
    backgroundColor: '#FF9800',
    paddingVertical: 12,
    paddingHorizontal: 20,
    borderRadius: 8,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#F57C00',
  },
  testButtonText: {
    color: 'white',
    fontSize: 14,
    fontWeight: '600',
  },
});
