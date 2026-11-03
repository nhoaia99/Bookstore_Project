import apiClient, { setAdminTokens, clearAdminAuthStorage, getAdminAccessToken } from './apiClient';

export const adminAuthService = {
  /**
   * Đăng nhập cổng quản trị Admin / Staff
   * @param {string} email
   * @param {string} password
   */
  login: async (email, password) => {
    const response = await apiClient.post('/auth/login', { email, password });
    const authData = response.data || response;
    const { accessToken, refreshToken, user } = authData;

    // Kiểm tra xem tài khoản có quyền Admin/Staff không
    if (user?.role !== 'admin' && user?.role !== 'staff') {
      throw new Error('Tài khoản của bạn không có quyền truy cập vào cổng quản trị Admin!');
    }

    if (accessToken) {
      setAdminTokens(accessToken, refreshToken);
      localStorage.setItem('bookstore_admin_user', JSON.stringify(user));
    }

    return { user, accessToken, refreshToken };
  },

  /**
   * Đăng xuất quản trị (Gửi yêu cầu tới backend ghi log tracking và hủy phiên)
   */
  logout: async () => {
    try {
      await apiClient.post('/auth/logout');
    } catch {
      // Bỏ qua lỗi kết nối khi đăng xuất
    } finally {
      clearAdminAuthStorage();
    }
  },

  /**
   * Lấy User Admin hiện tại
   */
  getCurrentAdminUser: () => {
    try {
      const saved = localStorage.getItem('bookstore_admin_user');
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  },

  /**
   * Kiểm tra xem Admin đã đăng nhập chưa (Token hợp lệ dạng JWT 3 phần)
   */
  isAuthenticated: () => {
    const token = getAdminAccessToken();
    return typeof token === 'string' && token.split('.').length === 3;
  },

  /**
   * Đổi mật khẩu tài khoản Admin / Staff hiện tại
   * @param {{ currentPassword: string, newPassword: string, confirmPassword: string }} data
   */
  changePassword: async (data) => {
    const response = await apiClient.post('/auth/change-password', data);
    return response.data || response;
  },
};

export default adminAuthService;
