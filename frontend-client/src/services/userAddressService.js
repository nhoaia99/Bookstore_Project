import apiClient, { getAccessToken } from './apiClient';

export const userAddressService = {
  /**
   * Lấy danh sách địa chỉ nhận hàng của người dùng
   */
  getAddresses: async () => {
    if (!getAccessToken()) return [];
    try {
      const response = await apiClient.get('/user-addresses');
      const data = response.data?.data || response.data || response;
      return Array.isArray(data) ? data : [];
    } catch (err) {
      console.warn('[userAddressService] Lỗi tải sổ địa chỉ:', err.message);
      return [];
    }
  },

  /**
   * Thêm mới địa chỉ nhận hàng
   */
  addAddress: async (addressData) => {
    const response = await apiClient.post('/user-addresses', addressData);
    return response.data?.data || response.data || response;
  },

  /**
   * Cập nhật địa chỉ nhận hàng
   */
  updateAddress: async (id, addressData) => {
    const response = await apiClient.put(`/user-addresses/${id}`, addressData);
    return response.data?.data || response.data || response;
  },

  /**
   * Đặt địa chỉ làm mặc định
   */
  setDefaultAddress: async (id) => {
    const response = await apiClient.patch(`/user-addresses/${id}/default`);
    return response.data?.data || response.data || response;
  },

  /**
   * Xóa địa chỉ nhận hàng
   */
  deleteAddress: async (id) => {
    const response = await apiClient.delete(`/user-addresses/${id}`);
    return response.data?.data || response.data || response;
  },
};

export default userAddressService;
