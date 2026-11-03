import axios from 'axios';

// Lấy địa chỉ API từ biến môi trường Vite (.env), fallback về http://localhost:8080/api
const BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:8080/api';

/**
 * Khởi tạo Axios Instance dành riêng cho Cổng quản trị Admin Bookstore
 */
const apiClient = axios.create({
  baseURL: BASE_URL,
  timeout: 15000,
  headers: {
    'Content-Type': 'application/json',
    Accept: 'application/json',
  },
});

let isRefreshing = false;
let failedQueue = [];

const processQueue = (error, token = null) => {
  failedQueue.forEach((prom) => {
    if (error) {
      prom.reject(error);
    } else {
      prom.resolve(token);
    }
  });
  failedQueue = [];
};

/**
 * Lấy Access Token từ Storage của Admin
 */
export const getAdminAccessToken = () => {
  return localStorage.getItem('access_token') ||
         localStorage.getItem('bookstore_admin_token') ||
         sessionStorage.getItem('access_token') ||
         null;
};

/**
 * Lấy Refresh Token từ Storage của Admin
 */
export const getAdminRefreshToken = () => {
  return localStorage.getItem('refresh_token') ||
         localStorage.getItem('bookstore_admin_refresh_token') ||
         sessionStorage.getItem('refresh_token') ||
         null;
};

/**
 * Lưu Token mới cho Admin
 */
export const setAdminTokens = (accessToken, refreshToken = null) => {
  if (accessToken) {
    localStorage.setItem('access_token', accessToken);
    localStorage.setItem('bookstore_admin_token', accessToken);
  }
  if (refreshToken) {
    localStorage.setItem('refresh_token', refreshToken);
    localStorage.setItem('bookstore_admin_refresh_token', refreshToken);
  }
};

/**
 * Xóa thông tin đăng nhập Admin khi hết hạn phiên
 */
export const clearAdminAuthStorage = () => {
  localStorage.removeItem('access_token');
  localStorage.removeItem('refresh_token');
  localStorage.removeItem('bookstore_admin_token');
  localStorage.removeItem('bookstore_admin_refresh_token');
  localStorage.removeItem('bookstore_admin_user');
  sessionStorage.clear();
};

// ====================================================================
// 1. REQUEST INTERCEPTOR: Tự động đính kèm Bearer Token
// ====================================================================
apiClient.interceptors.request.use(
  (config) => {
    const token = getAdminAccessToken();
    if (token && !config.headers.Authorization) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    const sessionId = sessionStorage.getItem('bookstore_admin_session_id') || 'sess_admin_dashboard';
    if (!config.headers['X-Session-Id']) {
      config.headers['X-Session-Id'] = sessionId;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// ====================================================================
// 2. RESPONSE INTERCEPTOR: Bắt lỗi 401, 403, 500 & Tự động Refresh Token
// ====================================================================
apiClient.interceptors.response.use(
  (response) => response.data,

  async (error) => {
    const originalRequest = error.config;

    if (!error.response) {
      return Promise.reject({
        success: false,
        status: 0,
        message: 'Không thể kết nối đến máy chủ Backend. Vui lòng kiểm tra lại dịch vụ!',
        originalError: error,
      });
    }

    const { status, data } = error.response;

    // A. XỬ LÝ 401: HẾT HẠN PHIÊN ĐĂNG NHẬP ADMIN
    const isAuthEndpoint = originalRequest.url?.includes('/auth/login') ||
                           originalRequest.url?.includes('/auth/refresh-token');

    if (status === 401 && !isAuthEndpoint && !originalRequest._retry) {
      if (isRefreshing) {
        return new Promise((resolve, reject) => {
          failedQueue.push({ resolve, reject });
        })
          .then((token) => {
            originalRequest.headers.Authorization = `Bearer ${token}`;
            return apiClient(originalRequest);
          })
          .catch((err) => Promise.reject(err));
      }

      originalRequest._retry = true;
      isRefreshing = true;

      const refreshToken = getAdminRefreshToken();

      if (!refreshToken) {
        isRefreshing = false;
        clearAdminAuthStorage();
        window.dispatchEvent(new CustomEvent('admin:unauthorized'));
        window.dispatchEvent(new CustomEvent('auth:expired'));
        return Promise.reject({
          success: false,
          status: 401,
          message: data?.message || 'Phiên làm việc quản trị đã kết thúc. Vui lòng đăng nhập lại!',
        });
      }

      try {
        const refreshResponse = await axios.post(`${BASE_URL}/auth/refresh-token`, {
          refreshToken,
        });

        const newAuthData = refreshResponse.data?.data;
        const newAccessToken = newAuthData?.accessToken;
        const newRefreshToken = newAuthData?.refreshToken;

        if (newAccessToken) {
          setAdminTokens(newAccessToken, newRefreshToken);

          apiClient.defaults.headers.common.Authorization = `Bearer ${newAccessToken}`;
          originalRequest.headers.Authorization = `Bearer ${newAccessToken}`;

          processQueue(null, newAccessToken);
          return apiClient(originalRequest);
        } else {
          throw new Error('Không nhận được token mới');
        }
      } catch (refreshErr) {
        processQueue(refreshErr, null);
        clearAdminAuthStorage();
        window.dispatchEvent(new CustomEvent('admin:unauthorized'));
        window.dispatchEvent(new CustomEvent('auth:expired'));
        return Promise.reject({
          success: false,
          status: 401,
          message: 'Phiên làm việc quản trị đã hết hạn. Vui lòng đăng nhập lại!',
        });
      } finally {
        isRefreshing = false;
      }
    }

    // B. XỬ LÝ LỖI 429 (RATE LIMIT), 403 & 500
    let normalizedMessage = data?.message;
    if (status === 429) {
      const retryAfter = error.response.headers?.['retry-after'] || data?.retryAfter || 60;
      normalizedMessage = data?.message || `Hệ thống ghi nhận bạn gửi yêu cầu quá nhanh. Vui lòng thử lại sau ${retryAfter} giây!`;
      sessionStorage.setItem('admin_rate_limit_retry_after', String(retryAfter));
      if (!window.location.pathname.includes('/error/429')) {
        window.location.href = '/admin/error/429';
      }
    } else if (status === 403) {
      const msg = data?.message || '';
      const isIpBanned = msg.includes('khóa') || msg.includes('bảo mật') || msg.includes('IP') || msg.includes('Blacklist') || msg.includes('banned');
      if (isIpBanned) {
        sessionStorage.setItem('admin_banned_ip_message', msg);
        if (!window.location.pathname.includes('/error/403')) {
          window.location.href = '/admin/error/403';
        }
      }
      normalizedMessage = msg || 'Bạn không có quyền hạn Admin/Staff để thực hiện thao tác này!';
    } else if (!normalizedMessage) {
      if (status === 500) {
        normalizedMessage = 'Máy chủ quản trị gặp lỗi xử lý nội bộ. Vui lòng liên hệ bộ phận kỹ thuật!';
      } else {
        normalizedMessage = error.message || 'Lỗi thao tác dữ liệu!';
      }
    }

    return Promise.reject({
      success: false,
      status: status,
      message: normalizedMessage,
      errors: data?.errors || null,
      data: data,
      originalError: error,
    });
  }
);

export default apiClient;
