import apiClient from '@/core/api/client';

export interface WarrantyInfo {
  BaoHanhID: string;
  NgayMua: string;
  HanBaoHanh: string;
  TrangThai: 'ConHan' | 'HetHan' | 'DangSua' | 'YeuCau';
  TenSanPham: string;
  Model?: string;
  ThuongHieu?: string;
  BaoHanhThang?: number;
  HinhAnh?: string;
  HoTen: string;
  SoDienThoai?: string;
  Email?: string;
  DonHangID?: string;
  TrangThaiHienTai: 'ConHan' | 'HetHan' | 'YeuCau';
  SoNgayConLai?: number;
  GhiChu?: string;
}

export interface DetailedWarrantyInfo extends WarrantyInfo {
  SanPhamID: string;
  MoTa?: string;
  GiaGoc?: number;
  DiaChi?: string;
  NgayDat?: string;
  SoLuong?: number;
  Gia?: number;
  SoNgayDaSuDung?: number;
}

export interface WarrantyStats {
  TongSoBaoHanh: number;
  ConHan: number;
  HetHan: number;
  DangSua: number;
}

export interface CustomerLookupParams {
  soDienThoai?: string;
  email?: string;
}

export interface ProductLookupParams {
  tenSanPham?: string;
  model?: string;
  thuongHieu?: string;
}

export interface OrderWarrantyLookup {
  donHangID: string;
  ngayDat: string;
  trangThaiDonHang: string;
  soLuongBaoHanh: number;
  danhSachBaoHanh: WarrantyInfo[];
}

const normalizeWarrantyInfo = (raw: any): WarrantyInfo => {
  let hinhAnh: string = raw?.HinhAnh || '';
  if (hinhAnh && !hinhAnh.startsWith('http') && !hinhAnh.startsWith('/')) {
    hinhAnh = `/${hinhAnh}`;
  }
  
  return {
    BaoHanhID: String(raw?.BaoHanhID || ''),
    NgayMua: String(raw?.NgayMua || ''),
    HanBaoHanh: String(raw?.HanBaoHanh || ''),
    TrangThai: raw?.TrangThai || 'ConHan',
    TenSanPham: String(raw?.TenSanPham || ''),
    Model: raw?.Model ? String(raw.Model) : undefined,
    ThuongHieu: raw?.ThuongHieu ? String(raw.ThuongHieu) : undefined,
    BaoHanhThang: raw?.BaoHanhThang ? Number(raw.BaoHanhThang) : undefined,
    HinhAnh: hinhAnh,
    HoTen: String(raw?.HoTen || ''),
    SoDienThoai: raw?.SoDienThoai ? String(raw.SoDienThoai) : undefined,
    Email: raw?.Email ? String(raw.Email) : undefined,
    DonHangID: raw?.DonHangID ? String(raw.DonHangID) : undefined,
    TrangThaiHienTai: raw?.TrangThaiHienTai || 'ConHan',
    SoNgayConLai: raw?.SoNgayConLai ? Number(raw.SoNgayConLai) : undefined,
    GhiChu: raw?.GhiChu ? String(raw.GhiChu) : undefined,
  };
};

const normalizeDetailedWarrantyInfo = (raw: any): DetailedWarrantyInfo => {
  const baseInfo = normalizeWarrantyInfo(raw);
  return {
    ...baseInfo,
    SanPhamID: String(raw?.SanPhamID || ''),
    MoTa: raw?.MoTa ? String(raw.MoTa) : undefined,
    GiaGoc: raw?.GiaGoc ? Number(raw.GiaGoc) : undefined,
    DiaChi: raw?.DiaChi ? String(raw.DiaChi) : undefined,
    NgayDat: raw?.NgayDat ? String(raw.NgayDat) : undefined,
    SoLuong: raw?.SoLuong ? Number(raw.SoLuong) : undefined,
    Gia: raw?.Gia ? Number(raw.Gia) : undefined,
    SoNgayDaSuDung: raw?.SoNgayDaSuDung ? Number(raw.SoNgayDaSuDung) : undefined,
  };
};

