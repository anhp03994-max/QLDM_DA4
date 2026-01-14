import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  Image,
  ScrollView,
  TextInput,
  ActivityIndicator,
  Modal,
  StyleSheet,
  Platform
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import * as ImagePicker from 'expo-image-picker';
import { useAuth } from '@/shared/context/AuthContext';
import apiClient from '@/core/api/client';
import { getFirstImageUrl } from '@/shared/utils/imageUtils';
import { useConfirmation } from '@/shared/hooks';
import { ConfirmationDialog } from '@/shared/components/ConfirmationDialog';

const PRIMARY_COLOR = '#004d99';
const ACCENT_COLOR = '#dc3545';
const SUCCESS_COLOR = '#10b981';

interface UserForm {
  UserID?: string;
  HoTen?: string;
  TenDangNhap?: string;
  Email?: string;
  SoDienThoai?: string;
  DiaChi?: string;
  HinhAnh?: string;
  VaiTro?: string;
}

export default function AccountScreen() {
  const { user, logout, refreshUser, updateUser, token, isLoading } = useAuth();
  const { confirmation, showSuccessMessage, showErrorMessage, showLogoutConfirmation } = useConfirmation();
  const [editing, setEditing] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [showImagePicker, setShowImagePicker] = useState(false);
  const [refreshKey, setRefreshKey] = useState(0);
  const [form, setForm] = useState<UserForm>(user || {});

  // Sync user data to form state whenever user changes
  useEffect(() => {
    if (user) {
      const cleanUser = {
        UserID: user.UserID,
        HoTen: user.HoTen,
        TenDangNhap: user.TenDangNhap,
        Email: user.Email,
        SoDienThoai: user.SoDienThoai,
        DiaChi: user.DiaChi,
        HinhAnh: user.HinhAnh,
        VaiTro: user.VaiTro,
      };
      setForm(cleanUser);
    }
  }, [user, refreshKey]);

  if (isLoading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color={PRIMARY_COLOR} />
        <Text style={styles.loadingText}>Đang tải thông tin...</Text>
      </View>
    );
  }

  if (!user) {
    return (
      <View style={styles.loadingContainer}>
        <Ionicons name="person-outline" size={64} color="#ccc" />
        <Text style={styles.emptyText}>Bạn chưa đăng nhập</Text>
      </View>
    );
  }

  const handleChange = (field: string, value: string) => {
    setForm((prev: any) => ({ ...prev, [field]: value }));
  };

  const pickImageFromLibrary = async () => {
    try {
      const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (status !== 'granted') {
        showErrorMessage('Cần quyền truy cập thư viện ảnh để chọn ảnh đại diện');
        return;
      }

      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        allowsEditing: true,
        aspect: [1, 1],
        quality: 0.8,
      });

      if (!result.canceled) {
        const asset = result.assets[0];
        handleChange('HinhAnh', asset.uri);
        setShowImagePicker(false);
      }
    } catch (error: any) {
      showErrorMessage(error.message);
    }
  };

  const pickImageFromCamera = async () => {
    try {
      const { status } = await ImagePicker.requestCameraPermissionsAsync();
      if (status !== 'granted') {
        showErrorMessage('Cần quyền truy cập camera để chụp ảnh đại diện');
        return;
      }

      const result = await ImagePicker.launchCameraAsync({
        allowsEditing: true,
        aspect: [1, 1],
        quality: 0.8,
      });

      if (!result.canceled) {
        const asset = result.assets[0];
        handleChange('HinhAnh', asset.uri);
        setShowImagePicker(false);
      }
    } catch (error: any) {
      showErrorMessage(error.message);
    }
  };

  const handleUpdateInfo = async () => {
    // Validation
    if (!form.HoTen?.trim()) {
      showErrorMessage('Vui lòng nhập họ tên');
      return;
    }

    if (!form.Email?.trim()) {
      showErrorMessage('Vui lòng nhập email');
      return;
    }

    if (!form.SoDienThoai?.trim()) {
      showErrorMessage('Vui lòng nhập số điện thoại');
      return;
    }

    // Email validation
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(form.Email)) {
      showErrorMessage('Email không hợp lệ');
      return;
    }

    // Phone validation
    if (form.SoDienThoai.length < 10) {
      showErrorMessage('Số điện thoại phải có ít nhất 10 số');
      return;
    }

    try {
      setUploading(true);
      let imagePath = form.HinhAnh;

      // Upload image if it's a local file
      if (form.HinhAnh && (form.HinhAnh.startsWith('file://') || form.HinhAnh.startsWith('blob:'))) {
        console.log('Uploading image:', form.HinhAnh);
        const formData = new FormData();

        if (Platform.OS === 'web') {
          const response = await fetch(form.HinhAnh);
          const blob = await response.blob();
          const file = new File([blob], 'avatar.jpg', { type: 'image/jpeg' });
          formData.append('image', file);
        } else {
          formData.append('image', {
            uri: form.HinhAnh,
            type: 'image/jpeg',
            name: 'avatar.jpg',
          } as any);
        }

        console.log('Uploading to:', `${apiClient.defaults.baseURL}/upload`);
        const uploadResponse = await fetch(`${apiClient.defaults.baseURL}/upload`, {
          method: 'POST',
          body: formData,
          // Don't set Content-Type header, let browser set it with boundary
          headers: {
            ...(token ? { Authorization: `Bearer ${token}` } : {}),
          },
        });

        console.log('Upload response status:', uploadResponse.status);
        if (!uploadResponse.ok) {
          const errorText = await uploadResponse.text();
          console.error('Upload error:', errorText);
          throw new Error(`Upload ảnh thất bại: ${uploadResponse.status} - ${errorText}`);
        }

        const uploadData = await uploadResponse.json();
        console.log('Upload success:', uploadData);
        imagePath = uploadData.filePath;
      }

      // Create update payload
      const updatePayload = {
        HoTen: form.HoTen.trim(),
        Email: form.Email.trim(),
        SoDienThoai: form.SoDienThoai.trim(),
        DiaChi: (form.DiaChi || '').trim(),
        ...(imagePath && imagePath !== user?.HinhAnh ? { HinhAnh: imagePath } : {}),
      };

      console.log('Update payload:', updatePayload);
      console.log('Image path:', imagePath);
      console.log('Current user image:', user?.HinhAnh);

      // Send PUT request to update user
      const response = await apiClient.put(`/users/${user.UserID}`, updatePayload);
      console.log('Update response:', response.data);

      // Update user context immediately
      if (response.data) {
        const updatedUserData = {
          ...response.data,
          ...(imagePath ? { HinhAnh: imagePath } : {})
        };
        updateUser(updatedUserData);
        setRefreshKey(prev => prev + 1);
      }

      // Background refresh for consistency
      refreshUser().catch(() => {/* Background refresh failed */});
      
      showSuccessMessage('Thông tin đã được cập nhật');
      setEditing(false);
    } catch (error: any) {
      let errorMessage = 'Không thể cập nhật thông tin';

      if (error?.response?.data?.sqlMessage) {
        errorMessage = `Lỗi database: ${error.response.data.sqlMessage}`;
      } else if (error?.response?.data?.message) {
        errorMessage = error.response.data.message;
      } else if (error?.message) {
        errorMessage = error.message;
      }

      showErrorMessage(errorMessage);
    } finally {
      setUploading(false);
    }
  };

  const handleLogout = () => {
    showLogoutConfirmation(logout);
  };

  const menuItems = [
    {
      title: 'Lịch sử đơn hàng',
      icon: 'receipt-outline',
      onPress: () => router.push('/order-history')
    },
    {
      title: 'Sản phẩm yêu thích',
      icon: 'heart-outline',
      onPress: () => router.push('/(tabs)/wishlist')
    },
    {
      title: 'Khuyến mãi',
      icon: 'pricetag-outline',
      onPress: () => router.push('/(tabs)/promotions')
    },
    {
      title: 'Tra cứu bảo hành',
      icon: 'shield-checkmark-outline',
      onPress: () => router.push('/(tabs)/warranty-lookup')
    },
    {
      title: 'Hỗ trợ khách hàng',
      icon: 'help-circle-outline',
      onPress: () => showErrorMessage('Liên hệ: support@dienmay.com')
    },
    {
      title: 'Đăng xuất',
      icon: 'log-out-outline',
      onPress: handleLogout,
      color: ACCENT_COLOR
    },
  ];

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView showsVerticalScrollIndicator={false}>
        {/* Header */}
        <View style={styles.header}>
          <View style={styles.profileSection}>
            {/* Avatar */}
            <TouchableOpacity
              style={styles.avatarContainer}
              onPress={() => editing && setShowImagePicker(true)}
              activeOpacity={editing ? 0.7 : 1}
            >
              {form?.HinhAnh ? (
                <Image source={{ uri: getFirstImageUrl(form.HinhAnh) }} style={styles.avatar} />
              ) : (
                <View style={styles.avatarPlaceholder}>
                  <Ionicons name="person" size={40} color="#999" />
                </View>
              )}

              {editing && (
                <View style={styles.cameraIconContainer}>
                  <Ionicons name="camera" size={16} color="#fff" />
                </View>
              )}
            </TouchableOpacity>

            {/* User Info */}
            <View style={styles.userInfo}>
              <Text style={styles.userName}>{form.HoTen || form.TenDangNhap || 'Người dùng'}</Text>
              <Text style={styles.userEmail}>{form.Email || 'Chưa cập nhật email'}</Text>
              <View style={styles.userBadge}>
                <Ionicons name="shield-checkmark" size={14} color={SUCCESS_COLOR} />
                <Text style={styles.userBadgeText}>Thành viên chính thức</Text>
              </View>
            </View>

            {/* Edit Button */}
            <TouchableOpacity
              style={[styles.editButton, editing && styles.editButtonActive]}
              onPress={() => {
                if (editing && user) {
                  // Reset form to current user data
                  const cleanUser = {
                    UserID: user.UserID,
                    HoTen: user.HoTen,
                    TenDangNhap: user.TenDangNhap,
                    Email: user.Email,
                    SoDienThoai: user.SoDienThoai,
                    DiaChi: user.DiaChi,
                    HinhAnh: user.HinhAnh,
                    VaiTro: user.VaiTro,
                  };
                  setForm(cleanUser);
                }
                setEditing(!editing);
              }}
            >
              <Ionicons
                name={editing ? "close" : "create-outline"}
                size={20}
                color={editing ? ACCENT_COLOR : PRIMARY_COLOR}
              />
              <Text style={[styles.editButtonText, editing && styles.editButtonTextActive]}>
                {editing ? 'Hủy' : 'Sửa'}
              </Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* Edit Form */}
        {editing && (
          <View style={styles.editForm}>
            <Text style={styles.sectionTitle}>Thông tin cá nhân</Text>

            {/* Full Name */}
            <View style={styles.inputGroup}>
              <Text style={styles.inputLabel}>Họ và tên *</Text>
              <TextInput
                style={styles.input}
                value={form.HoTen || ''}
                onChangeText={text => handleChange('HoTen', text)}
                placeholder="Nhập họ và tên"
                placeholderTextColor="#999"
              />
            </View>

            {/* Email */}
            <View style={styles.inputGroup}>
              <Text style={styles.inputLabel}>Email *</Text>
              <TextInput
                style={styles.input}
                value={form.Email || ''}
                onChangeText={text => handleChange('Email', text)}
                placeholder="Nhập địa chỉ email"
                placeholderTextColor="#999"
                keyboardType="email-address"
                autoCapitalize="none"
              />
            </View>

            {/* Phone */}
            <View style={styles.inputGroup}>
              <Text style={styles.inputLabel}>Số điện thoại *</Text>
              <TextInput
                style={styles.input}
                value={form.SoDienThoai || ''}
                onChangeText={text => handleChange('SoDienThoai', text)}
                placeholder="Nhập số điện thoại"
                placeholderTextColor="#999"
                keyboardType="phone-pad"
              />
            </View>

            {/* Address */}
            <View style={styles.inputGroup}>
              <Text style={styles.inputLabel}>Địa chỉ</Text>
              <TextInput
                style={[styles.input, styles.textArea]}
                value={form.DiaChi || ''}
                onChangeText={text => handleChange('DiaChi', text)}
                placeholder="Nhập địa chỉ"
                placeholderTextColor="#999"
                multiline
                numberOfLines={3}
              />
            </View>

            {/* Save Button */}
            <TouchableOpacity
              style={[styles.saveButton, uploading && styles.saveButtonDisabled]}
              onPress={handleUpdateInfo}
              disabled={uploading}
            >
              {uploading ? (
                <ActivityIndicator color="#fff" size="small" />
              ) : (
                <>
                  <Ionicons name="save-outline" size={20} color="#fff" />
                  <Text style={styles.saveButtonText}>Lưu thông tin</Text>
                </>
              )}
            </TouchableOpacity>
          </View>
        )}

        {/* Menu Items */}
        <View style={styles.menuSection}>
          <Text style={styles.sectionTitle}>Tiện ích</Text>
          {menuItems.map((item, index) => (
            <TouchableOpacity
              key={index}
              style={[
                styles.menuItem,
                item.color && styles.menuItemDanger
              ]}
              onPress={item.onPress}
              activeOpacity={0.7}
            >
              <View style={styles.menuItemLeft}>
                <View style={[styles.menuIconContainer, item.color && styles.menuIconDanger]}>
                  <Ionicons
                    name={(item.icon as keyof typeof Ionicons.glyphMap) || "alert-circle"}
                    size={20}
                    color={item.color || PRIMARY_COLOR}
                  />
                </View>
                <Text style={[styles.menuText, item.color && { color: item.color }]}>
                  {item.title}
                </Text>
              </View>
              <Ionicons name="chevron-forward" size={20} color="#999" />
            </TouchableOpacity>
          ))}
        </View>

        <View style={{ height: 80 }} />
      </ScrollView>

      {/* Image Picker Modal */}
      <Modal
        visible={showImagePicker}
        transparent
        animationType="slide"
        onRequestClose={() => setShowImagePicker(false)}
      >
        <View style={styles.modalContainer}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Chọn ảnh đại diện</Text>
              <TouchableOpacity
                onPress={() => setShowImagePicker(false)}
                style={styles.modalCloseButton}
              >
                <Ionicons name="close" size={24} color="#999" />
              </TouchableOpacity>
            </View>

            <TouchableOpacity
              style={styles.modalOption}
              onPress={pickImageFromCamera}
            >
              <Ionicons name="camera" size={24} color={PRIMARY_COLOR} />
              <Text style={styles.modalOptionText}>Chụp ảnh</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.modalOption}
              onPress={pickImageFromLibrary}
            >
              <Ionicons name="images" size={24} color={PRIMARY_COLOR} />
              <Text style={styles.modalOptionText}>Chọn từ thư viện</Text>
            </TouchableOpacity>
          </View>
        </View>
        </Modal>
        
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
      </SafeAreaView>
    );
  }

