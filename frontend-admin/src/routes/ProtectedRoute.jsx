import React from 'react';
import { Navigate, useLocation, Outlet } from 'react-router-dom';
import { useAdminAuth } from '../context/AdminAuthContext';
import { ShieldAlert, ArrowLeft } from 'lucide-react';

export default function ProtectedRoute({ allowedRoles = ['admin', 'staff'] }) {
  const { user, isAuthenticated, hasRole } = useAdminAuth();
  const location = useLocation();

  // 1. Nếu chưa đăng nhập -> Chuyển hướng sang trang Login Admin
  if (!isAuthenticated || !user) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  // 2. Nếu đã đăng nhập nhưng không đủ quyền hạn (Role check)
  if (!hasRole(allowedRoles)) {
    return (
      <div className="min-h-[70vh] flex flex-col items-center justify-center text-center p-6 font-sans">
        <div className="w-16 h-16 rounded-2xl bg-rose-100 text-rose-600 flex items-center justify-center mb-4 shadow-sm">
          <ShieldAlert className="w-8 h-8" />
        </div>
        <h2 className="text-xl font-black text-slate-800 mb-1">Quyền Truy Cập Bị Từ Chối (403)</h2>
        <p className="text-xs text-slate-500 max-w-md mb-6 leading-relaxed">
          Tài khoản hiện tại của bạn mang vai trò <strong className="uppercase text-slate-700">{user.role}</strong> không có thẩm quyền truy cập tính năng này. Vui lòng liên hệ Quản trị viên cấp cao (Admin) để được phân quyền.
        </p>
        <button
          type="button"
          onClick={() => window.history.back()}
          className="px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs flex items-center gap-2 transition-colors cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Quay lại trang trước</span>
        </button>
      </div>
    );
  }

  // 3. Đầy đủ quyền hợp lệ -> Render trang
  return <Outlet />;
}
