import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ScrollView,
  Image,
  Alert,
  ActivityIndicator,
  StyleSheet,
  RefreshControl,
  Modal,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import {
  lookupWarrantiesByCustomer,
  getWarrantyStatus,
  updateWarranty, // Import updateWarranty
  WarrantyInfo,
  DetailedWarrantyInfo,
  CustomerLookupParams,
  formatWarrantyStatus,
  getWarrantyStatusColor,
  formatRemainingDays,
} from '@/core/api/warrantyService';
import { getFirstImageUrl } from '@/shared/utils/imageUtils';
import { useAuth } from '@/shared/context/AuthContext';

const PRIMARY_COLOR = '#004d99';
const LIGHT_GRAY_COLOR = '#f0f2f5';
const TEXT_COLOR = '#333';
const TEXT_SECONDARY_COLOR = '#666';

// Remove 'order' from SearchType
export default function WarrantyLookupScreen() {
  const { user } = useAuth();
  const [loading, setLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  
  // Customer search fields - auto-fill for logged in users
  const [customerPhone, setCustomerPhone] = useState(user?.SoDienThoai || '');
  const [customerEmail, setCustomerEmail] = useState(user?.Email || '');
  
  // Results
  const [warranties, setWarranties] = useState<WarrantyInfo[]>([]);
  const [selectedWarranty, setSelectedWarranty] = useState<DetailedWarrantyInfo | null>(null);
  const [showDetails, setShowDetails] = useState(false);

  // State for warranty request modal
  const [isRequestModalVisible, setRequestModalVisible] = useState(false);
  const [errorDescription, setErrorDescription] = useState('');
  const [submitting, setSubmitting] = useState(false);


  const handleCustomerSearch = async () => {
    if (!customerPhone.trim() && !customerEmail.trim()) {
      Alert.alert('Lỗi', 'Vui lòng nhập số điện thoại hoặc email để tra cứu');
      return;
    }

    // Kiểm tra nếu user đang đăng nhập và nhập thông tin khác với thông tin của họ
    if (user) {
      const isOwnPhone = customerPhone.trim() === user.SoDienThoai;
      const isOwnEmail = customerEmail.trim() === user.Email;
      
      if (!isOwnPhone && !isOwnEmail) {
        Alert.alert(
          'Thông báo', 
          'Chỉ được tra cứu bằng thông tin của bạn.',
          [
            {
              text: 'Dùng thông tin của tôi',
              onPress: () => {
                setCustomerPhone(user.SoDienThoai || '');
                setCustomerEmail(user.Email || '');
              }
            },
            { text: 'Hủy', style: 'cancel' }
          ]
        );
        return;
      }
    }

    setLoading(true);
    try {
      const params: CustomerLookupParams = {};
      if (customerPhone.trim()) params.soDienThoai = customerPhone.trim();
      if (customerEmail.trim()) params.email = customerEmail.trim();

      const results = await lookupWarrantiesByCustomer(params);
      setWarranties(results);
      
      if (results.length === 0) {
        Alert.alert('Thông báo', 'Không tìm thấy sản phẩm bảo hành nào với thông tin đã nhập');
      }
    } catch (error: any) {
      Alert.alert('Lỗi', error.message || 'Có lỗi xảy ra khi tra cứu bảo hành');
    } finally {
      setLoading(false);
    }
  };


  const handleWarrantyDetails = async (warrantyId: string) => {
    setLoading(true);
    try {
      const details = await getWarrantyStatus(warrantyId);
      setSelectedWarranty(details);
      setShowDetails(true);
    } catch (error: any) {
      Alert.alert('Lỗi', error.message || 'Không thể lấy thông tin chi tiết bảo hành');
    } finally {
      setLoading(false);
    }
  };

  const onRefresh = async () => {
    setRefreshing(true);
    if (customerPhone.trim() || customerEmail.trim()) {
      await handleCustomerSearch();
    }
    setRefreshing(false);
  };

  const handleRequestWarranty = () => {
    setErrorDescription(''); // Clear previous description
    setRequestModalVisible(true);
  };

  const submitWarrantyRequest = async () => {
    if (!selectedWarranty) return;
    if (!errorDescription.trim()) {
        Alert.alert('Lỗi', 'Vui lòng nhập mô tả tình trạng lỗi của sản phẩm.');
        return;
    }

    setSubmitting(true);
    try {
        // Truyền thông tin khách hàng để xác thực quyền sở hữu
        const customerInfo = {
            soDienThoai: selectedWarranty.SoDienThoai,
            email: selectedWarranty.Email
        };

        const updatedWarranty = await updateWarranty(selectedWarranty.BaoHanhID, {
            TrangThai: 'YeuCau',
            GhiChu: errorDescription,
        }, customerInfo);

        // Update local state with the response from the server
        setSelectedWarranty(updatedWarranty as DetailedWarrantyInfo);

        setRequestModalVisible(false);
        Alert.alert('Thành công', 'Yêu cầu bảo hành của bạn đã được gửi đi. Chúng tôi sẽ liên hệ với bạn sớm nhất.');

    } catch (error: any) {
        console.error('Error submitting warranty request:', error);
        Alert.alert('Lỗi', error.message || 'Không thể gửi yêu cầu bảo hành. Vui lòng thử lại.');
    } finally {
        setSubmitting(false);
    }
  };

  const formatDate = (dateString: string) => {
    try {
      const date = new Date(dateString);
      return date.toLocaleDateString('vi-VN');
    } catch {
      return dateString;
    }
  };

  const formatPrice = (price?: number) => {
    if (!price) return 'N/A';
    return new Intl.NumberFormat('vi-VN', {
      style: 'currency',
      currency: 'VND'
    }).format(price);
  };

  // Redesigned detail view
  if (showDetails && selectedWarranty) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.header}>
          <TouchableOpacity 
            style={styles.backButton} 
            onPress={() => setShowDetails(false)}
          >
            <Ionicons name="arrow-back" size={24} color={PRIMARY_COLOR} />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Chi Tiết Bảo Hành</Text>
        </View>
                 {/* Warranty Details */}
          <View style={styles.detailCard}>
            <Text style={styles.cardTitle}>Thông Tin Bảo Hành</Text>
            <View style={styles.detailRow}>
              <Text style={styles.detailLabel}>Mã bảo hành:</Text>
              <Text style={styles.detailValue}>{selectedWarranty.BaoHanhID}</Text>
            </View>
            <View style={styles.detailRow}>
              <Text style={styles.detailLabel}>Ngày mua:</Text>
              <Text style={styles.detailValue}>{formatDate(selectedWarranty.NgayMua)}</Text>
            </View>
            <View style={styles.detailRow}>
              <Text style={styles.detailLabel}>Hạn bảo hành:</Text>
              <Text style={styles.detailValue}>{formatDate(selectedWarranty.HanBaoHanh)}</Text>
            </View>
          </View>

        <ScrollView style={styles.content} contentContainerStyle={styles.scrollContent}>
          {/* Product Information */}
          <View style={styles.detailCard}>
            <View style={styles.productHeader}>
              {selectedWarranty.HinhAnh && (
                <Image 
                  source={{ uri: getFirstImageUrl(selectedWarranty.HinhAnh) }} 
                  style={styles.productImage}
                  resizeMode="contain"
                />
              )}
              <View style={styles.productInfo}>
                <Text style={styles.productName}>{selectedWarranty.TenSanPham}</Text>
                <Text style={styles.productDetail}>Model: {selectedWarranty.Model || 'N/A'}</Text>
                <Text style={styles.productDetail}>Thương hiệu: {selectedWarranty.ThuongHieu || 'N/A'}</Text>
                <Text style={styles.productDetail}>Giá: {selectedWarranty.Gia && formatPrice(selectedWarranty.Gia) || selectedWarranty.Gia || 'N/A'}</Text>
              </View>
            </View>
          </View>

          {/* Warranty Status */}
          <View style={styles.detailCard}>
            <Text style={styles.cardTitle}>Trạng Thái Bảo Hành</Text>
            <View style={[
              styles.statusBadge, 
              { backgroundColor: getWarrantyStatusColor(selectedWarranty.TrangThai) }
            ]}>
              <Text style={styles.statusText}>
                {formatWarrantyStatus(selectedWarranty.TrangThai)}
              </Text>
            </View>
            
            {selectedWarranty.SoNgayConLai !== undefined && selectedWarranty.TrangThai === 'ConHan' && (
              <Text style={styles.remainingText}>
                {formatRemainingDays(selectedWarranty.SoNgayConLai)}
              </Text>
            )}

            {selectedWarranty.GhiChu && (selectedWarranty.TrangThai === 'YeuCau' || selectedWarranty.TrangThai === 'DangSua') && (
                <View style={styles.noteContainer}>
                    <Text style={styles.noteLabel}>Mô tả lỗi:</Text>
                    <Text style={styles.noteText}>{selectedWarranty.GhiChu}</Text>
                </View>
            )}
          </View>

          {/* Action Button */}
          {selectedWarranty.TrangThai === 'ConHan' && (
            <TouchableOpacity style={styles.requestButton} onPress={handleRequestWarranty}>
                <Ionicons name="construct-outline" size={22} color="white" />
                <Text style={styles.requestButtonText}>Yêu Cầu Bảo Hành</Text>
            </TouchableOpacity>
          )}

 

          {/* Customer Information */}
          {/* <View style={styles.detailCard}>
            <Text style={styles.cardTitle}>Thông Tin Khách Hàng</Text>
            <View style={styles.detailRow}>
              <Text style={styles.detailLabel}>Họ tên:</Text>
              <Text style={styles.detailValue}>{selectedWarranty.HoTen}</Text>
            </View>
            {selectedWarranty.SoDienThoai && (
              <View style={styles.detailRow}>
                <Text style={styles.detailLabel}>Số điện thoại:</Text>
                <Text style={styles.detailValue}>{selectedWarranty.SoDienThoai}</Text>
              </View>
            )}
          </View> */}
        </ScrollView>

        <Modal
            animationType="slide"
            transparent={true}
            visible={isRequestModalVisible}
            onRequestClose={() => setRequestModalVisible(false)}
        >
            <View style={styles.modalContainer}>
                <View style={styles.modalContent}>
                    <Text style={styles.modalTitle}>Yêu cầu Bảo hành</Text>
                    <Text style={styles.modalDescription}>Vui lòng mô tả ngắn gọn tình trạng lỗi của sản phẩm để chúng tôi có thể hỗ trợ bạn tốt nhất.</Text>
                    <TextInput
                        style={styles.modalTextInput}
                        placeholder="Ví dụ: Sản phẩm không lên nguồn, màn hình bị sọc..."
                        multiline
                        numberOfLines={4}
                        value={errorDescription}
                        onChangeText={setErrorDescription}
                    />
                    <View style={styles.modalButtonContainer}>
                        <TouchableOpacity style={[styles.modalButton, styles.cancelButton]} onPress={() => setRequestModalVisible(false)}>
                            <Text style={[styles.modalButtonText, styles.cancelButtonText]}>Hủy</Text>
                        </TouchableOpacity>
                        <TouchableOpacity style={[styles.modalButton, styles.submitButton]} onPress={submitWarrantyRequest} disabled={submitting}>
                            {submitting ? <ActivityIndicator color="white" /> : <Text style={styles.modalButtonText}>Gửi Yêu Cầu</Text>}
                        </TouchableOpacity>
                    </View>
                </View>
            </View>
        </Modal>

      </SafeAreaView>
    );
  }

  // Main screen
  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <Ionicons name="shield-checkmark-outline" size={28} color={PRIMARY_COLOR} />
        <Text style={styles.headerTitle}>Tra Cứu Bảo Hành</Text>
      </View>


      <ScrollView 
        style={styles.content}
        contentContainerStyle={styles.scrollContent}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={[PRIMARY_COLOR]} />
        }
      >
        {/* Security Notice - Only show for non-logged in users */}
        {!user && (
          <View style={styles.securityNotice}>
            <Ionicons name="information-circle" size={20} color="#2196F3" />
            <Text style={styles.securityText}>
              Nhập thông tin khách hàng để tra cứu bảo hành
            </Text>
          </View>
        )}

        {/* Contact Info - Beautiful design */}
        <View style={styles.contactCard}>
          <View style={styles.contactHeader}>
            <View style={styles.contactIconContainer}>
              <Ionicons name="headset" size={18} color="white" />
            </View>
            <Text style={styles.contactTitle}>Liên hệ hỗ trợ</Text>
          </View>
          
          <View style={styles.contactList}>
            <View style={styles.contactRow}>
              <Ionicons name="call" size={18} color={PRIMARY_COLOR} />
              <Text style={styles.contactText}>1800 1000</Text>
            </View>
            
            <View style={styles.contactRow}>
              <Ionicons name="mail" size={18} color={PRIMARY_COLOR} />
              <Text style={styles.contactText}>dienmaybaohanh@gmail.com</Text>
            </View>
          </View>
        </View>

        {/* Search Form */}
        <View style={styles.searchCard}>
          <View style={styles.searchHeader}>
            <View style={styles.searchIconContainer}>
              <Ionicons name="search" size={20} color="white" />
            </View>
            <Text style={styles.searchTitle}>Tra cứu bảo hành</Text>
          </View>
          
          <View style={styles.inputGroup}>
            <Text style={styles.inputLabel}>Số điện thoại</Text>
            <View style={styles.inputWrapper}>
              <Ionicons name="call" size={18} color={TEXT_SECONDARY_COLOR} style={styles.inputIcon} />
              <TextInput 
                style={styles.textInput} 
                value={customerPhone} 
                onChangeText={setCustomerPhone} 
                placeholder="Nhập số điện thoại..." 
                keyboardType="phone-pad" 
              />
            </View>
          </View>
          
          <View style={styles.inputGroup}>
            <Text style={styles.inputLabel}>Email (tùy chọn)</Text>
            <View style={styles.inputWrapper}>
              <Ionicons name="mail" size={18} color={TEXT_SECONDARY_COLOR} style={styles.inputIcon} />
              <TextInput 
                style={styles.textInput} 
                value={customerEmail} 
                onChangeText={setCustomerEmail} 
                placeholder="Nhập email..." 
                keyboardType="email-address" 
                autoCapitalize="none" 
              />
            </View>
          </View>
          
          <TouchableOpacity 
            style={[styles.searchButton, loading && styles.searchButtonDisabled]} 
            onPress={handleCustomerSearch} 
            disabled={loading}
          >
            {loading ? (
              <ActivityIndicator color="white" />
            ) : (
              <Ionicons name="search" size={20} color="white" />
            )}
            <Text style={styles.searchButtonText}>
              {loading ? 'Đang tìm...' : 'Tìm kiếm bảo hành'}
            </Text>
          </TouchableOpacity>
        </View>

        {/* Search Results */}
        {warranties.length > 0 && (
          <View style={styles.resultsContainer}>
            <Text style={styles.resultsTitle}>Kết quả tìm kiếm ({warranties.length})</Text>
            {warranties.map((warranty) => (
              <TouchableOpacity key={warranty.BaoHanhID} style={styles.warrantyCard} onPress={() => handleWarrantyDetails(warranty.BaoHanhID)}>
                <View style={styles.warrantyCardContent}>
                  {warranty.HinhAnh && (
                    <Image 
                      source={{ uri: getFirstImageUrl(warranty.HinhAnh) }} 
                      style={styles.warrantyImage}
                      resizeMode="contain"
                    />
                  )}
                  
                  <View style={styles.warrantyInfo}>
                    <Text style={styles.warrantyProductName} numberOfLines={2}>
                      {warranty.TenSanPham}
                    </Text>
                    
                    <Text style={styles.warrantyDetail}>
                      Khách hàng: {warranty.HoTen}
                    </Text>
                    
                    <View style={styles.warrantyStatusRow}>
                      <View style={[
                        styles.warrantyStatusBadge,
                        { backgroundColor: getWarrantyStatusColor(warranty.TrangThai) }
                      ]}>
                        <Text style={styles.warrantyStatusText}>
                          {formatWarrantyStatus(warranty.TrangThai)}
                        </Text>
                      </View>
                      
                      {warranty.SoNgayConLai !== undefined && warranty.TrangThai === 'ConHan' && (
                        <Text style={styles.remainingDays}>
                          {formatRemainingDays(warranty.SoNgayConLai)}
                        </Text>
                      )}
                    </View>
                  </View>
                  
                  <Ionicons name="chevron-forward" size={20} color="#ccc" />
                </View>
              </TouchableOpacity>
            ))}
          </View>
        )}


      </ScrollView>
    </SafeAreaView>
  );
}

