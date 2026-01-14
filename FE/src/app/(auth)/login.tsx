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
import { useAuth } from '@/shared/context/AuthContext';
import { Link } from 'expo-router';
import { authStyles, COLORS, TYPOGRAPHY, LAYOUT, SPACING } from '@/shared/styles/authStyles';

export default function LoginScreen() {
  const [tenDangNhap, setTenDangNhap] = useState('');
  const [matKhau, setMatKhau] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [focusedField, setFocusedField] = useState<string | null>(null);
  const [errors, setErrors] = useState<{[key: string]: string}>({});
  
  const { login } = useAuth();

  const validateForm = () => {
    const newErrors: {[key: string]: string} = {};
    
    if (!tenDangNhap.trim()) {
      newErrors.tenDangNhap = 'Vui lòng nhập tên đăng nhập';
    }
    
    if (!matKhau) {
      newErrors.matKhau = 'Vui lòng nhập mật khẩu';
    } else if (matKhau.length < 6) {
      newErrors.matKhau = 'Mật khẩu phải có ít nhất 6 ký tự';
    }
    
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleLogin = async () => {
    if (!validateForm()) {
      return;
    }
    
    setIsLoading(true);
    try {
      await login(tenDangNhap, matKhau);
    } catch (error: any) {
      Alert.alert('Đăng nhập thất bại', error.message || 'Đã có lỗi xảy ra');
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
          contentContainerStyle={[authStyles.scrollContent, { justifyContent: 'center' }]}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          <View>
            {/* Header */}
            <View style={[authStyles.header, { paddingTop: 0, marginBottom: SPACING.xl }]}>
              <View style={authStyles.logo}>
                <Ionicons 
                  name="phone-portrait" 
                  size={LAYOUT.iconSize + 12} 
                  color={COLORS.textWhite} 
                />
              </View>
              <Text style={authStyles.title}>Đăng Nhập</Text>
              {/* <Text style={authStyles.subtitle}>
                Đăng nhập vào tài khoản của bạn
              </Text> */}
            </View>

            {/* Form */}
            <View style={authStyles.form}>
              {/* Username Input */}
              <View style={authStyles.inputGroup}>
                  <Text style={authStyles.inputLabel}>Tên đăng nhập</Text>
                  <View style={authStyles.inputContainer}>
                    <View style={authStyles.inputIcon}>
                      <Ionicons 
                        name="person-outline" 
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

            {/* Login Button */}
            <TouchableOpacity
              style={[
                authStyles.button,
                isLoading && authStyles.buttonDisabled,
              ]}
              onPress={handleLogin}
              disabled={isLoading}
              activeOpacity={0.8}
            >
              {isLoading ? (
                <View style={authStyles.loadingRow}>
                  <ActivityIndicator color={COLORS.textWhite} size="small" />
                  <Text style={authStyles.loadingText}>Đang đăng nhập...</Text>
                </View>
              ) : (
                <View style={authStyles.row}>
                  <Ionicons 
                    name="log-in-outline" 
                    size={LAYOUT.iconSize} 
                    color={COLORS.textWhite} 
                  />
                  <Text style={authStyles.buttonText}>Đăng Nhập</Text>
                </View>
              )}
            </TouchableOpacity>

            {/* Register Link */}
            <View style={authStyles.linkContainer}>
              <Link href="/(auth)/register" asChild>
                <TouchableOpacity activeOpacity={0.7}>
                  <Text style={authStyles.linkText}>
                    Chưa có tài khoản? {' '}
                    <Text style={authStyles.linkHighlight}>Đăng ký ngay</Text>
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

