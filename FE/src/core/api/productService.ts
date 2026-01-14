import apiClient from '@/core/api/client';
import { getCategories } from '@/core/api/categoryService';

// Helper function to get all category IDs including children
const getAllCategoryIds = async (categoryId: string): Promise<Set<string>> => {
  const allCategories = await getCategories();
  const categoryIdsToInclude = new Set([categoryId]);
  
  // Add all child categories
  const childCategories = allCategories.filter(cat => cat.ParentID === categoryId);
  childCategories.forEach(child => categoryIdsToInclude.add(child.DanhMucID));
  
  return categoryIdsToInclude;
};

export interface Product {
  SanPhamID: string;
  TenSanPham: string;
  DanhMucID: string | null;
  Model: string;
  ThuongHieu: string;
  MoTa: string;
  HinhAnh: string[];
  GiaGoc: number; // DECIMAL -> number
  GiamGia: number; // phần trăm giảm (0-100)
  BaoHanhThang: number;
  ThuocTinh: Record<string, any> | null;
  SoLuongTon: number; // số lượng tồn kho
}

const normalizeProduct = (raw: any): Product => {
  let attrs: Record<string, any> | null = null;
  if (raw?.ThuocTinh) {
    if (typeof raw.ThuocTinh === 'string') {
      try {
        attrs = JSON.parse(raw.ThuocTinh);
      } catch {
        attrs = null;
      }
    } else {
      attrs = raw.ThuocTinh as Record<string, any>;
    }
  }
  const giaGocNum = Number(raw?.GiaGoc);
  const giamGiaNum = Number(raw?.GiamGia);
  
  let hinhAnh: string[] = [];
  if (Array.isArray(raw?.HinhAnh)) {
    hinhAnh = raw.HinhAnh.map((h: string) => {
      if (h && !h.startsWith('http') && !h.startsWith('/')) {
        return `/${h}`;
      }
      return h;
    });
  } else if (typeof raw?.HinhAnh === 'string') {
    let singleImage = raw.HinhAnh;
    if (singleImage && !singleImage.startsWith('http') && !singleImage.startsWith('/')) {
      singleImage = `/${singleImage}`;
    }
    hinhAnh = [singleImage];
  }

  const soLuongTon = (raw?.SoLuongTon !== null && raw?.SoLuongTon !== undefined) ? Number(raw.SoLuongTon) : 0;

  return {
    SanPhamID: String(raw?.SanPhamID),
    TenSanPham: String(raw?.TenSanPham || raw?.TenSanPham || ''),
    DanhMucID: raw?.DanhMucID ?? null,
    Model: String(raw?.Model || ''),
    ThuongHieu: String(raw?.ThuongHieu || ''),
    MoTa: String(raw?.MoTa || ''),
    HinhAnh: hinhAnh,
    GiaGoc: Number.isFinite(giaGocNum) ? giaGocNum : 0,
    GiamGia: Number.isFinite(giamGiaNum) ? giamGiaNum : 0,
    BaoHanhThang: Number(raw?.BaoHanhThang) || 0,
    ThuocTinh: attrs,
    SoLuongTon: soLuongTon,
  };
};

export const getProducts = async (): Promise<Product[]> => {
  try {
    const response = await apiClient.get('/sanpham');
    const raw = response.data;
    if (Array.isArray(raw)) {
      return raw.map(normalizeProduct);
    }
    return [];
  } catch (error) {
    throw error;
  }
};

export const getProductById = async (id: string): Promise<Product> => {
  // Fast-path: fetch list and filter locally to avoid long waits on /:id
  try {
    const list = await getProducts();
    const fromList = list.find(p => String(p.SanPhamID) === String(id));
    if (fromList) return fromList;
  } catch {
    // Fallback to direct API call
  }

  // Fallback: try direct endpoint with a shorter timeout to avoid spinner
  try {
    const response = await apiClient.get(`/sanpham/${id}`, { timeout: 4000 });
    return normalizeProduct(response.data);
  } catch (error) {
    const anyErr = error as any;
    const status = anyErr?.response?.status;
    const notFoundError = new Error('Product not found');
    ;(notFoundError as any).status = status ?? 404;
    throw notFoundError;
  }
};

export const getRelatedProducts = async (productId: string, categoryId?: string, limit: number = 6): Promise<Product[]> => {
  try {
    const allProducts = await getProducts();
    const currentProduct = allProducts.find(p => String(p.SanPhamID) === String(productId));
    
    if (!currentProduct || !currentProduct.DanhMucID) return [];
    
    // Only show products in the same category
    const relatedProducts = allProducts.filter(p => 
      String(p.SanPhamID) !== String(productId) && 
      String(p.DanhMucID) === String(currentProduct.DanhMucID)
    );
    
    // Shuffle and limit results
    const shuffled = relatedProducts.sort(() => 0.5 - Math.random());
    return shuffled.slice(0, limit);
  } catch (error) {
    console.error('Error fetching related products:', error);
    return [];
  }
};

export const getProductsByCategory = async (categoryId: string): Promise<Product[]> => {
  try {
    // Use the new backend endpoint that includes child categories
    const response = await apiClient.get(`/sanpham/category/${categoryId}`);
    const raw = response.data;
    
    if (Array.isArray(raw)) {
      return raw.map(normalizeProduct);
    } else if (raw && Array.isArray(raw.data)) {
      // Handle case where response is wrapped in {data: [...]} object
      return raw.data.map(normalizeProduct);
    }
    
    return [];
  } catch (error) {
    console.error('Error fetching products by category:', error);
    // Fallback: Get all products and filter by DanhMucID (including child categories)
    try {
      const allProducts = await getProducts();
      const categoryIdsToInclude = await getAllCategoryIds(categoryId);
      
      // Filter products that belong to any of these categories
      const filteredProducts = allProducts.filter(product => 
        categoryIdsToInclude.has(String(product.DanhMucID))
      );
      
      return filteredProducts;
    } catch (fallbackError) {
      console.error('Fallback error:', fallbackError);
      return [];
    }
  }
};

export const searchProducts = async (query: string): Promise<Product[]> => {
  try {
    const response = await apiClient.get(`/sanpham/search?q=${query}`);
    const raw = response.data;
    if (Array.isArray(raw)) {
      return raw.map(normalizeProduct);
    }
    return [];
  } catch (error) {
    console.error('Error searching products:', error);
    // Fallback: search in all products locally
    try {
      const allProducts = await getProducts();
      const filteredProducts = allProducts.filter(product => 
        product.TenSanPham.toLowerCase().includes(query.toLowerCase()) ||
        (product.ThuongHieu && product.ThuongHieu.toLowerCase().includes(query.toLowerCase()))
      );
      return filteredProducts;
    } catch (fallbackError) {
      console.error('Fallback search error:', fallbackError);
      return [];
    }
  }
};