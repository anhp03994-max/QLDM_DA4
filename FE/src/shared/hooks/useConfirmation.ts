import { useState, useCallback } from 'react';

interface ConfirmationOptions {
  title: string;
  message: string;
  confirmText?: string;
  cancelText?: string;
  type?: 'warning' | 'danger' | 'info' | 'success';
  onConfirm: () => void | Promise<void>;
  onCancel?: () => void;
}

interface ConfirmationState {
  visible: boolean;
  title: string;
  message: string;
  confirmText: string;
  cancelText: string;
  type: 'warning' | 'danger' | 'info' | 'success';
  onConfirm: () => void | Promise<void>;
  onCancel: () => void;
}

export const useConfirmation = () => {
  const [confirmation, setConfirmation] = useState<ConfirmationState>({
    visible: false,
    title: '',
    message: '',
    confirmText: 'Xác nhận',
    cancelText: 'Hủy',
    type: 'warning',
    onConfirm: () => {},
    onCancel: () => {},
  });

  const showConfirmation = useCallback((options: ConfirmationOptions) => {
    setConfirmation({
      visible: true,
      title: options.title,
      message: options.message,
      confirmText: options.confirmText || 'Xác nhận',
      cancelText: options.cancelText || 'Hủy',
      type: options.type || 'warning',
      onConfirm: async () => {
        try {
          await options.onConfirm();
        } finally {
          hideConfirmation();
        }
      },
      onCancel: () => {
        options.onCancel?.();
        hideConfirmation();
      },
    });
  }, []);

  const hideConfirmation = useCallback(() => {
    setConfirmation(prev => ({ ...prev, visible: false }));
  }, []);

  // Convenience methods
  const showDeleteConfirmation = useCallback((
    itemName: string,
    onConfirm: () => void | Promise<void>,
    itemType: string = 'mục này'
  ) => {
    showConfirmation({
      title: 'Xác nhận xóa',
      message: `Bạn có chắc chắn muốn xóa "${itemName}" ${itemType}?`,
      confirmText: 'Xóa',
      cancelText: 'Hủy',
      type: 'danger',
      onConfirm,
    });
  }, [showConfirmation]);

  const showCancelConfirmation = useCallback((
    onConfirm: () => void | Promise<void>
  ) => {
    showConfirmation({
      title: 'Xác nhận hủy',
      message: 'Bạn có chắc chắn muốn hủy thao tác này?',
      confirmText: 'Hủy',
      cancelText: 'Không',
      type: 'warning',
      onConfirm,
    });
  }, [showConfirmation]);

  const showLogoutConfirmation = useCallback((
    onConfirm: () => void | Promise<void>
  ) => {
    showConfirmation({
      title: 'Xác nhận đăng xuất',
      message: 'Bạn có chắc chắn muốn đăng xuất?',
      confirmText: 'Đăng xuất',
      cancelText: 'Hủy',
      type: 'warning',
      onConfirm,
    });
  }, [showConfirmation]);

  const showSuccessMessage = useCallback((
    message: string,
    title: string = 'Thành công'
  ) => {
    showConfirmation({
      title,
      message,
      confirmText: 'Đóng',
      cancelText: '',
      type: 'success',
      onConfirm: hideConfirmation,
      onCancel: hideConfirmation,
    });
  }, [showConfirmation, hideConfirmation]);

  const showErrorMessage = useCallback((
    message: string,
    title: string = 'Lỗi'
  ) => {
    showConfirmation({
      title,
      message,
      confirmText: 'Đóng',
      cancelText: '',
      type: 'danger',
      onConfirm: hideConfirmation,
      onCancel: hideConfirmation,
    });
  }, [showConfirmation, hideConfirmation]);

  return {
    confirmation,
    showConfirmation,
    hideConfirmation,
    showDeleteConfirmation,
    showCancelConfirmation,
    showLogoutConfirmation,
    showSuccessMessage,
    showErrorMessage,
  };
};
