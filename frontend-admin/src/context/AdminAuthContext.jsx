import React, { createContext, useContext, useState, useEffect } from 'react';
import adminAuthService from '../services/adminAuthService';

const AdminAuthContext = createContext(null);

export function AdminAuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    if (!adminAuthService.isAuthenticated()) {
      adminAuthService.logout();
      return null;
    }
    return adminAuthService.getCurrentAdminUser() || null;
  });

  const [isAuthenticated, setIsAuthenticated] = useState(() => {
    return adminAuthService.isAuthenticated() && !!adminAuthService.getCurrentAdminUser();
  });

  useEffect(() => {
    const handleAuthExpired = () => {
      logout();
    };
    window.addEventListener('auth:expired', handleAuthExpired);
    return () => window.removeEventListener('auth:expired', handleAuthExpired);
  }, []);

  const login = async (email, password) => {
    try {
      const { user: realUser } = await adminAuthService.login(email, password);
      setUser(realUser);
      setIsAuthenticated(true);
      return { success: true, user: realUser };
    } catch (err) {
      console.warn('[AdminAuthContext] Backend API login failed:', err.message);
      throw err;
    }
  };

  const logout = async () => {
    try {
      await adminAuthService.logout();
    } catch {
      // ignore
    }
    setUser(null);
    setIsAuthenticated(false);
  };

  const switchRole = (newRole) => {
    setUser((prev) => (prev ? { ...prev, role: newRole } : null));
  };

  const hasRole = (allowedRoles = []) => {
    if (!user) return false;
    if (allowedRoles.length === 0) return true;
    return allowedRoles.includes(user.role);
  };

  return (
    <AdminAuthContext.Provider
      value={{
        user,
        isAuthenticated,
        login,
        logout,
        switchRole,
        hasRole,
      }}
    >
      {children}
    </AdminAuthContext.Provider>
  );
}

export function useAdminAuth() {
  const context = useContext(AdminAuthContext);
  if (!context) {
    throw new Error('useAdminAuth must be used within an AdminAuthProvider');
  }
  return context;
}
