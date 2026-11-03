import React from 'react';
import { NavLink, Outlet, useNavigate, Link } from 'react-router-dom';
import {
  User,
  MapPin,
  Package,
  Heart,
  LogOut,
  ShieldCheck,
  ChevronRight,
  Sparkles,
  KeyRound,
  Lock,
  ArrowRight
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export default function CustomerLayout() {
  const navigate = useNavigate();
  const { user, isAuthenticated, logout, openAuthModal, openPasswordModal } = useAuth();

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  // CHẶN TRUY CẬP KHI CHƯA ĐĂNG NHẬP (Không hiển thị dữ liệu mẫu hay cho phép xem trang cá nhân)
  if (!isAuthenticated || !user) {
    return (
      <div className="max-w-xl mx-auto px-4 py-16 font-sans">
        <div className="bg-white p-8 sm:p-10 rounded-3xl border border-slate-200/80 shadow-sm text-center space-y-5">
          <div className="w-16 h-16 rounded-2xl bg-sky-50 text-sky-600 flex items-center justify-center mx-auto shadow-xs">
            <Lock className="w-8 h-8" />
          </div>
          <div className="space-y-2">
            <h1 className="text-xl sm:text-2xl font-black text-slate-900">
              Yêu Cầu Đăng Nhập Tài Khoản
            </h1>
            <p className="text-xs sm:text-sm text-slate-500 leading-relaxed max-w-md mx-auto">
              Trang quản lý cá nhân, danh sách sách yêu thích, lịch sử đơn hàng và sổ địa chỉ chỉ dành cho thành viên đã đăng nhập.
            </p>
          </div>
          <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-2">
            <button
              type="button"
              onClick={() => openAuthModal('login')}
              className="w-full sm:w-auto px-6 py-3 bg-sky-600 hover:bg-sky-700 text-white font-extrabold text-xs rounded-xl shadow-md shadow-sky-600/20 transition-all flex items-center justify-center gap-2 cursor-pointer"
            >
              <span>Đăng Nhập Ngay</span>
              <ArrowRight className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => openAuthModal('register')}
              className="w-full sm:w-auto px-6 py-3 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs rounded-xl transition-colors cursor-pointer"
            >
              Đăng Ký Tài Khoản
            </button>
          </div>
          <div className="pt-2">
            <Link to="/" className="text-xs font-bold text-sky-600 hover:underline">
              &larr; Quay về trang chủ BookStore
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const navItems = [
    {
      to: '/account/profile',
      label: 'Hồ sơ cá nhân',
      icon: <User className="w-4 h-4" />,
    },
    {
      to: '/account/addresses',
      label: 'Sổ địa chỉ nhận hàng',
      icon: <MapPin className="w-4 h-4" />,
    },
    {
      to: '/account/orders',
      label: 'Đơn hàng của tôi',
      icon: <Package className="w-4 h-4" />,
    },
    {
      to: '/account/wishlist',
      label: 'Sách yêu thích',
      icon: <Heart className="w-4 h-4" />,
    },
  ];

  return (
    <div className="max-w-7xl mx-auto px-4 py-8 font-sans">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* ================= SIDEBAR TÀI KHOẢN (3/12) ================= */}
        <aside className="lg:col-span-3 space-y-4">
          {/* Card thông tin tóm tắt người dùng thật từ DB */}
          <div className="bg-white p-5 rounded-3xl border border-slate-200/80 shadow-sm flex items-center gap-3.5">
            <div className="w-13 h-13 rounded-2xl bg-gradient-to-tr from-sky-500 to-indigo-600 text-white flex items-center justify-center font-black text-xl shadow-md shadow-sky-500/20 flex-shrink-0">
              {user.fullName ? user.fullName.charAt(0).toUpperCase() : 'U'}
            </div>
            <div className="min-w-0">
              <span className="text-[11px] font-bold text-sky-600 flex items-center gap-1">
                <Sparkles className="w-3 h-3 text-amber-500" />
                Thành viên BookStore
              </span>
              <h3 className="text-sm font-extrabold text-slate-800 truncate">
                {user.fullName}
              </h3>
              <p className="text-[11px] text-slate-400 truncate">
                {user.email}
              </p>
            </div>
          </div>

          {/* Menu điều hướng */}
          <nav className="bg-white rounded-3xl border border-slate-200/80 shadow-sm p-3 space-y-1">
            {navItems.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                className={({ isActive }) =>
                  `flex items-center justify-between px-4 py-3 rounded-2xl text-xs font-bold transition-all cursor-pointer ${
                    isActive
                      ? 'bg-sky-50 text-sky-600 shadow-sm'
                      : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                  }`
                }
              >
                <div className="flex items-center gap-3">
                  {item.icon}
                  <span>{item.label}</span>
                </div>
                <ChevronRight className="w-3.5 h-3.5 opacity-60" />
              </NavLink>
            ))}

            <div className="pt-2 border-t border-slate-100 mt-2 space-y-1">
              <button
                type="button"
                onClick={openPasswordModal}
                className="w-full flex items-center justify-between px-4 py-3 rounded-2xl text-xs font-bold text-slate-600 hover:bg-slate-50 hover:text-slate-900 transition-all cursor-pointer"
              >
                <div className="flex items-center gap-3">
                  <KeyRound className="w-4 h-4" />
                  <span>Đổi mật khẩu</span>
                </div>
              </button>
              <button
                type="button"
                onClick={handleLogout}
                className="w-full flex items-center gap-3 px-4 py-3 rounded-2xl text-xs font-bold text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer"
              >
                <LogOut className="w-4 h-4" />
                <span>Đăng xuất tài khoản</span>
              </button>
            </div>
          </nav>

          {/* Box bảo chứng an toàn */}
          <div className="p-4 rounded-2xl bg-slate-100/70 border border-slate-200/60 text-[11px] text-slate-500 space-y-1">
            <span className="font-bold text-slate-700 flex items-center gap-1.5">
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
              Trung tâm bảo mật tài khoản
            </span>
            <p className="text-slate-400 leading-relaxed">
              Thông tin cá nhân & lịch sử giao dịch của bạn được mã hóa an toàn theo chuẩn SSL.
            </p>
          </div>
        </aside>

        {/* ================= NỘI DUNG CHÍNH (9/12) ================= */}
        <main className="lg:col-span-9 min-h-[500px]">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