// Lookup warranties by customer phone or email
export const lookupWarrantiesByCustomer = async (params: CustomerLookupParams): Promise<WarrantyInfo[]> => {
  try {
    if (!params.soDienThoai && !params.email) {
      throw new Error('Vui lòng cung cấp số điện thoại hoặc email');
    }
    
    const queryParams = new URLSearchParams();
    if (params.soDienThoai) {
      queryParams.append('soDienThoai', params.soDienThoai);
    }
    if (params.email) {
      queryParams.append('email', params.email);
    }
    
    console.log('Looking up warranties with params:', params);
    const response = await apiClient.get(`/baohanh/lookup/customer?${queryParams.toString()}`);
    console.log('API Response:', response.data);
    
    const raw = response.data;
    
    if (Array.isArray(raw)) {
      const normalized = raw.map(normalizeWarrantyInfo);
      console.log('Normalized warranties:', normalized);
      return normalized;
    }
    
    console.log('No warranties found or invalid response format');
    return [];
  } catch (error) {
    console.error('Error in lookupWarrantiesByCustomer:', error);
    throw error;
  }
};

// Lookup warranties by product information
export const lookupWarrantiesByProduct = async (params: ProductLookupParams): Promise<WarrantyInfo[]> => {
  try {
    if (!params.tenSanPham && !params.model && !params.thuongHieu) {
      throw new Error('Vui lòng cung cấp thông tin sản phẩm');
    }
    
    const queryParams = new URLSearchParams();
    if (params.tenSanPham) {
      queryParams.append('tenSanPham', params.tenSanPham);
    }
    if (params.model) {
      queryParams.append('model', params.model);
    }
    if (params.thuongHieu) {
      queryParams.append('thuongHieu', params.thuongHieu);
    }
    
    const response = await apiClient.get(`/baohanh/lookup/product?${queryParams.toString()}`);
    const raw = response.data;
    
    if (Array.isArray(raw)) {
      return raw.map(normalizeWarrantyInfo);
    }
    return [];
  } catch (error) {
    throw error;
  }
};

// Get comprehensive warranty status information
export const getWarrantyStatus = async (baoHanhID: string): Promise<DetailedWarrantyInfo> => {
  try {
    const response = await apiClient.get(`/baohanh/status/${baoHanhID}`);
    return normalizeDetailedWarrantyInfo(response.data);
  } catch (error) {
    throw error;
  }
};

// Get warranty statistics for a customer
export const getCustomerWarrantyStats = async (khachHangID: string): Promise<WarrantyStats> => {
  try {
    const response = await apiClient.get(`/baohanh/stats/${khachHangID}`);
    return {
      TongSoBaoHanh: Number(response.data?.TongSoBaoHanh || 0),
      ConHan: Number(response.data?.ConHan || 0),
      HetHan: Number(response.data?.HetHan || 0),
      DangSua: Number(response.data?.DangSua || 0),
    };
  } catch (error) {
    throw error;
  }
};

// Get all warranties (existing functionality)
export const getAllWarranties = async (): Promise<WarrantyInfo[]> => {
  try {
    const response = await apiClient.get('/baohanh');
    const raw = response.data;
    
    if (Array.isArray(raw)) {
      return raw.map(normalizeWarrantyInfo);
    }
    return [];
  } catch (error) {
    throw error;
  }
};

// Get warranty by ID (existing functionality)
export const getWarrantyById = async (baoHanhID: string): Promise<WarrantyInfo> => {
  try {
    const response = await apiClient.get(`/baohanh/${baoHanhID}`);
    return normalizeWarrantyInfo(response.data);
  } catch (error) {
    throw error;
  }
};

// Create warranty (existing functionality)
export const createWarranty = async (warrantyData: Partial<WarrantyInfo>): Promise<WarrantyInfo> => {
  try {
    const response = await apiClient.post('/baohanh', warrantyData);
    return normalizeWarrantyInfo(response.data);
  } catch (error) {
    throw error;
  }
};

