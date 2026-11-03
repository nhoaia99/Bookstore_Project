import apiClient, { setTokens, clearAuthStorage, getAccessToken } from './apiClient';

export const authService = {
  /**
   * Đăng nhập tài khoản khách hàng hoặc admin
   * @param {string} email
   * @param {string} password
   * @param {boolean} rememberMe
   */
  login: async (email, password, rememberMe = true) => {
    const response = await apiClient.post('/auth/login', {
      email,
      password,
    });

    // Backend trả về: { success: true, message: "...", data: { accessToken, refreshToken, user: {...} } }
    const authData = response.data || response;
    const { accessToken, refreshToken, user } = authData;

    if (accessToken) {
      setTokens(accessToken, refreshToken);
      const storage = rememberMe ? localStorage : sessionStorage;
      storage.setItem('user', JSON.stringify(user));
    }

    return { user, accessToken, refreshToken };
  },

  /**
   * Đăng ký tài khoản khách hàng mới
   * @param {Object} registerData { fullName, email, phone, password }
   */
  register: async (registerData) => {
    const response = await apiClient.post('/auth/register', registerData);
    return response.data || response;
  },

  /**
   * Đăng xuất hệ thống (Gọi API backend ghi log tracking và hủy phiên)
   */
  logout: async () => {
    try {
      await apiClient.post('/auth/logout');
    } catch {
      // Bỏ qua lỗi mạng hoặc token hết hạn khi đăng xuất
    } finally {
      clearAuthStorage();
    }
  },

  /**
   * Lấy thông tin user hiện tại từ Storage
   */
  getCurrentUser: () => {
    try {
      const user = localStorage.getItem('user') || sessionStorage.getItem('user');
      return user ? JSON.parse(user) : null;
    } catch {
      return null;
    }
  },

  /**
   * Kiểm tra xem đã đăng nhập chưa
   */
  isAuthenticated: () => {
    return !!getAccessToken();
  },

  /**
   * Lấy thông tin người dùng hiện tại từ Backend
   */
  getMe: async () => {
    const response = await apiClient.get('/auth/me');
    return response.data || response;
  },

  /**
   * Cập nhật thông tin hồ sơ cá nhân
   */
  updateProfile: async (data) => {
    const response = await apiClient.put('/auth/profile', data);
    return response.data || response;
  },

  /**
   * Đổi mật khẩu người dùng
   */
  changePassword: async (data) => {
    const response = await apiClient.post('/auth/change-password', data);
    return response.data || response;
  },
};

export default authService;
