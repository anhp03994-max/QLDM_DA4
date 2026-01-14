import apiClient from '@/core/api/client';

export interface Category {
  DanhMucID: string;
  TenDanhMuc: string;
  MoTa?: string;
  ParentID?: string;
  children?: Category[];
}

export const getCategories = async (): Promise<Category[]> => {
  try {
    const response = await apiClient.get('/danhmuc');
    return response.data;
  } catch (error) {
    throw error;
  }
};

export const getCategoryTree = async (): Promise<Category[]> => {
  try {
    const categories = await getCategories();
    
    // Organize categories into tree structure
    const parentCategories = categories.filter(cat => !cat.ParentID);
    const childCategories = categories.filter(cat => cat.ParentID);
    
    const categoryTree = parentCategories.map(parent => ({
      ...parent,
      children: childCategories.filter(child => child.ParentID === parent.DanhMucID)
    }));
    
    return categoryTree;
  } catch (error) {
    throw error;
  }
};

export const getCategoryById = async (categoryId: string): Promise<Category | null> => {
  try {
    const response = await apiClient.get(`/danhmuc/${categoryId}`);
    return response.data;
  } catch (error) {
    throw error;
  }
};
