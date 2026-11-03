import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { getAccessToken, clearAuthStorage } from '../services/apiClient';
import authService from '../services/authService';

const AuthContext = createContext();

const isValidJwtFormat = (token) => {
  return typeof token === 'string' && token.split('.').length === 3;
};

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    try {
      const token = getAccessToken();
      if (!isValidJwtFormat(token)) {
        clearAuthStorage();
        localStorage.removeItem('cart_items');
        localStorage.removeItem('applied_coupon');
        localStorage.removeItem('last_order');
        return null;
      }
      const savedUser = localStorage.getItem('user') || sessionStorage.getItem('user');
      return savedUser ? JSON.parse(savedUser) : null;
    } catch {
      clearAuthStorage();
      return null;
    }
  });

  // Quản lý Modal Popup đăng nhập/đăng ký không reload trang
  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);
  const [authModalTab, setAuthModalTab] = useState('login'); // 'login' | 'register'

  // Quản lý Modal Đổi mật khẩu hiển thị giữa màn hình
  const [isPasswordModalOpen, setIsPasswordModalOpen] = useState(false);

  const openAuthModal = useCallback((tab = 'login') => {
    setAuthModalTab(tab);
    setIsAuthModalOpen(true);
  }, []);

  const closeAuthModal = useCallback(() => {
    setIsAuthModalOpen(false);
  }, []);

  const openPasswordModal = useCallback(() => {
    setIsPasswordModalOpen(true);
  }, []);

  const closePasswordModal = useCallback(() => {
    setIsPasswordModalOpen(false);
  }, []);

  const logout = useCallback(async () => {
    try {
      await authService.logout();
    } catch {
      // ignore
    }
    setUser(null);
    setIsPasswordModalOpen(false);
    clearAuthStorage();
    localStorage.removeItem('cart_items');
    localStorage.removeItem('applied_coupon');
    localStorage.removeItem('last_order');
  }, []);

  // Lắng nghe sự kiện token hết hạn từ apiClient
  useEffect(() => {
    const handleAuthExpired = () => {
      logout();
      openAuthModal('login');
    };
    window.addEventListener('auth:expired', handleAuthExpired);
    return () => window.removeEventListener('auth:expired', handleAuthExpired);
  }, [logout, openAuthModal]);

  // Xác thực lại token với máy chủ khi tải trang để xóa các phiên giả lập / hết hạn
  useEffect(() => {
    const token = getAccessToken();
    if (!isValidJwtFormat(token)) {
      if (user) logout();
      return;
    }

    let cancelled = false;
    authService
      .getMe()
      .then((me) => {
        if (!cancelled && me) {
          const fullName = me.fullName || me.full_name || user?.fullName || '';
          const email = me.email || user?.email || '';
          const phone = me.phone || user?.phone || '';
          const normalized = { ...user, ...me, fullName, email, phone };
          setUser(normalized);
          if (localStorage.getItem('access_token')) {
            localStorage.setItem('user', JSON.stringify(normalized));
          } else if (sessionStorage.getItem('access_token')) {
            sessionStorage.setItem('user', JSON.stringify(normalized));
          }
        }
      })
      .catch((err) => {
        if (!cancelled && (err?.status === 401 || err?.status === 403)) {
          logout();
        }
      });

    return () => {
      cancelled = true;
    };
  }, []);

  const login = (userData, token, rememberMe = true) => {
    setUser(userData);
    if (rememberMe) {
      localStorage.setItem('user', JSON.stringify(userData));
      if (token) localStorage.setItem('access_token', token);
    } else {
      if (localStorage.getItem('access_token')) {
        localStorage.setItem('user', JSON.stringify(userData));
      } else {
        sessionStorage.setItem('user', JSON.stringify(userData));
        if (token) sessionStorage.setItem('access_token', token);
      }
    }
  };

  const isAuthenticated = !!user && isValidJwtFormat(getAccessToken());

  return (
    <AuthContext.Provider
      value={{
        user: isAuthenticated ? user : null,
        isAuthenticated,
        isAuthModalOpen,
        authModalTab,
        setAuthModalTab,
        openAuthModal,
        closeAuthModal,
        isPasswordModalOpen,
        openPasswordModal,
        closePasswordModal,
        login,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