// Styles
const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f8f9fa',
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#f8f9fa',
  },
  loadingText: {
    marginTop: 12,
    fontSize: 16,
    color: '#666',
  },
  emptyText: {
    marginTop: 16,
    fontSize: 18,
    color: '#666',
    fontWeight: '600',
  },
  // Header
  header: {
    backgroundColor: '#fff',
    paddingTop: 20,
    paddingBottom: 24,
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0',
  },
  profileSection: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 20,
  },
  avatarContainer: {
    position: 'relative',
    marginRight: 16,
  },
  avatar: {
    width: 80,
    height: 80,
    borderRadius: 40,
    borderWidth: 3,
    borderColor: '#fff',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 4,
  },
  avatarPlaceholder: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: '#f0f0f0',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 2,
    borderColor: '#e0e0e0',
    borderStyle: 'dashed',
  },
  cameraIconContainer: {
    position: 'absolute',
    right: 0,
    bottom: 0,
    backgroundColor: PRIMARY_COLOR,
    borderRadius: 16,
    width: 32,
    height: 32,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 3,
    borderColor: '#fff',
  },
  userInfo: {
    flex: 1,
    marginRight: 12,
  },
  userName: {
    fontSize: 20,
    fontWeight: '700',
    color: '#1a1a1a',
    marginBottom: 4,
  },
  userEmail: {
    fontSize: 14,
    color: '#666',
    marginBottom: 8,
  },
  userBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(16, 185, 129, 0.1)',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
    alignSelf: 'flex-start',
  },
  userBadgeText: {
    fontSize: 11,
    fontWeight: '600',
    color: SUCCESS_COLOR,
    marginLeft: 4,
  },
  editButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#f8f9fa',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#e0e0e0',
  },
  editButtonActive: {
    backgroundColor: 'rgba(220, 53, 69, 0.1)',
    borderColor: 'rgba(220, 53, 69, 0.3)',
  },
  editButtonText: {
    fontSize: 14,
    fontWeight: '600',
    color: PRIMARY_COLOR,
    marginLeft: 6,
  },
  editButtonTextActive: {
    color: ACCENT_COLOR,
  },
  // Edit Form
  editForm: {
    backgroundColor: '#fff',
    margin: 16,
    borderRadius: 12,
    padding: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 4,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#1a1a1a',
    marginBottom: 20,
  },
  inputGroup: {
    marginBottom: 20,
  },
  inputLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: '#333',
    marginBottom: 8,
  },
  input: {
    borderWidth: 1,
    borderColor: '#e0e0e0',
    borderRadius: 8,
    paddingHorizontal: 16,
    paddingVertical: 12,
    fontSize: 16,
    color: '#333',
    backgroundColor: '#fafafa',
  },
  textArea: {
    minHeight: 80,
    textAlignVertical: 'top',
  },
  saveButton: {
    backgroundColor: SUCCESS_COLOR,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 14,
    borderRadius: 8,
    marginTop: 10,
  },
  saveButtonDisabled: {
    opacity: 0.6,
  },
  saveButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '700',
    marginLeft: 8,
  },
  // Menu Section
  menuSection: {
    backgroundColor: '#fff',
    margin: 16,
    marginTop: 8,
    borderRadius: 12,
    padding: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 4,
  },
  menuItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0',
  },
  menuItemDanger: {
    borderBottomColor: 'rgba(220, 53, 69, 0.1)',
  },
  menuItemLeft: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  menuIconContainer: {
    width: 40,
    height: 40,
    borderRadius: 8,
    backgroundColor: 'rgba(0, 77, 153, 0.1)',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  menuIconDanger: {
    backgroundColor: 'rgba(220, 53, 69, 0.1)',
  },
  menuText: {
    fontSize: 16,
    color: '#333',
    fontWeight: '500',
  },
  // Modal
  modalContainer: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'flex-end',
  },
  modalContent: {
    backgroundColor: '#fff',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    paddingBottom: 34,
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 20,
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0',
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#333',
  },
  modalCloseButton: {
    padding: 4,
  },
  modalOption: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 16,
  },
  modalOptionText: {
    fontSize: 16,
    color: '#333',
    marginLeft: 12,
    fontWeight: '500',
  },
});
