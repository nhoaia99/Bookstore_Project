import apiClient, { getAccessToken } from './apiClient';

export const orderService = {
  /**
   * Tạo đơn hàng mới / thanh toán
   */
  checkout: async (checkoutData) => {
    const response = await apiClient.post('/orders/checkout', checkoutData);
    return response.data || response;
  },

  /**
   * Lấy lịch sử đơn hàng của tôi
   */
  getMyOrders: async (params = {}) => {
    if (!getAccessToken()) return null;
    try {
      const response = await apiClient.get('/orders/my-orders', { params });
      return response.data || response;
    } catch (err) {
      console.warn('[orderService] Không thể lấy lịch sử đơn hàng từ API:', err.message);
      return null;
    }
  },

  /**
   * Xem chi tiết đơn hàng (hỗ trợ cả ID số hoặc mã đơn orderCode)
   */
  getOrderDetail: async (idOrCode) => {
    if (!getAccessToken()) {
      throw new Error('Vui lòng đăng nhập để xem chi tiết đơn hàng.');
    }
    try {
      const response = await apiClient.get(`/orders/${idOrCode}`);
      return response.data || response;
    } catch (err) {
      if (isNaN(Number(idOrCode))) {
        const myOrdersRes = await apiClient.get('/orders/my-orders', { params: { size: 100 } });
        const pageData = myOrdersRes?.data || myOrdersRes;
        const list = pageData?.content || (Array.isArray(pageData) ? pageData : []);
        const found = list.find(
          (o) => (o.order_code || o.orderCode) === idOrCode || String(o.id) === String(idOrCode)
        );
        if (found?.id) {
          const detailRes = await apiClient.get(`/orders/${found.id}`);
          return detailRes.data || detailRes;
        }
      }
      throw err;
    }
  },

  /**
   * Khách tự hủy đơn hàng
   */
  cancelOrder: async (id, cancelledReason) => {
    const response = await apiClient.put(`/orders/${id}/cancel`, {
      reason: cancelledReason,
      cancelledReason,
    });
    return response.data || response;
  },

  /**
   * Khách xác nhận "Đã nhận được hàng" khi đơn đang ở trạng thái shipping
   */
  confirmReceived: async (idOrCode) => {
    const response = await apiClient.put(`/orders/${idOrCode}/confirm-received`);
    return response.data || response;
  },

  /**
   * Khách báo "Chưa nhận được hàng" khi đơn đang ở trạng thái shipping
   */
  reportDeliveryIssue: async (idOrCode, reason) => {
    const response = await apiClient.put(`/orders/${idOrCode}/report-issue`, { reason });
    return response.data || response;
  },

  /**
   * Tạo lại link thanh toán VNPay
   */
  retryVnPay: async (id) => {
    const response = await apiClient.post(`/orders/${id}/vnpay-retry`);
    return response.data || response;
  },

  /**
   * Tra cứu đơn hàng công khai theo mã đơn và SĐT
   */
  trackOrder: async (code, phone) => {
    const response = await apiClient.get('/orders/track', { params: { code, phone } });
    return response.data || response;
  },
};

export default orderService;