// New Styles
const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: LIGHT_GRAY_COLOR },
  header: {
    backgroundColor: 'white',
    paddingHorizontal: 20,
    paddingTop: 15,
    paddingBottom: 15,
    flexDirection: 'row',
    alignItems: 'center',
    borderBottomWidth: 1,
    borderBottomColor: '#e0e0e0',
  },
  headerTitle: {
    color: TEXT_COLOR,
    fontSize: 22,
    fontWeight: '700',
    marginLeft: 16,
  },
  backButton: {
    padding: 5,
  },
  content: { flex: 1 },
  scrollContent: { 
    paddingTop: 20,
    paddingBottom: 40,
  },
  pageDescription: {
    fontSize: 15,
    color: TEXT_SECONDARY_COLOR,
    textAlign: 'center',
    marginBottom: 20,
    lineHeight: 22,
  },
  searchCard: {
    backgroundColor: 'white',
    margin: 12,
    borderRadius: 12,
    padding: 16,
    marginTop: 0,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  searchHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  searchIconContainer: {
    backgroundColor: PRIMARY_COLOR,
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 8,
  },
  searchTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: TEXT_COLOR,
  },
  inputWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#f8f9fa',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#e9ecef',
    paddingHorizontal: 12,
    paddingVertical: 2,
  },
  inputIcon: {
    marginRight: 8,
  },
  formTitle: {
    fontSize: 17,
    fontWeight: '600',
    color: TEXT_COLOR,
    marginBottom: 20,
    textAlign: 'center',
  },
  inputGroup: { marginBottom: 12 },
  textInput: {
    flex: 1,
    fontSize: 14,
    color: TEXT_COLOR,
    paddingVertical: 8,
  },
  searchButton: {
    backgroundColor: PRIMARY_COLOR,
    borderRadius: 8,
    paddingVertical: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 12,
    shadowColor: PRIMARY_COLOR,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
    elevation: 3,
  },
  searchButtonDisabled: { backgroundColor: '#a9a9a9' },
  searchButtonText: {
    color: 'white',
    fontSize: 17,
    fontWeight: '600',
    marginLeft: 10,
  },
  resultsContainer: {
    margin: 16,
    marginTop: 0,
  },
  resultsTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: TEXT_COLOR,
    marginBottom: 16,
  },
  warrantyCard: {
    backgroundColor: 'white',
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    flexDirection: 'row',
    alignItems: 'center',
    elevation: 1,
    shadowColor: '#000',
    shadowOpacity: 0.08,
    shadowRadius: 5,
  },
  warrantyCardContent: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  warrantyImage: {
    width: 60,
    height: 60,
    borderRadius: 8,
    backgroundColor: LIGHT_GRAY_COLOR,
    marginRight: 16,
  },
  warrantyInfo: {
    flex: 1,
  },
  warrantyProductName: {
    fontSize: 16,
    fontWeight: '600',
    color: TEXT_COLOR,
    marginBottom: 4,
  },
  warrantyDetail: {
    fontSize: 14,
    color: TEXT_SECONDARY_COLOR,
    marginBottom: 2,
  },
  warrantyStatusRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 8,
  },
  warrantyStatusBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
    marginRight: 8,
  },
  warrantyStatusText: {
    color: 'white',
    fontSize: 11,
    fontWeight: 'bold',
    textTransform: 'uppercase',
  },
  remainingDays: {
    fontSize: 13,
    color: TEXT_SECONDARY_COLOR,
  },
  contactCard: {
    backgroundColor: 'white',
    borderRadius: 12,
    padding: 24,
    margin: 16,
    marginTop: 20,
    alignItems: 'center',
  },
  contactInfoLine: {
    flexDirection: 'row',
    alignItems: 'center',
    width: '100%',
    justifyContent: 'center',
    paddingVertical: 10,
  },
  contactInfoText: {
    fontSize: 16,
    color: TEXT_COLOR,
    marginLeft: 10,
  },
  // Detail screen styles
  detailCard: { backgroundColor: 'white', borderRadius: 12, padding: 20, marginBottom: 16 },
  cardTitle: { fontSize: 18, fontWeight: 'bold', color: TEXT_COLOR, marginBottom: 16 },
  productHeader: { flexDirection: 'row', alignItems: 'center' },
  productImage: { width: 100, height: 100, borderRadius: 8, marginRight: 16 },
  productInfo: { flex: 1 },
  productName: { fontSize: 20, fontWeight: 'bold', color: TEXT_COLOR, marginBottom: 8 },
  productDetail: { fontSize: 15, color: TEXT_SECONDARY_COLOR, marginBottom: 4 },
  statusBadge: { alignSelf: 'flex-start', paddingHorizontal: 16, paddingVertical: 8, borderRadius: 20, marginBottom: 12 },
  statusText: { color: 'white', fontSize: 16, fontWeight: 'bold' },
  remainingText: { fontSize: 16, color: TEXT_COLOR, fontWeight: '600' },
  detailRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12, flexWrap: 'wrap' },
  detailLabel: { fontSize: 15, color: TEXT_SECONDARY_COLOR, flex: 1, minWidth: 120 },
  detailValue: { fontSize: 15, color: TEXT_COLOR, fontWeight: '600', flex: 1, textAlign: 'right' },
  requestButton: {
    backgroundColor: '#FF9800',
    borderRadius: 10,
    paddingVertical: 15,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginHorizontal: 16,
    marginBottom: 16,
  },
  requestButtonText: {
    color: 'white',
    fontSize: 17,
    fontWeight: 'bold',
    marginLeft: 10,
  },
  noteContainer: {
    marginTop: 16,
    padding: 12,
    backgroundColor: LIGHT_GRAY_COLOR,
    borderRadius: 8,
  },
  noteLabel: {
    fontWeight: 'bold',
    color: TEXT_SECONDARY_COLOR,
    marginBottom: 4,
  },
  noteText: {
    fontSize: 15,
    color: TEXT_COLOR,
    lineHeight: 22,
  },
  // Modal Styles
  modalContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
  },
  modalContent: {
    width: '90%',
    backgroundColor: 'white',
    borderRadius: 12,
    padding: 24,
    elevation: 5,
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: TEXT_COLOR,
    marginBottom: 12,
  },
  modalDescription: {
    fontSize: 15,
    color: TEXT_SECONDARY_COLOR,
    marginBottom: 20,
    lineHeight: 22,
  },
  modalTextInput: {
    borderWidth: 1,
    borderColor: '#e0e0e0',
    borderRadius: 10,
    padding: 12,
    height: 100,
    textAlignVertical: 'top',
    marginBottom: 24,
    fontSize: 16,
  },
  modalButtonContainer: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
  },
  modalButton: {
    paddingVertical: 12,
    paddingHorizontal: 24,
    borderRadius: 8,
    marginLeft: 12,
  },
  cancelButton: {
    backgroundColor: '#e0e0e0',
  },
  submitButton: {
    backgroundColor: PRIMARY_COLOR,
  },
  modalButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: 'white',
  },
  cancelButtonText: {
    color: TEXT_SECONDARY_COLOR,
  },
  securityNotice: {
    backgroundColor: '#E8F5E8',
    borderRadius: 8,
    padding: 12,
    marginHorizontal: 16,
    marginBottom: 16,
    flexDirection: 'row',
    alignItems: 'center',
    borderLeftWidth: 4,
    borderLeftColor: '#4CAF50',
  },
  securityText: {
    fontSize: 14,
    color: '#2E7D32',
    marginLeft: 8,
    flex: 1,
    lineHeight: 20,
  },
  autoFillButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#f0f8ff',
    padding: 12,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: PRIMARY_COLOR,
    marginBottom: 16,
  },
  autoFillButtonText: {
    fontSize: 14,
    color: PRIMARY_COLOR,
    fontWeight: '600',
    marginLeft: 8,
  },
  loadingContainer: {
    alignItems: 'center',
    padding: 20,
  },
  loadingText: {
    marginTop: 8,
    fontSize: 14,
    color: TEXT_SECONDARY_COLOR,
  },
  inputLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: TEXT_COLOR,
    marginBottom: 6,
  },
  // Contact section styles - Beautiful design
  contactHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  contactIconContainer: {
    backgroundColor: PRIMARY_COLOR,
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  contactTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: TEXT_COLOR,
  },
  contactList: {
    gap: 8,
  },
  contactRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 6,
  },
  contactText: {
    fontSize: 16,
    color: TEXT_COLOR,
    marginLeft: 12,
    fontWeight: '500',
  },
  helpButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#f8f9fa',
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 8,
    marginTop: 16,
    borderWidth: 1,
    borderColor: '#e9ecef',
  },
  helpButtonText: {
    marginLeft: 8,
    color: PRIMARY_COLOR,
    fontSize: 14,
    fontWeight: '500',
  },
});