// Update warranty (existing functionality)
export const updateWarranty = async (
  baoHanhID: string, 
  warrantyData: Partial<WarrantyInfo>,
  customerInfo?: { soDienThoai?: string; email?: string }
): Promise<WarrantyInfo> => {
  try {
    // Thêm thông tin xác thực vào query params
    const params = new URLSearchParams();
    if (customerInfo?.soDienThoai) {
      params.append('soDienThoai', customerInfo.soDienThoai);
    }
    if (customerInfo?.email) {
      params.append('email', customerInfo.email);
    }
    
    const url = `/baohanh/${baoHanhID}${params.toString() ? `?${params.toString()}` : ''}`;
    const response = await apiClient.put(url, warrantyData);
    return normalizeWarrantyInfo(response.data);
  } catch (error) {
    throw error;
  }
};

// Delete warranty (existing functionality)
export const deleteWarranty = async (baoHanhID: string): Promise<void> => {
  try {
    await apiClient.delete(`/baohanh/${baoHanhID}`);
  } catch (error) {
    throw error;
  }
};

// Utility functions
export const formatWarrantyStatus = (trangThai: string): string => {
  switch (trangThai) {
    case 'ConHan':
      return 'Còn hạn';
    case 'HetHan':
      return 'Hết hạn';
    case 'DangSua':
      return 'Đang sửa';
    case 'YeuCau':
      return 'Yêu cầu xử lý';
    default:
      return 'Không xác định';
  }
};

export const getWarrantyStatusColor = (trangThai: string): string => {
  switch (trangThai) {
    case 'ConHan':
      return '#4CAF50'; // Green
    case 'HetHan':
      return '#F44336'; // Red
    case 'DangSua':
      return '#FF9800'; // Orange
    case 'YeuCau':
      return '#9c27b0'; // Purple
    default:
      return '#757575'; // Grey
  }
};

export const formatRemainingDays = (soNgayConLai?: number): string => {
  if (soNgayConLai === undefined || soNgayConLai === null) {
    return 'Không xác định';
  }
  
  if (soNgayConLai < 0) {
    return `Đã hết hạn ${Math.abs(soNgayConLai)} ngày`;
  }
  
  if (soNgayConLai === 0) {
    return 'Hết hạn hôm nay';
  }
  
  if (soNgayConLai === 1) {
    return 'Còn 1 ngày';
  }
  
  return `Còn ${soNgayConLai} ngày`;
};

// Quick warranty lookup by order ID
export const quickLookupByOrder = async (donHangID: string): Promise<OrderWarrantyLookup> => {
  try {
    const response = await apiClient.get(`/baohanh/quick-lookup?donHangID=${donHangID}`);
    const data = response.data;
    
    return {
      donHangID: String(data.donHangID || ''),
      ngayDat: String(data.ngayDat || ''),
      trangThaiDonHang: String(data.trangThaiDonHang || ''),
      soLuongBaoHanh: Number(data.soLuongBaoHanh || 0),
      danhSachBaoHanh: Array.isArray(data.danhSachBaoHanh) 
        ? data.danhSachBaoHanh.map(normalizeWarrantyInfo)
        : []
    };
  } catch (error) {
    throw error;
  }
};

// Get warranties by order ID
export const getWarrantiesByOrderId = async (donHangID: string): Promise<WarrantyInfo[]> => {
  try {
    const response = await apiClient.get(`/baohanh/order/${donHangID}`);
    const raw = response.data;
    
    if (Array.isArray(raw)) {
      return raw.map(normalizeWarrantyInfo);
    }
    return [];
  } catch (error) {
    throw error;
  }
};

// Create warranty from order item
export const createWarrantyFromOrderItem = async (chiTietID: string): Promise<WarrantyInfo> => {
  try {
    const response = await apiClient.post('/baohanh/create-from-order', { chiTietID });
    return normalizeWarrantyInfo(response.data);
  } catch (error) {
    throw error;
  }
};

// Format order status
export const formatOrderStatus = (trangThai: string): string => {
  switch (trangThai) {
    case 'ChuaXuLy':
      return 'Chưa xử lý';
    case 'DangGiao':
      return 'Đang giao';
    case 'HoanThanh':
      return 'Hoàn thành';
    case 'Huy':
      return 'Đã hủy';
    default:
      return 'Không xác định';
  }
};

// Get order status color
export const getOrderStatusColor = (trangThai: string): string => {
  switch (trangThai) {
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