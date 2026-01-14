import apiClient from './client';

export interface PaymentMethod {
  id: string;
  name: string;
  description: string;
  icon: string;
  enabled: boolean;
  supportsQR?: boolean;
  supportsWallet?: boolean;
  requiresCardDetails?: boolean;
  requiresBankDetails?: boolean;
  supportsCardTypes?: string[];
}

export interface PaymentRequest {
  orderId: string;
  amount: number;
  orderDescription: string;
  customerInfo?: {
    name: string;
    phone: string;
    email?: string;
  };
}

export interface CardPaymentRequest extends PaymentRequest {
  cardDetails: {
    cardNumber: string;
    expiryDate: string;
    cvv: string;
    cardholderName: string;
  };
}


export interface PaymentResponse {
  success: boolean;
  paymentUrl?: string;
  qrCode?: string;
  qrImageUrl?: string;
  qrContent?: string;
  paymentId: string;
  transactionRef: string;
  amount?: number;
  orderDescription?: string;
  message?: string;
  paymentMethod?: string;
  paymentMethodName?: string;
  cardInfo?: {
    last4: string;
    type: string;
  };
}

export interface MoMoPaymentResponse extends PaymentResponse {
  payUrl?: string;
  deeplink?: string;
  qrCodeUrl?: string;
}

export interface PaymentStatus {
  success: boolean;
  payment?: {
    PaymentID: string;
    OrderID: string;
    PaymentMethod: string;
    Amount: number;
    Status: 'PENDING' | 'SUCCESS' | 'FAILED' | 'CANCELLED';
    PaymentProvider: string;
    TransactionRef: string;
    PaymentUrl?: string;
    QRCode?: string;
    QRContent?: string;
    BankCode?: string;
    CustomerInfo?: any;
    CreatedAt: string;
    UpdatedAt: string;
  };
  message?: string;
}

export const paymentService = {
  // Lấy danh sách phương thức thanh toán
  getPaymentMethods: async (): Promise<PaymentMethod[]> => {
    try {
      const response = await apiClient.get('/payment/methods');
      return response.data.paymentMethods || [];
    } catch (error: any) {
      console.error('Error getting payment methods:', error);
      return [];
    }
  },

  // Tạo QR code thanh toán (VietQR)
  createVietQRPayment: async (request: PaymentRequest & { bankCode?: string }): Promise<PaymentResponse> => {
    try {
      const response = await apiClient.post('/payment/vietqr/create', request);
      return response.data;
    } catch (error: any) {
      console.error('VietQR payment creation error:', error);
      return {
        success: false,
        paymentId: '',
        transactionRef: '',
        message: error?.response?.data?.message || 'Không thể tạo QR code thanh toán'
      };
    }
  },

  // Tạo thanh toán bằng thẻ
  createCardPayment: async (request: CardPaymentRequest): Promise<PaymentResponse> => {
    try {
      const response = await apiClient.post('/payment/card/create', request);
      return response.data;
    } catch (error: any) {
      console.error('Card payment creation error:', error);
      return {
        success: false,
        paymentId: '',
        transactionRef: '',
        message: error?.response?.data?.message || 'Không thể xử lý thanh toán bằng thẻ'
      };
    }
  },

  // Tạo thanh toán MoMo
  createMoMoPayment: async (request: PaymentRequest & { orderData?: any }): Promise<MoMoPaymentResponse> => {
    try {
      const response = await apiClient.post('/payment/momo/create', {
        orderId: request.orderId,
        amount: request.amount,
        orderDescription: request.orderDescription,
        customerEmail: request.customerInfo?.email,
        orderData: request.orderData // Thêm orderData để backend tạo đơn hàng
      });
      return response.data;
    } catch (error: any) {
      console.error('MoMo payment creation error:', error);
      return {
        success: false,
        paymentId: '',
        transactionRef: '',
        message: error?.response?.data?.message || 'Không thể tạo thanh toán MoMo'
      };
    }
  },

  // Lấy trạng thái thanh toán
  getPaymentStatus: async (paymentId: string): Promise<PaymentStatus> => {
    try {
      const response = await apiClient.get(`/payment/status/${paymentId}`);
      return response.data;
    } catch (error: any) {
      console.error('Get payment status error:', error);
      return {
        success: false,
        message: error?.response?.data?.message || 'Không thể lấy trạng thái thanh toán'
      };
    }
  },

  // Kiểm tra trạng thái thanh toán định kỳ
  pollPaymentStatus: async (
    paymentId: string,
    onStatusUpdate: (status: PaymentStatus) => void,
    interval: number = 2000, // Giảm interval từ 3s xuống 2s
    maxAttempts: number = 15 // Giảm max attempts từ 20 xuống 15
  ): Promise<void> => {
    let attempts = 0;

    const checkStatus = async () => {
      attempts++;

      try {
        const status = await paymentService.getPaymentStatus(paymentId);
        onStatusUpdate(status);

        // Nếu thanh toán thành công hoặc thất bại, dừng polling
        if (status.success && status.payment?.Status === 'SUCCESS') {
          return;
        }

        if (status.success && status.payment?.Status === 'FAILED') {
          return;
        }

        // Nếu chưa đạt max attempts, tiếp tục polling
        if (attempts < maxAttempts) {
          setTimeout(checkStatus, interval);
        } else {
          // Timeout
          onStatusUpdate({
            success: false,
            message: 'Hết thời gian chờ thanh toán'
          });
        }
      } catch (error) {
        console.error('Polling payment status error:', error);
        if (attempts < maxAttempts) {
          setTimeout(checkStatus, interval);
        } else {
          onStatusUpdate({
            success: false,
            message: 'Lỗi kiểm tra trạng thái thanh toán'
          });
        }
      }
    };

    checkStatus();
  }
};
