import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  Alert,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  Dimensions,
  ActivityIndicator
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { Link, router } from 'expo-router';
import apiClient from '@/core/api/client';
import { authStyles, COLORS, TYPOGRAPHY, LAYOUT, SPACING } from '@/shared/styles/authStyles';

export default function RegisterScreen() {
  const [tenDangNhap, setTenDangNhap] = useState('');
  const [matKhau, setMatKhau] = useState('');
  const [hoTen, setHoTen] = useState('');
  const [email, setEmail] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [focusedField, setFocusedField] = useState<string | null>(null);
  const [errors, setErrors] = useState<{[key: string]: string}>({});

  const validateForm = () => {
    const newErrors: {[key: string]: string} = {};
    
    if (!hoTen.trim()) {
      newErrors.hoTen = 'Vui lòng nhập họ và tên';
    } else if (hoTen.trim().length < 2) {
      newErrors.hoTen = 'Họ tên phải có ít nhất 2 ký tự';
    }
    
    if (!email.trim()) {
      newErrors.email = 'Vui lòng nhập email';
    } else if (!/\S+@\S+\.\S+/.test(email)) {
      newErrors.email = 'Email không hợp lệ';
    }
    
    if (!tenDangNhap.trim()) {
      newErrors.tenDangNhap = 'Vui lòng nhập tên đăng nhập';
    } else if (tenDangNhap.trim().length < 3) {
      newErrors.tenDangNhap = 'Tên đăng nhập phải có ít nhất 3 ký tự';
    }
    
    if (!matKhau) {
      newErrors.matKhau = 'Vui lòng nhập mật khẩu';
    } else if (matKhau.length < 6) {
      newErrors.matKhau = 'Mật khẩu phải có ít nhất 6 ký tự';
    }
    
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleRegister = async () => {
    if (!validateForm()) {
      return;
    }
    
    setIsLoading(true);
    try {
      await apiClient.post('/users', {
        TenDangNhap: tenDangNhap.trim(),
        MatKhau: matKhau,
        HoTen: hoTen.trim(),
        Email: email.trim(),
      });
      Alert.alert(
        'Thành công', 
        'Tài khoản đã được tạo. Vui lòng đăng nhập.', 
        [{
          text: 'Đăng nhập',
          onPress: () => router.replace('/(auth)/login')
        }]
      );
    } catch (error: any) {
      const errorMessage = error?.response?.data?.message || 'Đã có lỗi xảy ra. Vui lòng thử lại.';
      Alert.alert('Đăng ký thất bại', errorMessage);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <SafeAreaView style={authStyles.safeArea}>
      <KeyboardAvoidingView 
        style={authStyles.keyboardAvoidingView}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >
        <ScrollView 
          style={authStyles.container}
          contentContainerStyle={[authStyles.scrollContent, { justifyContent: 'flex-start' }]}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          <View style={authStyles.mainContent}>
            {/* Header */}
            <View style={authStyles.header}>
              <View style={authStyles.logo}>
                <Ionicons 
                  name="person-add" 
                  size={LAYOUT.iconSize + 12} 
                  color={COLORS.textWhite} 
                />
              </View>
              <Text style={authStyles.title}>Đăng Ký</Text>
              <Text style={authStyles.subtitle}>
                Tạo tài khoản mới để bắt đầu
              </Text>
            </View>

            {/* Form */}
            <View style={authStyles.form}>
                {/* Full Name Input */}
                <View style={authStyles.inputGroup}>
                  <Text style={authStyles.inputLabel}>Họ và tên</Text>
                  <View style={authStyles.inputContainer}>
                    <View style={authStyles.inputIcon}>
                      <Ionicons 
                        name="person-outline" 
                        size={LAYOUT.iconSize} 
                        color={focusedField === 'fullName' ? COLORS.primary : COLORS.textMuted} 
                      />
                    </View>
                    <TextInput
                      style={[
                        authStyles.input,
                        focusedField === 'fullName' && authStyles.inputFocused,
                        errors.hoTen && authStyles.inputError,
                      ]}
                      placeholder="Nhập họ và tên"
                      placeholderTextColor={COLORS.placeholder}
                      value={hoTen}
                      onChangeText={(text) => {
                        setHoTen(text);
                        if (errors.hoTen) {
                          setErrors(prev => ({ ...prev, hoTen: '' }));
                        }
                      }}
                      onFocus={() => setFocusedField('fullName')}
                      onBlur={() => setFocusedField(null)}
                      autoCapitalize="words"
                      autoCorrect={false}
                    />
                  </View>
                  {errors.hoTen && (
                    <Text style={authStyles.errorText}>{errors.hoTen}</Text>
                  )}
                </View>

                {/* Email Input */}
                <View style={authStyles.inputGroup}>
                  <Text style={authStyles.inputLabel}>Email</Text>
                  <View style={authStyles.inputContainer}>
                    <View style={authStyles.inputIcon}>
                      <Ionicons 
                        name="mail-outline" 
                        size={LAYOUT.iconSize} 
                        color={focusedField === 'email' ? COLORS.primary : COLORS.textMuted} 
                      />
                    </View>
                    <TextInput
                      style={[
                        authStyles.input,
                        focusedField === 'email' && authStyles.inputFocused,
                        errors.email && authStyles.inputError,
                      ]}
                      placeholder="Nhập địa chỉ email"
                      placeholderTextColor={COLORS.placeholder}
                      value={email}
                      onChangeText={(text) => {
                        setEmail(text);
                        if (errors.email) {
                          setErrors(prev => ({ ...prev, email: '' }));
                        }
                      }}
                      onFocus={() => setFocusedField('email')}
                      onBlur={() => setFocusedField(null)}
                      keyboardType="email-address"
                      autoCapitalize="none"
                      autoCorrect={false}
                    />
                  </View>
                  {errors.email && (
                    <Text style={authStyles.errorText}>{errors.email}</Text>
                  )}
                </View>

                {/* Username Input */}
                <View style={authStyles.inputGroup}>
                  <Text style={authStyles.inputLabel}>Tên đăng nhập</Text>
                  <View style={authStyles.inputContainer}>
                    <View style={authStyles.inputIcon}>
                      <Ionicons 
                        name="at-outline" 
                        size={LAYOUT.iconSize} 
                        color={focusedField === 'username' ? COLORS.primary : COLORS.textMuted} 
                      />
                    </View>
                    <TextInput
                      style={[
                        authStyles.input,
                        focusedField === 'username' && authStyles.inputFocused,
                        errors.tenDangNhap && authStyles.inputError,
                      ]}
                      placeholder="Nhập tên đăng nhập"
                      placeholderTextColor={COLORS.placeholder}
                      value={tenDangNhap}
                      onChangeText={(text) => {
                        setTenDangNhap(text);
                        if (errors.tenDangNhap) {
                          setErrors(prev => ({ ...prev, tenDangNhap: '' }));
                        }
                      }}
                      onFocus={() => setFocusedField('username')}
                      onBlur={() => setFocusedField(null)}
                      autoCapitalize="none"
                      autoCorrect={false}
                    />
                  </View>
                  {errors.tenDangNhap && (
                    <Text style={authStyles.errorText}>{errors.tenDangNhap}</Text>
                  )}
                </View>

                {/* Password Input */}
                <View style={authStyles.inputGroup}>
                  <Text style={authStyles.inputLabel}>Mật khẩu</Text>
                  <View style={authStyles.inputContainer}>
                    <View style={authStyles.inputIcon}>
                      <Ionicons 
                        name="lock-closed-outline" 
                        size={LAYOUT.iconSize} 
                        color={focusedField === 'password' ? COLORS.primary : COLORS.textMuted} 
                      />
                    </View>
                    <TextInput
                      style={[
                        authStyles.input,
                        focusedField === 'password' && authStyles.inputFocused,
                        errors.matKhau && authStyles.inputError,
                      ]}
                      placeholder="Nhập mật khẩu"
                      placeholderTextColor={COLORS.placeholder}
                      value={matKhau}
                      onChangeText={(text) => {
                        setMatKhau(text);
                        if (errors.matKhau) {
                          setErrors(prev => ({ ...prev, matKhau: '' }));
                        }
                      }}
                      onFocus={() => setFocusedField('password')}
                      onBlur={() => setFocusedField(null)}
                      secureTextEntry={!showPassword}
                    />
                    <TouchableOpacity
                      style={authStyles.inputRightIcon}
                      onPress={() => setShowPassword(!showPassword)}
                      activeOpacity={0.7}
                    >
                      <Ionicons 
                        name={showPassword ? "eye-off-outline" : "eye-outline"} 
                        size={LAYOUT.iconSize} 
                        color={COLORS.textMuted} 
                      />
                    </TouchableOpacity>
                  </View>
                  {errors.matKhau && (
                    <Text style={authStyles.errorText}>{errors.matKhau}</Text>
                  )}
                </View>
              </View>

            {/* Register Button */}
            <TouchableOpacity
              style={[
                authStyles.button,
                isLoading && authStyles.buttonDisabled,
              ]}
              onPress={handleRegister}
              disabled={isLoading}
              activeOpacity={0.8}
            >
              {isLoading ? (
                <View style={authStyles.loadingRow}>
                  <ActivityIndicator color={COLORS.textWhite} size="small" />
                  <Text style={authStyles.loadingText}>Đang đăng ký...</Text>
                </View>
              ) : (
                <View style={authStyles.row}>
                  <Ionicons 
                    name="person-add-outline" 
                    size={LAYOUT.iconSize} 
                    color={COLORS.textWhite} 
                  />
                  <Text style={authStyles.buttonText}>Đăng Ký</Text>
                </View>
              )}
            </TouchableOpacity>

            {/* Login Link */}
            <View style={authStyles.linkContainer}>
              <Link href="/(auth)/login" asChild>
                <TouchableOpacity activeOpacity={0.7}>
                  <Text style={authStyles.linkText}>
                    Đã có tài khoản? {' '}
                    <Text style={authStyles.linkHighlight}>Đăng nhập ngay</Text>
                  </Text>
                </TouchableOpacity>
              </Link>
            </View>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

