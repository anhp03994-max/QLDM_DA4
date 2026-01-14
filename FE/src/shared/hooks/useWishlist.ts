import { useState, useEffect, useCallback } from 'react';
import { useAuth } from '@/shared/context/AuthContext';
import { wishlistService, WishlistItem } from '@/core/api/wishlistService';

export default function useWishlist() {
  const { user } = useAuth();
  const [wishlistItems, setWishlistItems] = useState<WishlistItem[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Lấy danh sách wishlist
  const fetchWishlist = useCallback(async () => {
    if (!user?.UserID) return;
    
    try {
      console.log('Fetching wishlist for user:', user.UserID);
      setIsLoading(true);
      setError(null);
      const items = await wishlistService.getWishlistItems(user.UserID);
      console.log('Wishlist items received:', items?.length || 0);
      setWishlistItems(items || []);
    } catch (err: any) {
      console.error('Error fetching wishlist:', err);
      // Không set error để tránh crash UI, chỉ log và set empty array
      setWishlistItems([]);
      // Chỉ set error nếu không phải lỗi network thông thường
      if (err.name !== 'NetworkError' && err.name !== 'TimeoutError') {
        setError(err.message || 'Không thể tải danh sách yêu thích');
      }
    } finally {
      setIsLoading(false);
    }
  }, [user?.UserID]);

  // Thêm vào wishlist
  const addToWishlist = useCallback(async (sanPhamID: string) => {
    if (!user?.UserID) return false;
    
    try {
      console.log('Adding to wishlist:', sanPhamID);
      await wishlistService.addToWishlist(user.UserID, sanPhamID);
      console.log('Successfully added to wishlist, refreshing...');
      await fetchWishlist(); // Refresh danh sách
      console.log('Wishlist refreshed successfully');
      return true;
    } catch (err: any) {
      console.error('Error adding to wishlist:', err);
      return false;
    }
  }, [user?.UserID, fetchWishlist]);

  // Xóa khỏi wishlist
  const removeFromWishlist = useCallback(async (yeuThichID: string) => {
    try {
      await wishlistService.removeFromWishlist(yeuThichID);
      await fetchWishlist(); // Refresh danh sách
      return true;
    } catch (err: any) {
      console.error('Error removing from wishlist:', err);
      return false;
    }
  }, [fetchWishlist]);

  // Toggle wishlist (thêm/xóa)
  const toggleWishlist = useCallback(async (sanPhamID: string) => {
    if (!user?.UserID) return false;
    
    try {
      // Kiểm tra trạng thái hiện tại
      const status = await wishlistService.checkWishlistStatus(user.UserID, sanPhamID);
      
      if (status.isInWishlist && status.yeuThichID) {
        // Đã có trong wishlist, xóa đi
        await removeFromWishlist(status.yeuThichID);
        return false;
      } else {
        // Chưa có, thêm vào
        await addToWishlist(sanPhamID);
        return true;
      }
    } catch (err: any) {
      console.error('Error toggling wishlist:', err);
      return false;
    }
  }, [user?.UserID, addToWishlist, removeFromWishlist]);

  // Kiểm tra sản phẩm có trong wishlist không
  const isInWishlist = useCallback((sanPhamID: string) => {
    return Array.isArray(wishlistItems) && wishlistItems.some(item => item.SanPhamID === sanPhamID);
  }, [wishlistItems]);

  // Xóa tất cả wishlist
  const clearWishlist = useCallback(async () => {
    if (!user?.UserID) return false;
    
    try {
      await wishlistService.clearWishlist(user.UserID);
      setWishlistItems([]);
      return true;
    } catch (err: any) {
      console.error('Error clearing wishlist:', err);
      return false;
    }
  }, [user?.UserID]);

  // Load wishlist khi user thay đổi
  useEffect(() => {
    if (user?.UserID) {
      fetchWishlist();
    } else {
      setWishlistItems([]);
    }
  }, [user?.UserID, fetchWishlist]);

  return {
    wishlistItems,
    wishlistCount: Array.isArray(wishlistItems) ? wishlistItems.length : 0,
    isLoading,
    error,
    addToWishlist,
    removeFromWishlist,
    toggleWishlist,
    isInWishlist,
    clearWishlist,
    refreshWishlist: fetchWishlist,
    forceRefresh: async () => {
      console.log('Force refreshing wishlist...');
      await fetchWishlist();
    }
  };
}
