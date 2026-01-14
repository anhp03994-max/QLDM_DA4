import React, { createContext, useState, useContext, useEffect } from "react";
import { router } from "expo-router";
import AsyncStorage from "@react-native-async-storage/async-storage";
import apiClient from '@/core/api/client';

// User interface
interface User {
  UserID: string;
  HoTen: string;
  TenDangNhap: string;
  MatKhau?: string;
  Email: string;
  SoDienThoai?: string;
  DiaChi?: string;
  VaiTro: "KhachHang" | "NhanVien";
  NgayTao: string;
  HinhAnh?: string;
}

// Auth context type
interface AuthContextData {
  user: User | null;
  token: string | null;
  login: (tenDangNhap: string, matKhau: string) => Promise<void>;
  logout: () => void;
  isLoading: boolean;
  refreshUser: () => Promise<void>;
  updateUser: (userData: Partial<User>) => void;
}

const AuthContext = createContext<AuthContextData>({} as AuthContextData);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  // Load token từ AsyncStorage khi app mở
  useEffect(() => {
    const loadStoredData = async () => {
      try {
        const storedToken = await AsyncStorage.getItem("authToken");
        if (storedToken) {
          setToken(storedToken);
          apiClient.defaults.headers.common["Authorization"] = `Bearer ${storedToken}`;
          await refreshUser();
        }
      } catch (error) {
        // Failed to load stored token
      } finally {
        setIsLoading(false);
      }
    };
    loadStoredData();
  }, []);

  // Khi token thay đổi, cập nhật header mặc định
  useEffect(() => {
    if (token) {
      apiClient.defaults.headers.common["Authorization"] = `Bearer ${token}`;
      // Chỉ refresh user nếu chưa có user data
      if (!user) {
        refreshUser();
      }
    } else {
      delete apiClient.defaults.headers.common["Authorization"];
    }
  }, [token]);

  // Login
  const login = async (tenDangNhap: string, matKhau: string) => {
    try {
      const response = await apiClient.post("/users/login", { TenDangNhap: tenDangNhap, MatKhau: matKhau });
      const userData: User = response.data.user;
      const authToken: string = response.data.token;

      await AsyncStorage.setItem("authToken", authToken);
      setUser(userData);
      setToken(authToken);

      router.replace("/(tabs)");
    } catch (error) {
      throw new Error("Đăng nhập thất bại. Vui lòng kiểm tra lại thông tin.");
    }
  };

  // Refresh user
  const refreshUser = async () => {
    if (!token) return;
    try {
      const response = await apiClient.get("/users/me");
      setUser(response.data);
    } catch (error) {
      const status = (error as any)?.response?.status;
      const isNetworkError = (error as any)?.code === 'NETWORK_ERROR' || (error as any)?.message?.includes('Network Error');
      
      // Chỉ force logout khi token không hợp lệ (401), không phải lỗi mạng
      if (status === 401) {
        setUser(null);
        setToken(null);
        await AsyncStorage.removeItem("authToken");
        router.replace("/(auth)/login");
      } else if (isNetworkError) {
        // Với lỗi mạng, giữ nguyên session
      }
    }
  };

  // Update user data directly
  const updateUser = (userData: Partial<User>) => {
    if (user) {
      const updatedUser = { ...user, ...userData };
      setUser(updatedUser);
    }
  };

  // Logout
  const logout = async () => {
    setUser(null);
    setToken(null);
    await AsyncStorage.removeItem("authToken");
    router.replace("/(auth)/login");
  };

  return (
    <AuthContext.Provider value={{ user, token, login, logout, isLoading, refreshUser, updateUser }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);