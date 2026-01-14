import { useState, useEffect, useCallback } from 'react';
import { useAuth } from '@/shared/context/AuthContext';
import { lookupWarrantiesByCustomer, WarrantyInfo } from '@/core/api/warrantyService';

export default function useUserWarranties() {
  const { user } = useAuth();
  const [warranties, setWarranties] = useState<WarrantyInfo[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchUserWarranties = useCallback(async () => {
    if (!user?.UserID || !user?.SoDienThoai) {
      console.log('No user or phone number available');
      return;
    }
    
    try {
      setIsLoading(true);
      setError(null);
      
      const params = {
        soDienThoai: user.SoDienThoai
      };
      
      // Nếu có email, thêm vào params
      if (user.Email) {
        params.email = user.Email;
      }
      
      console.log('Fetching user warranties with params:', params);
      const results = await lookupWarrantiesByCustomer(params);
      console.log('User warranties results:', results);
      setWarranties(results || []);
    } catch (err: any) {
      console.error('Error fetching user warranties:', err);
      setWarranties([]);
      // Chỉ set error nếu không phải lỗi network thông thường
      if (err.name !== 'NetworkError' && err.name !== 'TimeoutError') {
        setError(err.message || 'Không thể tải danh sách bảo hành');
      }
    } finally {
      setIsLoading(false);
    }
  }, [user?.UserID, user?.SoDienThoai, user?.Email]);

  // Load warranties when user changes
  useEffect(() => {
    if (user?.UserID && user?.SoDienThoai) {
      fetchUserWarranties();
    } else {
      setWarranties([]);
    }
  }, [user?.UserID, user?.SoDienThoai, fetchUserWarranties]);

  return {
    warranties,
    isLoading,
    error,
    refreshWarranties: fetchUserWarranties
  };
}
