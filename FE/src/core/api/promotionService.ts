import apiClient from '@/core/api/client';

export interface KhuyenMai {
  KhuyenMaiID: string;
  MaKhuyenMai: string;
  MoTa: string;
  PhanTramGiam: number | string;  // Can be string from DB like "10.00"
  GiamToiDa: number | string;     // Can be string from DB
  NgayBatDau: string;
  NgayKetThuc: string;
  GioiHanSuDung: number | string; // Can be string from DB
}

export interface ApplyPromotionRequest {
  maKhuyenMai: string;
  tongTienGoc: number;
}

export interface ApplyPromotionResponse {
  success: boolean;
  data?: {
    khuyenMai: KhuyenMai;
    soTienGiam: number;
    tongTienSauGiam: number;
  };
  message?: string;
}

// Dữ liệu mẫu cho trường hợp API không khả dụng
const fallbackPromotions: KhuyenMai[] = [
  {
    KhuyenMaiID: 'fallback-1',
    MaKhuyenMai: 'WELCOME10',
    MoTa: 'Giảm giá 10% cho đơn hàng đầu tiên - Dữ liệu mẫu (offline)',
    PhanTramGiam: 10,
    GiamToiDa: 100000,
    NgayBatDau: new Date().toISOString(),
    NgayKetThuc: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString(), // 30 ngày
    GioiHanSuDung: 100
  },
  {
    KhuyenMaiID: 'fallback-2',
    MaKhuyenMai: 'SAVE20',
    MoTa: 'Giảm giá 20% cho đơn hàng trên 500k - Dữ liệu mẫu (offline)',
    PhanTramGiam: 20,
    GiamToiDa: 200000,
    NgayBatDau: new Date().toISOString(),
    NgayKetThuc: new Date(Date.now() + 15 * 24 * 60 * 60 * 1000).toISOString(), // 15 ngày
    GioiHanSuDung: 50
  }
];

export const promotionService = {
  // Lấy danh sách tất cả mã khuyến mãi còn hiệu lực
  getActivePromotions: async (): Promise<KhuyenMai[]> => {
    try {
      const response = await apiClient.get('/khuyenmai/active');
      console.log('API response:', response.data);
      // Nếu API trả về dữ liệu và có ít nhất 1 item, dùng dữ liệu từ API
      if (response.data && Array.isArray(response.data) && response.data.length > 0) {
        return response.data;
      } else {
        // Nếu API trả về rỗng, dùng dữ liệu fallback
        console.log('API returned empty, using fallback data');
        return fallbackPromotions;
      }
    } catch (error: any) {
      console.log('API error, using fallback data:', error.message);
      // Trả về dữ liệu mẫu thay vì throw error
      return fallbackPromotions;
    }
  },

  // Lấy chi tiết mã khuyến mãi theo mã
  getPromotionByCode: async (maKhuyenMai: string): Promise<KhuyenMai> => {
    try {
      const response = await apiClient.get(`/khuyenmai/code/${maKhuyenMai}`);
      return response.data;
    } catch (error) {
      throw error;
    }
  },

  // Áp dụng mã khuyến mãi
  applyPromotion: async (
    maKhuyenMai: string, 
    tongTienGoc: number
  ): Promise<ApplyPromotionResponse> => {
    try {
      console.log('Calling apply promotion API:', { maKhuyenMai, tongTienGoc });
      const response = await apiClient.post('/khuyenmai/apply', {
        maKhuyenMai,
        tongTienGoc
      });
      console.log('Apply promotion API response:', response.data);
      return response.data;
    } catch (error: any) {
      console.log('Apply promotion API error:', error);
      return {
        success: false,
        message: error?.response?.data?.message || 'Không thể áp dụng mã khuyến mãi'
      };
    }
  },

  // Kiểm tra tính hợp lệ của mã khuyến mãi
  validatePromotion: async (maKhuyenMai: string): Promise<boolean> => {
    try {
      const response = await apiClient.get(`/khuyenmai/validate/${maKhuyenMai}`);
      return response.data.isValid;
    } catch (error) {
      return false;
    }
  }
};