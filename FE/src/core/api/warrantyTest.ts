import apiClient from './client';

export const testWarrantyAPI = async () => {
  try {
    console.log('Testing warranty API...');
    const response = await apiClient.get('/baohanh/test');
    console.log('Test API Response:', response.data);
    return response.data;
  } catch (error) {
    console.error('Test API Error:', error);
    throw error;
  }
};
