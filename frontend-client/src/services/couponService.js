import apiClient from './apiClient';

export const couponService = {
  /**
   * Lấy danh sách mã khuyến mãi đang hoạt động
   */
  getActiveCoupons: async () => {
    try {
      const response = await apiClient.get('/coupons');
      const data = response.data?.data || response.data || response;
      return Array.isArray(data) ? data : [];
    } catch (err) {
      console.warn('[couponService] Lỗi tải danh sách mã giảm giá:', err.message);
      return [];
    }
  },

  /**
   * Kiểm tra và áp dụng mã giảm giá
   */
  validateCoupon: async (code, subtotal = 0) => {
    const response = await apiClient.get('/coupons/validate', {
      params: { code, subtotal },
    });
    return response.data?.data || response.data || response;
  },
};

export default couponService;
