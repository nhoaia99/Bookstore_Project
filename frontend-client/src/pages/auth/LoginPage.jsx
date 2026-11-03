import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  BookOpen,
  Lock,
  Mail,
  Eye,
  EyeOff,
  ArrowRight,
  ShieldCheck,
  Sparkles,
  AlertCircle
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import authService from '../../services/authService';

export default function LoginPage() {
  const navigate = useNavigate();
  const { login } = useAuth();

  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [isForgotOpen, setIsForgotOpen] = useState(false);
  const [forgotEmail, setForgotEmail] = useState('');
  const [forgotSuccess, setForgotSuccess] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (!identifier.trim() || !password.trim()) {
      setError('Vui lòng nhập đầy đủ Email/Số điện thoại và mật khẩu.');
      return;
    }

    setIsLoading(true);
    try {
      const { user, accessToken } = await authService.login(identifier.trim(), password, rememberMe);
      login(user, accessToken, rememberMe);
      navigate('/');
    } catch (err) {
      setError(err.message || 'Email hoặc mật khẩu không chính xác.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto px-4 py-12 font-sans">
      <div className="bg-white rounded-3xl border border-slate-200/80 shadow-sm overflow-hidden grid grid-cols-1 md:grid-cols-12">
        {/* ================= CỘT TRÁI: BANNER MINH HỌA (5/12) ================= */}
        <div className="md:col-span-5 bg-gradient-to-br from-sky-700 via-sky-600 to-indigo-800 text-white p-8 flex flex-col justify-between">
          <div className="space-y-4">
            <Link to="/" className="inline-flex items-center gap-2">
              <div className="w-9 h-9 rounded-xl bg-white/20 backdrop-blur-md flex items-center justify-center text-white">
                <BookOpen className="w-5 h-5" />
              </div>
              <span className="text-xl font-black">
                Book<span className="text-amber-300">Store</span>
              </span>
            </Link>

            <div className="pt-6 space-y-2">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/15 text-amber-300 text-xs font-bold">
                <Sparkles className="w-3.5 h-3.5" /> Đặc quyền thành viên
              </span>
              <h2 className="text-2xl font-black leading-tight">
                Mở Cánh Cửa Tri Thức Cùng BookStore
              </h2>
              <p className="text-xs text-slate-200 leading-relaxed">
                Đăng nhập ngay để quản lý đơn hàng, lưu danh sách sách yêu thích và nhận thông báo các đợt Flash Sale sớm nhất!
              </p>
            </div>
          </div>

          <div className="pt-8 text-[11px] text-slate-300 space-y-2 border-t border-white/10">
            <p className="flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-emerald-400" />
              Bảo mật tài khoản 2 lớp
            </p>
            <p className="flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-amber-300" />
              Tích lũy điểm thưởng đổi voucher giảm giá
            </p>
          </div>
        </div>

        {/* ================= CỘT PHẢI: FORM ĐĂNG NHẬP (7/12) ================= */}
        <div className="md:col-span-7 p-8 sm:p-10 flex flex-col justify-center space-y-6">
          <div>
            <h1 className="text-2xl font-black text-slate-900 tracking-tight">
              Đăng Nhập Tài Khoản
            </h1>
            <p className="text-xs text-slate-500 mt-1">
              Nhập email hoặc số điện thoại đã đăng ký của bạn
            </p>
          </div>

          {error && (
            <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-semibold flex items-center gap-2">
              <AlertCircle className="w-4 h-4 flex-shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4 text-xs">
            {/* Input Email / SĐT */}
            <div>
              <label className="block font-bold text-slate-700 mb-1.5">
                Email hoặc Số điện thoại *
              </label>
              <div className="relative flex items-center">
                <Mail className="w-4 h-4 text-slate-400 absolute left-3.5" />
                <input
                  type="text"
                  required
                  value={identifier}
                  onChange={(e) => setIdentifier(e.target.value)}
                  placeholder="name@example.com hoặc 0901234567"
                  className="w-full pl-10 pr-3.5 py-3 border border-slate-200 rounded-xl focus:border-sky-500 outline-none font-semibold text-slate-800 transition-colors"
                />
              </div>
            </div>

            {/* Input Password */}
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="block font-bold text-slate-700">Mật khẩu *</label>
                <button
                  type="button"
                  onClick={() => {
                    setForgotEmail(identifier);
                    setForgotSuccess('');
                    setIsForgotOpen(true);
                  }}
                  className="text-[11px] text-sky-600 hover:underline font-semibold cursor-pointer"
                >
                  Quên mật khẩu?
                </button>
              </div>
              <div className="relative flex items-center">
                <Lock className="w-4 h-4 text-slate-400 absolute left-3.5" />
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full pl-10 pr-10 py-3 border border-slate-200 rounded-xl focus:border-sky-500 outline-none font-semibold text-slate-800 transition-colors"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3.5 text-slate-400 hover:text-slate-600 cursor-pointer"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            {/* Checkbox Ghi nhớ đăng nhập */}
            <div className="flex items-center gap-2 pt-1">
              <input
                type="checkbox"
                id="rememberMeCheckbox"
                checked={rememberMe}
                onChange={(e) => setRememberMe(e.target.checked)}
                className="accent-sky-600 rounded cursor-pointer"
              />
              <label htmlFor="rememberMeCheckbox" className="text-slate-600 cursor-pointer font-medium select-none">
                Ghi nhớ đăng nhập trên thiết bị này
              </label>
            </div>

            {/* Nút Đăng nhập */}
            <button
              type="submit"
              disabled={isLoading}
              className="w-full py-3.5 bg-sky-600 hover:bg-sky-700 text-white font-extrabold text-sm rounded-xl transition-all shadow-md shadow-sky-600/20 flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60 hover:scale-[1.01]"
            >
              {isLoading ? (
                <span className="flex items-center gap-2">
                  <span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></span>
                  Đang đăng nhập...
                </span>
              ) : (
                <>
                  <span>Đăng Nhập</span>
                  <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>
          </form>

          {/* Chuyển sang Đăng ký */}
          <div className="pt-4 border-t border-slate-100 text-center text-xs text-slate-500">
            Bạn chưa có tài khoản BookStore?{' '}
            <Link to="/register" className="font-extrabold text-sky-600 hover:underline">
              Đăng ký tài khoản mới &rarr;
            </Link>
          </div>
        </div>
      </div>

      {/* Modal Khôi phục mật khẩu giữa màn hình */}
      {isForgotOpen && (
        <div
          className="fixed inset-0 z-[9999] flex items-center justify-center p-4 bg-slate-900/65 backdrop-blur-sm animate-in fade-in duration-200"
          onClick={() => setIsForgotOpen(false)}
        >
          <div
            className="w-full max-w-md bg-white rounded-3xl shadow-2xl border border-slate-100 p-6 space-y-4 text-xs"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <h3 className="text-base font-black text-slate-900">Khôi Phục Mật Khẩu</h3>
              <button
                type="button"
                onClick={() => setIsForgotOpen(false)}
                className="text-slate-400 hover:text-slate-600 font-bold cursor-pointer"
              >
                ✕
              </button>
            </div>
            <p className="text-slate-500 leading-relaxed">
              Nhập địa chỉ email đã đăng ký tài khoản của bạn hoặc liên hệ CSKH <strong>1900 6868</strong> để được hỗ trợ đặt lại mật khẩu.
            </p>
            {forgotSuccess ? (
              <div className="p-3.5 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-700 font-semibold">
                {forgotSuccess}
              </div>
            ) : (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  setForgotSuccess(
                    `Yêu cầu khôi phục mật khẩu cho "${forgotEmail}" đã được ghi nhận. Vui lòng kiểm tra hộp thư hoặc liên hệ Hotline 1900 6868.`
                  );
                }}
                className="space-y-3"
              >
                <input
                  type="email"
                  required
                  value={forgotEmail}
                  onChange={(e) => setForgotEmail(e.target.value)}
                  placeholder="Nhập email tài khoản của bạn..."
                  className="w-full px-3.5 py-2.5 border border-slate-200 rounded-xl focus:border-sky-500 outline-none font-semibold"
                />
                <div className="flex justify-end gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => setIsForgotOpen(false)}
                    className="px-4 py-2 rounded-xl border border-slate-200 text-slate-600 font-bold cursor-pointer"
                  >
                    Đóng
                  </button>
                  <button
                    type="submit"
                    className="px-4 py-2 rounded-xl bg-sky-600 hover:bg-sky-700 text-white font-bold cursor-pointer"
                  >
                    Gửi Yêu Cầu
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
