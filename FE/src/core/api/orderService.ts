import apiClient from '@/core/api/client';

export interface OrderItem {
  sanPhamId: string;
  tenSanPham: string;
  soLuong: number;
  donGia: number;
  giamGia?: number;
  thanhTien: number;
}

export interface CreateOrderRequest {
  khachHangId: string;
  hoTen: string;
  soDienThoai: string;
  diaChi: string;
  ghiChu?: string;
  phuongThucThanhToan: 'COD' | 'CARD' | 'QR';
  tongTien: number;
  phiVanChuyen: number;
  maKhuyenMai?: string;
  giaTriKhuyenMai?: number;
  trangThai: 'PENDING' | 'CONFIRMED' | 'PROCESSING' | 'SHIPPED' | 'DELIVERED' | 'CANCELLED';
  email?: string;
  chiTiet: OrderItem[];
}

// Interface cho dữ liệu gửi lên backend (theo cấu trúc SQL)
export interface CreateOrderBackendRequest {
  khachHangId: string;
  tongTien: number;
  phuongThucThanhToan?: 'COD' | 'CARD' | 'QR';
  maKhuyenMai?: string;
  giaTriKhuyenMai?: number;
  email?: string; // Thêm email để gửi hóa đơn
  chiTiet: OrderItem[];
}

export interface Order {
  DonHangID: string;
  KhachHangID: string;
  NgayDat?: string;  // Date when order was placed (optional for safety)
  TrangThai: 'ChuaXuLy' | 'DangGiao' | 'HoanThanh' | 'Huy';
  TongTien: number | string;  // Total amount before discount (can be string from DB)
  KhuyenMaiID?: string;
  GiamGia?: number | string;   // Discount amount (optional, can be string from DB)
  PhuongThucThanhToan: 'COD' | 'ViDienTu' | 'TheNganHang';
  ThanhTien?: number | string; // Final amount after discount (optional, can be string from DB)
  
  // Additional fields from JOIN with NguoiDung
  HoTen?: string;
  SoDienThoai?: string;
  DiaChi?: string;
  Email?: string;
  
  // Additional fields from JOIN with KhuyenMai
  MaKhuyenMai?: string;
  KhuyenMaiMoTa?: string;
  PhanTramGiam?: number;
  
  // Order details
  chiTiet?: OrderDetail[];
  
  // Legacy support
  NgayTao?: string;  // For backward compatibility
  GhiChu?: string;
  PhiVanChuyen?: number | string;  // Can be string from DB
  GiaTriKhuyenMai?: number | string;  // Can be string from DB
}

export interface OrderDetail {
  ChiTietID: string;
  DonHangID: string;
  SanPhamID: string;
  SoLuong: number;
  Gia: number;
  TenSanPham?: string;  // From JOIN with SanPham
}

export interface OrderResponse {
  success: boolean;
  data?: Order;
  message?: string;
  maDonHang?: string;
}

// Utility functions
export const getStatusText = (status: string): string => {
  switch (status) {
    case 'ChuaXuLy':
      return 'Chưa xử lý';
    case 'DangGiao':
      return 'Đang giao';
    case 'HoanThanh':
      return 'Hoàn thành';
    case 'Huy':
      return 'Đã hủy';
    default:
      return status;
  }
};

export const getStatusColor = (status: string): string => {
  switch (status) {
    case 'ChuaXuLy':
      return '#FF9800'; // Orange
    case 'DangGiao':
      return '#2196F3'; // Blue  
    case 'HoanThanh':
      return '#4CAF50'; // Green
    case 'Huy':
      return '#F44336'; // Red
    default:
      return '#757575'; // Grey
  }
};

// Safe date formatting utility
export const formatOrderDate = (dateString?: string): string => {
  try {
    if (!dateString) {
      return new Date().toLocaleDateString('vi-VN');
    }
    const date = new Date(dateString);
    return date.toLocaleDateString('vi-VN');
  } catch (error) {
    return new Date().toLocaleDateString('vi-VN');
  }
};

