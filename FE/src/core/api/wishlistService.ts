import apiClient from './client';

export interface WishlistItem {
  YeuThichID: string;
  KhachHangID: string;
  SanPhamID: string;
  NgayTao: string;
  TenSanPham: string;
  Model: string;
  ThuongHieu: string;
  GiaGoc: number;
  GiamGia: number;
  GiaHienTai: number;
  HinhAnh: string[];
  MoTa: string;
  TenDanhMuc: string;
}

export interface WishlistStatus {
  isInWishlist: boolean;
  yeuThichID: string | null;
}

export interface AddWishlistRequest {
  KhachHangID: string;
  SanPhamID: string;
}

export interface ApiResponse<T> {
  success: boolean;
  message: string;
  data: T;
  total?: number;
}

class WishlistService {
  private readonly baseUrl = '/wishlist';

  /**
   * Thêm sản phẩm vào wishlist
   */
  async addToWishlist(khachHangID: string, sanPhamID: string): Promise<WishlistItem> {
    try {
      const requestData: AddWishlistRequest = {
        KhachHangID: khachHangID,
        SanPhamID: sanPhamID
      };

      const response = await apiClient.post<ApiResponse<WishlistItem>>(
        this.baseUrl,
        requestData
      );

      if (!response.data.success) {
        throw new Error(response.data.message || 'Không thể thêm vào danh sách yêu thích');
      }

      return response.data.data;
    } catch (error: any) {
      console.error('Error adding to wishlist:', error);
      
      if (error.response?.data?.message) {
        throw new Error(error.response.data.message);
      }
      
      throw new Error(error.message || 'Không thể thêm vào danh sách yêu thích');
    }
  }

  /**
   * Lấy danh sách wishlist của khách hàng
   */
  async getWishlistItems(khachHangID: string): Promise<WishlistItem[]> {
    try {
      const response = await apiClient.get<ApiResponse<WishlistItem[]>>(
        `${this.baseUrl}/${khachHangID}`
      );

      if (!response.data.success) {
        console.warn('Wishlist API returned error:', response.data.message);
        return []; // Trả về empty array thay vì throw error
      }

      return response.data.data || [];
    } catch (error: any) {
      console.error('Error fetching wishlist:', error);
      
      // Trả về empty array thay vì throw error để tránh crash app
      return [];
    }
  }

  /**
   * Kiểm tra trạng thái wishlist của sản phẩm
   */
  async checkWishlistStatus(khachHangID: string, sanPhamID: string): Promise<WishlistStatus> {
    try {
      const response = await apiClient.get<ApiResponse<WishlistStatus>>(
        `${this.baseUrl}/status/${khachHangID}/${sanPhamID}`
      );

      if (!response.data.success) {
        throw new Error(response.data.message || 'Không thể kiểm tra trạng thái wishlist');
      }

      return response.data.data;
    } catch (error: any) {
      console.error('Error checking wishlist status:', error);
      
      if (error.response?.data?.message) {
        throw new Error(error.response.data.message);
      }
      
      throw new Error(error.message || 'Không thể kiểm tra trạng thái wishlist');
    }
  }

  /**
   * Xóa sản phẩm khỏi wishlist
   */
  async removeFromWishlist(yeuThichID: string): Promise<void> {
    try {
      const response = await apiClient.delete<ApiResponse<any>>(
        `${this.baseUrl}/${yeuThichID}`
      );

      if (!response.data.success) {
        throw new Error(response.data.message || 'Không thể xóa khỏi danh sách yêu thích');
      }
    } catch (error: any) {
      console.error('Error removing from wishlist:', error);
      
      if (error.response?.data?.message) {
        throw new Error(error.response.data.message);
      }
      
      throw new Error(error.message || 'Không thể xóa khỏi danh sách yêu thích');
    }
  }

  /**
   * Xóa tất cả wishlist của khách hàng
   */
  async clearWishlist(khachHangID: string): Promise<void> {
    try {
      const response = await apiClient.delete<ApiResponse<any>>(
        `${this.baseUrl}/clear/${khachHangID}`
      );

      if (!response.data.success) {
        throw new Error(response.data.message || 'Không thể xóa tất cả danh sách yêu thích');
      }
    } catch (error: any) {
      console.error('Error clearing wishlist:', error);
      
      if (error.response?.data?.message) {
        throw new Error(error.response.data.message);
      }
      
      throw new Error(error.message || 'Không thể xóa tất cả danh sách yêu thích');
    }
  }

  /**
   * Toggle wishlist (thêm nếu chưa có, xóa nếu đã có)
   */
  async toggleWishlist(khachHangID: string, sanPhamID: string): Promise<boolean> {
    try {
      // Kiểm tra trạng thái hiện tại
      const status = await this.checkWishlistStatus(khachHangID, sanPhamID);
      
      if (status.isInWishlist && status.yeuThichID) {
        // Đã có trong wishlist, xóa đi
        await this.removeFromWishlist(status.yeuThichID);
        return false; // Đã xóa
      } else {
        // Chưa có, thêm vào
        await this.addToWishlist(khachHangID, sanPhamID);
        return true; // Đã thêm
      }
    } catch (error: any) {
      console.error('Error toggling wishlist:', error);
      throw error;
    }
  }
}

export const wishlistService = new WishlistService();
export default wishlistService;
