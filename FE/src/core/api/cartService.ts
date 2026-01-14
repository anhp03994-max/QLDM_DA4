import apiClient from '@/core/api/client';
import { Alert } from 'react-native';

export interface CartItem {
  GioHangID: string;
  KhachHangID: string;
  SanPhamID: string;
  SoLuong: number;
  NgayTao: string;
  TenSanPham: string;
  HinhAnh: string | string[];
  GiaGoc: number;
  GiamGia: number;
}

const normalizeCartItem = (raw: any): CartItem => {
    let hinhAnh: string | string[] = raw?.HinhAnh || '';
    
    // Backend now returns the first image as a string, so we just need to normalize the URL
    if (typeof hinhAnh === 'string') {
        // Normalize the URL path
        if (hinhAnh && !hinhAnh.startsWith('http') && !hinhAnh.startsWith('/')) {
            hinhAnh = `/${hinhAnh}`;
        }
    } else if (Array.isArray(hinhAnh)) {
        // Fallback: if it's still an array, take the first image
        const firstImage = hinhAnh[0] || '';
        if (firstImage && !firstImage.startsWith('http') && !firstImage.startsWith('/')) {
            hinhAnh = `/${firstImage}`;
        } else {
            hinhAnh = firstImage;
        }
    }
    
    return {
        GioHangID: String(raw?.GioHangID),
        KhachHangID: String(raw?.KhachHangID),
        SanPhamID: String(raw?.SanPhamID),
        SoLuong: Number(raw?.SoLuong) || 0,
        NgayTao: String(raw?.NgayTao),
        TenSanPham: String(raw?.TenSanPham || ''),
        HinhAnh: hinhAnh,
        GiaGoc: Number(raw?.GiaGoc) || 0,
        GiamGia: Number(raw?.GiamGia) || 0,
    };
};

export const getCartItems = async (khachHangID: string): Promise<CartItem[]> => {
  try {
    const response = await apiClient.get(`/giohang/${khachHangID}`);
    const raw = response.data;
    if (Array.isArray(raw)) {
      return raw.map(normalizeCartItem);
    }
    return [];
  } catch (error) {
    throw error;
  }
};

// Check inventory before adding to cart (optimized with timeout)
export const checkInventoryBeforeAdd = async (sanPhamID: string, soLuong: number): Promise<{ available: boolean; currentStock: number; message?: string; isTimeout?: boolean }> => {
  try {
    const response = await Promise.race([
      apiClient.get(`/tonkho/${sanPhamID}`),
      new Promise((_, reject) => 
        setTimeout(() => reject(new Error('Timeout')), 5000) // Tăng timeout lên 5 giây
      )
    ]);
    
    const currentStock = (response as any).data?.SoLuongTon || 0;
    
    if (currentStock < soLuong) {
      return {
        available: false,
        currentStock,
        message: `⚠️ Sản phẩm đang tạm hết hàng`
      };
    }
    
    return {
      available: true,
      currentStock
    };
  } catch (error: any) {
    // If timeout, network error, or server not responding, be more conservative
    if (error.message === 'Timeout' || 
        error.code === 'NETWORK_ERROR' || 
        error.code === 'ECONNREFUSED' ||
        error?.response?.status >= 500) {
      return {
        available: false,
        currentStock: 0,
        message: `⚠️ Sản phẩm đang tạm hết hàng`,
        isTimeout: true
      };
    }
    
    // For any error, assume out of stock
    return {
      available: false,
      currentStock: 0,
      message: `⚠️ Sản phẩm đang tạm hết hàng`
    };
  }
};

export const addItemToCart = async (khachHangID: string, sanPhamID: string, soLuong: number = 1, tenSanPham?: string): Promise<any> => {
  try {
    // Check inventory first
    const inventoryCheck = await checkInventoryBeforeAdd(sanPhamID, soLuong);
    
    if (!inventoryCheck.available) {
      // Return special result instead of throwing error
      return { success: false, outOfStock: true };
    }
    
    const response = await apiClient.post('/giohang', { KhachHangID: khachHangID, SanPhamID: sanPhamID, SoLuong: soLuong });
    return response.data;
  } catch (error) {
    // Return special result instead of throwing error
    return { success: false, outOfStock: true };
  }
};

export const updateCartItemQuantity = async (gioHangID: string, soLuong: number): Promise<any> => {
  try {
    const response = await apiClient.put(`/giohang/${gioHangID}`, { SoLuong: soLuong });
    return response.data;
  } catch (error) {
    throw error;
  }
};

export const removeCartItem = async (gioHangID: string): Promise<any> => {
  try {
    const response = await apiClient.delete(`/giohang/${gioHangID}`);
    return response.data;
  } catch (error) {
    throw error;
  }
};
