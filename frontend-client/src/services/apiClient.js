import axios from 'axios';

// Lấy địa chỉ API từ biến môi trường Vite (.env), fallback về http://localhost:8080/api
const BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:8080/api';

/**
 * Khởi tạo Axios Instance chuẩn cho toàn bộ ứng dụng Bookstore
 */
const apiClient = axios.create({
  baseURL: BASE_URL,
  timeout: 15000,
  headers: {
    'Content-Type': 'application/json',
    Accept: 'application/json',
  },
});

// Quản lý trạng thái gọi Refresh Token để tránh gọi nhiều lần đồng thời khi nhiều request 401 cùng lúc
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
 * Helper lấy Access Token từ Storage (ưu tiên localStorage, fallback sessionStorage)
 */
export const getAccessToken = () => {
  return localStorage.getItem('access_token') || sessionStorage.getItem('access_token') || null;
};

/**
 * Helper lấy Refresh Token từ Storage
 */
export const getRefreshToken = () => {
  return localStorage.getItem('refresh_token') || sessionStorage.getItem('refresh_token') || null;
};

/**
 * Helper lưu Access & Refresh Token mới vào Storage
 */
export const setTokens = (accessToken, refreshToken = null) => {
  if (accessToken) {
    if (localStorage.getItem('access_token') || !sessionStorage.getItem('access_token')) {
      localStorage.setItem('access_token', accessToken);
    } else {
      sessionStorage.setItem('access_token', accessToken);
    }
  }
  if (refreshToken) {
    if (localStorage.getItem('refresh_token') || !sessionStorage.getItem('refresh_token')) {
      localStorage.setItem('refresh_token', refreshToken);
    } else {
      sessionStorage.setItem('refresh_token', refreshToken);
    }
  }
};

/**
 * Helper xóa toàn bộ thông tin đăng nhập khi logout hoặc token hết hạn hoàn toàn
 */
export const clearAuthStorage = () => {
  localStorage.removeItem('access_token');
  localStorage.removeItem('refresh_token');
  localStorage.removeItem('user');
  sessionStorage.removeItem('access_token');
  sessionStorage.removeItem('refresh_token');
  sessionStorage.removeItem('user');
};