export const orderService = {
  // Tạo đơn hàng mới
  createOrder: async (orderData: CreateOrderRequest): Promise<OrderResponse> => {
    try {
      console.log('Order creation request:', orderData);
      
      // Chỉ gửi các trường mà backend hỗ trợ theo cấu trúc SQL
      const backendData: CreateOrderBackendRequest = {
        khachHangId: orderData.khachHangId, // Backend expect khachHangId (chữ i thường)
        tongTien: orderData.tongTien,
        phuongThucThanhToan: orderData.phuongThucThanhToan, // Giữ nguyên phương thức thanh toán
        chiTiet: orderData.chiTiet,
        email: orderData.email // Thêm email để gửi hóa đơn
      };
      
      // Thêm khuyến mãi nếu có
      if (orderData.maKhuyenMai) {
        backendData.maKhuyenMai = orderData.maKhuyenMai;
        backendData.giaTriKhuyenMai = orderData.giaTriKhuyenMai || 0;
      }
      
      console.log('Backend data being sent:', backendData);
      
      const response = await apiClient.post('/donhang', backendData);
      
      console.log('Order creation response:', response.data);
      
      return {
        success: true,
        data: response.data,
        maDonHang: response.data.maDonHang || response.data.DonHangID || `DH${Date.now()}`,
        message: response.data.message || 'Đơn hàng đã được tạo thành công'
      };
    } catch (error: any) {
      console.error('Order creation error:', error);
      console.error('Error response:', error?.response?.data);
      
      return {
        success: false,
        message: error?.response?.data?.error || error?.response?.data?.message || 'Không thể tạo đơn hàng. Vui lòng thử lại.'
      };
    }
  },

  // Lấy danh sách đơn hàng của khách hàng
  getOrdersByCustomer: async (customerId: string): Promise<Order[]> => {
    try {
      console.log('Getting orders for customer:', customerId);
      const response = await apiClient.get(`/donhang/customer/${customerId}`);
      console.log('Orders response:', response.data);
      return response.data || [];
    } catch (error: any) {
      console.error('Error getting customer orders:', error);
      console.error('Error details:', error?.response?.data);
      return [];
    }
  },

  // Lấy chi tiết đơn hàng
  getOrderDetails: async (orderId: string): Promise<Order | null> => {
    try {
      const response = await apiClient.get(`/donhang/${orderId}`);
      return response.data;
    } catch (error: any) {
      return null;
    }
  },

  // Hủy đơn hàng
  cancelOrder: async (orderId: string): Promise<boolean> => {
    try {
      await apiClient.put(`/donhang/${orderId}/cancel`);
      return true;
    } catch (error: any) {
      return false;
    }
  },

  // Lấy chi tiết sản phẩm của đơn hàng với thông tin sản phẩm (sử dụng dữ liệu từ JOIN)
  getOrderItemsWithProducts: async (orderId: string): Promise<any[]> => {
    try {
      const response = await apiClient.get(`/donhang/${orderId}`);
      const orderData = response.data;
      
      if (orderData && orderData.chiTiet && Array.isArray(orderData.chiTiet)) {
        
        // Process items directly from backend JOIN data
        const itemsWithProducts = orderData.chiTiet.map((item: any) => {
          const result = {
            ...item,
            TenSanPham: item.TenSanPham || 'Sản phẩm',
            HinhAnh: item.HinhAnh || null, // From JOIN with SanPham
            GiaGoc: parseFloat(item.GiaGoc) || parseFloat(item.Gia) || 0, // Use product price or order price
            GiamGia: parseFloat(item.ProductGiamGia) || 0, // From JOIN with SanPham
            SoLuong: item.SoLuong || 1,
            SanPhamID: item.SanPhamID
          };
          
          return result;
        });
        
        return itemsWithProducts;
      }
      
      return [];
    } catch (error: any) {
      return [];
    }
  }
};
