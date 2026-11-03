import React, { useState, useEffect } from 'react';
import {
  X,
  Mail,
  Lock,
  User,
  Phone,
  Eye,
  EyeOff,
  ArrowRight,
  CheckCircle2,
  AlertCircle,
  BookOpen
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import authService from '../../services/authService';

export default function AuthModal() {
  const { isAuthModalOpen, closeAuthModal, authModalTab, setAuthModalTab, login } = useAuth();

  // Tab State: 'login' | 'register'
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  // Login Form State
  const [loginIdentifier, setLoginIdentifier] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [rememberMe, setRememberMe] = useState(true);
  const [loginError, setLoginError] = useState('');
  const [isLoggingIn, setIsLoggingIn] = useState(false);
  const [forgotNotice, setForgotNotice] = useState('');

  // Register Form State
  const [regFormData, setRegFormData] = useState({
    fullName: '',
    email: '',
    phone: '',
    password: '',
    confirmPassword: '',
    agreeTerms: true,
  });
  const [regErrors, setRegErrors] = useState({});
  const [isRegistering, setIsRegistering] = useState(false);

  // Reset form khi modal mở/đóng
  useEffect(() => {
    if (isAuthModalOpen) {
      setLoginError('');
      setRegErrors({});
      setShowPassword(false);
      setShowConfirmPassword(false);
    }
  }, [isAuthModalOpen, authModalTab]);

  if (!isAuthModalOpen) return null;

  // XỬ LÝ ĐĂNG NHẬP
  const handleLoginSubmit = async (e) => {
    e.preventDefault();
    setLoginError('');

    if (!loginIdentifier.trim() || !loginPassword.trim()) {
      setLoginError('Vui lòng nhập đầy đủ Email/SĐT và mật khẩu.');
      return;
    }

    setIsLoggingIn(true);
    try {
      const { user, accessToken } = await authService.login(loginIdentifier, loginPassword, rememberMe);
      login(user, accessToken, rememberMe);
      setIsLoggingIn(false);
      closeAuthModal();
    } catch (err) {
      setIsLoggingIn(false);
      setLoginError(err.message || 'Email hoặc mật khẩu không chính xác.');
    }
  };

  // VALIDATE ĐĂNG KÝ
  const validateRegister = () => {
    const errs = {};
    if (!regFormData.fullName.trim()) {
      errs.fullName = 'Họ và tên không được để trống.';
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!regFormData.email.trim()) {
      errs.email = 'Email không được để trống.';
    } else if (!emailRegex.test(regFormData.email.trim())) {
      errs.email = 'Email không đúng định dạng.';
    }

    const phoneRegex = /^(0|\+84)[3|5|7|8|9][0-9]{8}$/;
    if (!regFormData.phone.trim()) {
      errs.phone = 'Số điện thoại không được để trống.';
    } else if (!phoneRegex.test(regFormData.phone.trim())) {
      errs.phone = 'Số điện thoại không hợp lệ (10 chữ số).';
    }

    if (!regFormData.password) {
      errs.password = 'Mật khẩu không được để trống.';
    } else if (regFormData.password.length < 6) {
      errs.password = 'Mật khẩu phải có tối thiểu 6 ký tự.';
    }

    if (regFormData.password !== regFormData.confirmPassword) {
      errs.confirmPassword = 'Mật khẩu nhập lại không trùng khớp.';
    }

    if (!regFormData.agreeTerms) {
      errs.agreeTerms = 'Bạn cần đồng ý với Điều khoản sử dụng.';
    }

    setRegErrors(errs);
    return Object.keys(errs).length === 0;
  };

  // XỬ LÝ ĐĂNG KÝ
  const handleRegisterSubmit = async (e) => {
    e.preventDefault();
    if (!validateRegister()) return;

    setIsRegistering(true);
    try {
      await authService.register({
        fullName: regFormData.fullName.trim(),
        email: regFormData.email.trim(),
        phone: regFormData.phone.trim(),
        password: regFormData.password,
      });

      // Đăng nhập tự động sau khi đăng ký
      const { user, accessToken } = await authService.login(regFormData.email.trim(), regFormData.password, true);
      login(user, accessToken, true);
      setIsRegistering(false);
      closeAuthModal();
    } catch (err) {
      setIsRegistering(false);
      setRegErrors(prev => ({ ...prev, email: err.message || 'Đăng ký không thành công. Email/SĐT có thể đã tồn tại!' }));
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-in fade-in duration-200">
      <div
        className="relative bg-white w-full max-w-md rounded-3xl shadow-2xl border border-slate-100 overflow-hidden animate-in zoom-in-95 duration-200 font-sans"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Nút đóng (X) */}
        <button
          type="button"
          onClick={closeAuthModal}
          className="absolute top-4 right-4 z-10 p-2 rounded-full text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Header Logo */}
        <div className="pt-6 pb-2 text-center">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-sky-600 to-indigo-600 flex items-center justify-center text-white mx-auto shadow-md shadow-sky-500/20 mb-2">
            <BookOpen className="w-5 h-5" />
          </div>
          <h3 className="text-xl font-black text-slate-900 tracking-tight">
            Book<span className="text-sky-600">Store</span>
          </h3>
        </div>

        {/* Hai Tab: ĐĂNG NHẬP / ĐĂNG KÝ */}
        <div className="flex border-b border-slate-100 px-6 text-xs font-extrabold">
          <button
            type="button"
            onClick={() => setAuthModalTab('login')}
            className={`flex-1 py-3 border-b-2 transition-all cursor-pointer ${
              authModalTab === 'login'
                ? 'border-sky-600 text-sky-600'
                : 'border-transparent text-slate-400 hover:text-slate-600'
            }`}
          >
            ĐĂNG NHẬP
          </button>
          <button
            type="button"
            onClick={() => setAuthModalTab('register')}
            className={`flex-1 py-3 border-b-2 transition-all cursor-pointer ${
              authModalTab === 'register'
                ? 'border-sky-600 text-sky-600'
                : 'border-transparent text-slate-400 hover:text-slate-600'
            }`}
          >
            ĐĂNG KÝ
          </button>
        </div>

        {/* NỘI DUNG TỪNG TAB */}
        <div className="p-6">
          {/* ================= TAB 1: ĐĂNG NHẬP ================= */}
          {authModalTab === 'login' ? (
            <form onSubmit={handleLoginSubmit} className="space-y-4 text-xs">
              {loginError && (
                <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 font-semibold flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 flex-shrink-0" />
                  <span>{loginError}</span>
                </div>
              )}

              {/* Email / SĐT */}
              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  Email hoặc Số điện thoại *
                </label>
                <div className="relative flex items-center">
                  <Mail className="w-4 h-4 text-slate-400 absolute left-3.5" />
                  <input
                    type="text"
                    required
                    value={loginIdentifier}
                    onChange={(e) => setLoginIdentifier(e.target.value)}
                    placeholder="name@example.com hoặc 0901234567"
                    className="w-full pl-10 pr-3.5 py-2.5 border border-slate-200 rounded-xl focus:border-sky-500 outline-none font-semibold text-slate-800"
                  />
                </div>
              </div>

              {/* Mật khẩu */}
              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="block font-bold text-slate-700">Mật khẩu *</label>
                  <button
                    type="button"
                    onClick={() => {
                      setForgotNotice(
                        'Để đặt lại mật khẩu, vui lòng đăng nhập và chọn "Đổi mật khẩu" trong menu tài khoản hoặc liên hệ Hotline 1900 6868.'
                      );
                    }}
                    className="text-[11px] text-sky-600 hover:underline font-semibold cursor-pointer"
                  >
                    Quên mật khẩu?
                  </button>
                </div>
                {forgotNotice && (
                  <div className="mb-2 p-2.5 rounded-xl bg-sky-50 border border-sky-200 text-sky-800 text-[11px] font-medium">
                    {forgotNotice}
                  </div>
                )}
                <div className="relative flex items-center">
                  <Lock className="w-4 h-4 text-slate-400 absolute left-3.5" />
                  <input
                    type={showPassword ? 'text' : 'password'}
                    required
                    value={loginPassword}
                    onChange={(e) => setLoginPassword(e.target.value)}
                    placeholder="••••••••"
                    className="w-full pl-10 pr-10 py-2.5 border border-slate-200 rounded-xl focus:border-sky-500 outline-none font-semibold text-slate-800"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3 text-slate-400 hover:text-slate-600 cursor-pointer"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              {/* Ghi nhớ đăng nhập */}
              <div className="flex items-center gap-2 pt-1">
                <input
                  type="checkbox"
                  id="modalRememberMe"
                  checked={rememberMe}
                  onChange={(e) => setRememberMe(e.target.checked)}
                  className="accent-sky-600 rounded cursor-pointer"
                />
                <label htmlFor="modalRememberMe" className="text-slate-600 cursor-pointer font-medium select-none">
                  Ghi nhớ đăng nhập
                </label>
              </div>

              {/* Nút Submit */}
              <button
                type="submit"
                disabled={isLoggingIn}
                className="w-full py-3 bg-sky-600 hover:bg-sky-700 text-white font-extrabold text-xs rounded-xl transition-all shadow-md shadow-sky-600/20 flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60 hover:scale-[1.02]"
              >
                {isLoggingIn ? (
                  <span className="flex items-center gap-2">
                    <span className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin"></span>
                    Đang đăng nhập...
                  </span>
                ) : (
                  <>
                    <span>Đăng Nhập</span>
                    <ArrowRight className="w-4 h-4" />
                  </>
                )}
              </button>

              <div className="text-center text-xs text-slate-500 pt-2">
                Chưa có tài khoản?{' '}
                <button
                  type="button"
                  onClick={() => setAuthModalTab('register')}
                  className="font-black text-sky-600 hover:underline cursor-pointer"
                >
                  Đăng ký ngay
                </button>
              </div>
            </form>
          ) : (
            /* ================= TAB 2: ĐĂNG KÝ ================= */
            <form onSubmit={handleRegisterSubmit} className="space-y-3.5 text-xs">
              {/* Họ tên */}
              <div>
                <label className="block font-bold text-slate-700 mb-1">Họ và tên *</label>
                <div className="relative flex items-center">
                  <User className="w-4 h-4 text-slate-400 absolute left-3.5" />
                  <input
                    type="text"
                    value={regFormData.fullName}
                    onChange={(e) => setRegFormData({ ...regFormData, fullName: e.target.value })}
                    placeholder="Ví dụ: Nguyễn Văn A"
                    className={`w-full pl-10 pr-3.5 py-2 border rounded-xl outline-none font-semibold ${
                      regErrors.fullName ? 'border-rose-500' : 'border-slate-200 focus:border-sky-500'
                    }`}
                  />
                </div>
                {regErrors.fullName && <p className="text-rose-600 text-[10px] mt-0.5">{regErrors.fullName}</p>}
              </div>

              {/* Email */}
              <div>
                <label className="block font-bold text-slate-700 mb-1">Email *</label>
                <div className="relative flex items-center">
                  <Mail className="w-4 h-4 text-slate-400 absolute left-3.5" />
                  <input
                    type="email"
                    value={regFormData.email}
                    onChange={(e) => setRegFormData({ ...regFormData, email: e.target.value })}
                    placeholder="name@example.com"
                    className={`w-full pl-10 pr-3.5 py-2 border rounded-xl outline-none font-semibold ${
                      regErrors.email ? 'border-rose-500' : 'border-slate-200 focus:border-sky-500'
                    }`}
                  />
                </div>
                {regErrors.email && <p className="text-rose-600 text-[10px] mt-0.5">{regErrors.email}</p>}
              </div>

              {/* SĐT */}
              <div>
                <label className="block font-bold text-slate-700 mb-1">Số điện thoại *</label>
                <div className="relative flex items-center">
                  <Phone className="w-4 h-4 text-slate-400 absolute left-3.5" />
                  <input
                    type="tel"
                    value={regFormData.phone}
                    onChange={(e) => setRegFormData({ ...regFormData, phone: e.target.value })}
                    placeholder="Ví dụ: 0901234567"
                    className={`w-full pl-10 pr-3.5 py-2 border rounded-xl outline-none font-semibold ${
                      regErrors.phone ? 'border-rose-500' : 'border-slate-200 focus:border-sky-500'
                    }`}
                  />
                </div>
                {regErrors.phone && <p className="text-rose-600 text-[10px] mt-0.5">{regErrors.phone}</p>}
              </div>

              {/* Mật khẩu */}
              <div>
                <label className="block font-bold text-slate-700 mb-1">Mật khẩu *</label>
                <div className="relative flex items-center">
                  <Lock className="w-4 h-4 text-slate-400 absolute left-3.5" />
                  <input
                    type={showPassword ? 'text' : 'password'}
                    value={regFormData.password}
                    onChange={(e) => setRegFormData({ ...regFormData, password: e.target.value })}
                    placeholder="Tối thiểu 6 ký tự"
                    className={`w-full pl-10 pr-10 py-2 border rounded-xl outline-none font-semibold ${
                      regErrors.password ? 'border-rose-500' : 'border-slate-200 focus:border-sky-500'
                    }`}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3 text-slate-400 hover:text-slate-600 cursor-pointer"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
                {regErrors.password && <p className="text-rose-600 text-[10px] mt-0.5">{regErrors.password}</p>}
              </div>

              {/* Nhập lại mật khẩu */}
              <div>
                <label className="block font-bold text-slate-700 mb-1">Nhập lại mật khẩu *</label>
                <div className="relative flex items-center">
                  <Lock className="w-4 h-4 text-slate-400 absolute left-3.5" />
                  <input
                    type={showConfirmPassword ? 'text' : 'password'}
                    value={regFormData.confirmPassword}
                    onChange={(e) => setRegFormData({ ...regFormData, confirmPassword: e.target.value })}
                    placeholder="Nhập lại mật khẩu ở trên"
                    className={`w-full pl-10 pr-10 py-2 border rounded-xl outline-none font-semibold ${
                      regErrors.confirmPassword ? 'border-rose-500' : 'border-slate-200 focus:border-sky-500'
                    }`}
                  />
                  <button
                    type="button"
                    onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                    className="absolute right-3 text-slate-400 hover:text-slate-600 cursor-pointer"
                  >
                    {showConfirmPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
                {regErrors.confirmPassword && (
                  <p className="text-rose-600 text-[10px] mt-0.5">{regErrors.confirmPassword}</p>
                )}
              </div>

              {/* Đồng ý điều khoản */}
              <div className="pt-1">
                <label className="flex items-start gap-2 cursor-pointer font-medium text-slate-600">
                  <input
                    type="checkbox"
                    checked={regFormData.agreeTerms}
                    onChange={(e) => setRegFormData({ ...regFormData, agreeTerms: e.target.checked })}
                    className="accent-sky-600 rounded mt-0.5"
                  />
                  <span>
                    Tôi đồng ý với <strong className="text-sky-600">Điều khoản dịch vụ</strong> &{' '}
                    <strong className="text-sky-600">Chính sách bảo mật</strong> của BookStore.
                  </span>
                </label>
                {regErrors.agreeTerms && (
                  <p className="text-rose-600 text-[10px] mt-0.5">{regErrors.agreeTerms}</p>
                )}
              </div>

              {/* Nút Tạo tài khoản */}
              <button
                type="submit"
                disabled={isRegistering}
                className="w-full py-3 bg-sky-600 hover:bg-sky-700 text-white font-extrabold text-xs rounded-xl transition-all shadow-md shadow-sky-600/20 flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60 hover:scale-[1.02]"
              >
                {isRegistering ? (
                  <span className="flex items-center gap-2">
                    <span className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin"></span>
                    Đang tạo tài khoản...
                  </span>
                ) : (
                  <span>Tạo Tài Khoản Mới</span>
                )}
              </button>

              <div className="text-center text-xs text-slate-500 pt-1">
                Đã có tài khoản?{' '}
                <button
                  type="button"
                  onClick={() => setAuthModalTab('login')}
                  className="font-black text-sky-600 hover:underline cursor-pointer"
                >
                  Đăng nhập
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
