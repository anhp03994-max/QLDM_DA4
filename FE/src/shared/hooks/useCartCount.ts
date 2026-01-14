import { useCallback, useEffect, useState } from 'react';
import apiClient from '@/core/api/client';
import { useAuth } from '@/shared/context/AuthContext';
import { on, off } from '@/shared/utils/eventBus';

export default function useCartCount() {
  const { user } = useAuth();
  const [count, setCount] = useState<number>(0);
  const [loading, setLoading] = useState<boolean>(false);

  const refresh = useCallback(async () => {
    if (!user?.UserID) {
      setCount(0);
      return;
    }

    try {
      setLoading(true);
      const res = await apiClient.get(`/giohang/${user.UserID}`);
      if (Array.isArray(res.data)) {
        // Tính tổng số lượng sản phẩm (không phải số item khác nhau)
        const totalQuantity = res.data.reduce((total: number, item: any) => {
          return total + (Number(item.SoLuong) || 0);
        }, 0);
        setCount(totalQuantity);
      } else {
        setCount(0);
      }
    } catch {
      // if API returns 404 or other error, just treat as empty
      setCount(0);
    } finally {
      setLoading(false);
    }
  }, [user?.UserID]);

  useEffect(() => {
    refresh();
  }, [refresh]);

  useEffect(() => {
    const handler = () => refresh();
    on('cartUpdated', handler);
    return () => off('cartUpdated', handler);
  }, [refresh]);

  return { count, loading, refresh };
}