// ====================================================================
// 1. REQUEST INTERCEPTOR: Tự động đính kèm Bearer Token
// ====================================================================
apiClient.interceptors.request.use(
  (config) => {
    const token = getAccessToken();
    if (token && !config.headers.Authorization) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    // Luôn có Session ID ngay từ request đầu tiên để các lượt xem sách của khách vãng lai
    // được gom chung một phiên (phục vụ gợi ý sách và gắn vào tài khoản khi đăng nhập)
    let sessionId = sessionStorage.getItem('bookstore_session_id');
    if (!sessionId) {
      sessionId = 'sess_' + Date.now() + '_' + Math.random().toString(36).substring(2, 9);
      sessionStorage.setItem('bookstore_session_id', sessionId);
    }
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
  // Khi Backend trả về HTTP Status 2xx (Thành công):
  // Trả về trực tiếp response.data (Đã đóng gói chuẩn ApiResponse: { success, message, data, ... })
  (response) => response.data,

  async (error) => {
    const originalRequest = error.config;

    // Lỗi mất kết nối mạng hoặc Backend chưa bật
    if (!error.response) {
      const networkError = {
        success: false,
        status: 0,
        message: 'Không thể kết nối đến máy chủ. Vui lòng kiểm tra đường truyền mạng hoặc đảm bảo Backend đã chạy!',
        originalError: error,
      };
      return Promise.reject(networkError);
    }

    const { status, data } = error.response;

    // -------------------------------------------------------------
    // A. XỬ LÝ LỖI 401 (UNAUTHORIZED - Hết hạn Access Token)
    // -------------------------------------------------------------
    const isAuthEndpoint = originalRequest.url?.includes('/auth/login') ||
                           originalRequest.url?.includes('/auth/register') ||
                           originalRequest.url?.includes('/auth/refresh-token');

    if (status === 401 && !isAuthEndpoint && !originalRequest._retry) {
      if (isRefreshing) {
        // Nếu đang có tiến trình refresh token chạy, xếp request này vào hàng đợi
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

      const refreshToken = getRefreshToken();

      if (!refreshToken) {
        isRefreshing = false;
        clearAuthStorage();
        // Thông báo cho giao diện hoặc điều hướng về trang đăng nhập
        window.dispatchEvent(new CustomEvent('auth:expired'));
        return Promise.reject({
          success: false,
          status: 401,
          message: data?.message || 'Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại!',
        });
      }

      try {
        // Gọi thẳng axios gốc (không qua instance) để tránh vòng lặp interceptor
        const refreshResponse = await axios.post(`${BASE_URL}/auth/refresh-token`, {
          refreshToken,
        });

        const newAuthData = refreshResponse.data?.data;
        const newAccessToken = newAuthData?.accessToken;
        const newRefreshToken = newAuthData?.refreshToken;

        if (newAccessToken) {
          setTokens(newAccessToken, newRefreshToken);

          // Cập nhật Authorization header mặc định
          apiClient.defaults.headers.common.Authorization = `Bearer ${newAccessToken}`;
          originalRequest.headers.Authorization = `Bearer ${newAccessToken}`;

          // Giải phóng hàng đợi đang chờ token mới
          processQueue(null, newAccessToken);

          // Thực hiện lại request ban đầu với token mới
          return apiClient(originalRequest);
        } else {
          throw new Error('Không nhận được token mới từ phản hồi');
        }
      } catch (refreshError) {
        processQueue(refreshError, null);
        clearAuthStorage();
        window.dispatchEvent(new CustomEvent('auth:expired'));
        return Promise.reject({
          success: false,
          status: 401,
          message: 'Phiên làm việc đã hết hạn. Vui lòng đăng nhập lại!',
        });
      } finally {
        isRefreshing = false;
      }
    }

    // -------------------------------------------------------------
    // B. XỬ LÝ LỖI 429 (RATE LIMIT), 403 (FORBIDDEN) & 500 (INTERNAL SERVER ERROR)
    // -------------------------------------------------------------
    let normalizedMessage = data?.message;
    if (status === 429) {
      const retryAfter = error.response.headers?.['retry-after'] || data?.retryAfter || 60;
      normalizedMessage = data?.message || `Hệ thống ghi nhận bạn thao tác quá nhanh. Vui lòng thử lại sau ${retryAfter} giây!`;

      // Lưu thời gian retry vào session và chuyển hướng ngay sang trang Lỗi 429 chuyên dụng
      sessionStorage.setItem('rate_limit_retry_after', String(retryAfter));
      if (!window.location.pathname.includes('/error/429') && !window.location.pathname.includes('/rate-limit')) {
        window.location.href = '/error/429';
      }
    } else if (status === 403) {
      const isIpBanned = (data?.message && data.message.includes('bị khóa do vi phạm tiêu chuẩn bảo mật'));
      if (isIpBanned) {
        sessionStorage.setItem('banned_ip_message', data.message);
        if (!window.location.pathname.includes('/error/403') && !window.location.pathname.includes('/banned')) {
          window.location.href = '/error/403';
        }
      }
      normalizedMessage = data?.message || 'Bạn không có quyền hạn truy cập vào tài nguyên này!';
    } else if (!normalizedMessage) {
      if (status === 500) {
        normalizedMessage = 'Hệ thống máy chủ gặp lỗi nội bộ. Vui lòng thử lại sau!';
      } else {
        normalizedMessage = error.message || 'Đã xảy ra lỗi không xác định!';
      }
    }

    const formattedError = {
      success: false,
      status: status,
      message: normalizedMessage,
      errors: data?.errors || null,
      data: data,
      originalError: error,
    };

    return Promise.reject(formattedError);
  }
);

export default apiClient;
