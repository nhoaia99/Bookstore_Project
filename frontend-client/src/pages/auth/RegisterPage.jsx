import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  BookOpen,
  Lock,
  Mail,
  User,
  Phone,
  Eye,
  EyeOff,
  ArrowRight,
  ShieldCheck,
  Sparkles,
  Gift,
  CheckCircle2
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import authService from '../../services/authService';

export default function RegisterPage() {
  const navigate = useNavigate();
  const { login } = useAuth();

  const [formData, setFormData] = useState({
    fullName: '',
    email: '',
    phone: '',
    password: '',
    confirmPassword: '',
    agreeTerms: true,
  });

  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [errors, setErrors] = useState({});
  const [isLoading, setIsLoading] = useState(false);

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : value,
    }));
    if (errors[name]) {
      setErrors((prev) => ({ ...prev, [name]: '' }));
    }
  };

  const validate = () => {
    const errs = {};

    if (!formData.fullName.trim()) {
      errs.fullName = 'Họ và tên không được để trống.';
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!formData.email.trim()) {
      errs.email = 'Email không được để trống.';
    } else if (!emailRegex.test(formData.email.trim())) {
      errs.email = 'Định dạng email không hợp lệ (ví dụ: name@gmail.com).';
    }

    const phoneRegex = /^(0|\+84)[3|5|7|8|9][0-9]{8}$/;
    if (!formData.phone.trim()) {
      errs.phone = 'Số điện thoại không được để trống.';
    } else if (!phoneRegex.test(formData.phone.trim())) {
      errs.phone = 'Số điện thoại phải gồm 10 chữ số hợp lệ (ví dụ: 0901234567).';
    }

    if (!formData.password) {
      errs.password = 'Mật khẩu không được để trống.';
    } else if (formData.password.length < 6) {
      errs.password = 'Mật khẩu phải có tối thiểu 6 ký tự.';
    }

    if (!formData.confirmPassword) {
      errs.confirmPassword = 'Vui lòng nhập lại mật khẩu.';
    } else if (formData.password !== formData.confirmPassword) {
      errs.confirmPassword = 'Mật khẩu nhập lại không trùng khớp.';
    }

    if (!formData.agreeTerms) {
      errs.agreeTerms = 'Bạn cần đồng ý với Điều khoản dịch vụ để tiếp tục.';
    }

    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validate()) return;

    setIsLoading(true);
    try {
      await authService.register({
        fullName: formData.fullName.trim(),
        email: formData.email.trim(),
        phone: formData.phone.trim(),
        password: formData.password,
      });

      // Đăng nhập tự động sau khi đăng ký
      const { user, accessToken } = await authService.login(formData.email.trim(), formData.password, true);
      login(user, accessToken, true);
      alert('Đăng ký tài khoản thành công! Bạn đã được đăng nhập.');
      navigate('/');
    } catch (err) {
      setErrors(prev => ({ ...prev, email: err.message || 'Đăng ký không thành công. Email/SĐT có thể đã tồn tại!' }));
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto px-4 py-12 font-sans">
      <div className="bg-white rounded-3xl border border-slate-200/80 shadow-sm overflow-hidden grid grid-cols-1 md:grid-cols-12">
        {/* ================= CỘT TRÁI: BANNER MINH HỌA (5/12) ================= */}
        <div className="md:col-span-5 bg-gradient-to-br from-indigo-800 via-sky-700 to-sky-600 text-white p-8 flex flex-col justify-between">
          <div className="space-y-4">
            <Link to="/" className="inline-flex items-center gap-2">
              <div className="w-9 h-9 rounded-xl bg-white/20 backdrop-blur-md flex items-center justify-center text-white">
                <BookOpen className="w-5 h-5" />
              </div>
              <span className="text-xl font-black">
                Book<span className="text-amber-300">Store</span>
              </span>
            </Link>

            <div className="pt-6 space-y-3">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/15 text-amber-300 text-xs font-bold">
                <Gift className="w-3.5 h-3.5" /> Quà chào mừng thành viên mới
              </span>
              <h2 className="text-2xl font-black leading-tight">
                Gia Nhập Cộng Đồng Yêu Sách Hôm Nay
              </h2>
              <p className="text-xs text-slate-200 leading-relaxed">
                Tạo tài khoản chỉ trong 1 phút để nhận ngay Voucher giảm 20.000đ cho đơn hàng đầu tiên và tích điểm đổi quà!
              </p>
            </div>
          </div>

          <div className="pt-8 text-[11px] text-slate-200 space-y-2.5 border-t border-white/10">
            <p className="flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-400" />
              Miễn phí vận chuyển toàn quốc từ 250.000đ
            </p>
            <p className="flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-400" />
              Theo dõi đơn hàng thời gian thực
            </p>
            <p className="flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-400" />
              Đổi trả dễ dàng trong vòng 7 ngày
            </p>
          </div>
        </div>

        {/* ================= CỘT PHẢI: FORM ĐĂNG KÝ (7/12) ================= */}
        <div className="md:col-span-7 p-8 sm:p-10 flex flex-col justify-center space-y-5">
          <div>
            <h1 className="text-2xl font-black text-slate-900 tracking-tight">
              Tạo Tài Khoản Mới
            </h1>
            <p className="text-xs text-slate-500 mt-1">
              Điền đầy đủ thông tin để trở thành thành viên của BookStore
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-3.5 text-xs">
            {/* Họ và tên */}
            <div>
              <label className="block font-bold text-slate-700 mb-1">
                Họ và tên *
              </label>
              <div className="relative flex items-center">
                <User className="w-4 h-4 text-slate-400 absolute left-3.5" />
                <input
                  type="text"
                  name="fullName"
                  value={formData.fullName}
                  onChange={handleChange}
                  placeholder="Ví dụ: Nguyễn Văn A"
                  className={`w-full pl-10 pr-3.5 py-2.5 border rounded-xl outline-none font-semibold transition-colors ${
                    errors.fullName ? 'border-rose-500' : 'border-slate-200 focus:border-sky-500'
                  }`}
                />
              </div>
              {errors.fullName && <p className="text-rose-600 text-[11px] mt-1">{errors.fullName}</p>}
            </div>

            {/* Email */}
            <div>
              <label className="block font-bold text-slate-700 mb-1">
                Địa chỉ Email *
              </label>
              <div className="relative flex items-center">
                <Mail className="w-4 h-4 text-slate-400 absolute left-3.5" />
                <input
                  type="email"
                  name="email"
                  value={formData.email}
                  onChange={handleChange}
                  placeholder="name@example.com"
                  className={`w-full pl-10 pr-3.5 py-2.5 border rounded-xl outline-none font-semibold transition-colors ${
                    errors.email ? 'border-rose-500' : 'border-slate-200 focus:border-sky-500'
                  }`}
                />
              </div>
              {errors.email && <p className="text-rose-600 text-[11px] mt-1">{errors.email}</p>}
            </div>

            {/* Số điện thoại */}
            <div>
              <label className="block font-bold text-slate-700 mb-1">
                Số điện thoại *
              </label>
              <div className="relative flex items-center">
                <Phone className="w-4 h-4 text-slate-400 absolute left-3.5" />
                <input
                  type="tel"
                  name="phone"
                  value={formData.phone}
                  onChange={handleChange}
                  placeholder="Ví dụ: 0901234567"
                  className={`w-full pl-10 pr-3.5 py-2.5 border rounded-xl outline-none font-semibold transition-colors ${
                    errors.phone ? 'border-rose-500' : 'border-slate-200 focus:border-sky-500'
                  }`}
                />
              </div>
              {errors.phone && <p className="text-rose-600 text-[11px] mt-1">{errors.phone}</p>}
            </div>

            {/* Mật khẩu */}
            <div>
              <label className="block font-bold text-slate-700 mb-1">
                Mật khẩu *
              </label>
              <div className="relative flex items-center">
                <Lock className="w-4 h-4 text-slate-400 absolute left-3.5" />
                <input
                  type={showPassword ? 'text' : 'password'}
                  name="password"
                  value={formData.password}
                  onChange={handleChange}
                  placeholder="Tối thiểu 6 ký tự"
                  className={`w-full pl-10 pr-10 py-2.5 border rounded-xl outline-none font-semibold transition-colors ${
                    errors.password ? 'border-rose-500' : 'border-slate-200 focus:border-sky-500'
                  }`}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3.5 text-slate-400 hover:text-slate-600 cursor-pointer"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
              {errors.password && <p className="text-rose-600 text-[11px] mt-1">{errors.password}</p>}
            </div>

            {/* Nhập lại mật khẩu */}
            <div>
              <label className="block font-bold text-slate-700 mb-1">
                Nhập lại mật khẩu *
              </label>
              <div className="relative flex items-center">
                <Lock className="w-4 h-4 text-slate-400 absolute left-3.5" />
                <input
                  type={showConfirmPassword ? 'text' : 'password'}
                  name="confirmPassword"
                  value={formData.confirmPassword}
                  onChange={handleChange}
                  placeholder="Nhập lại mật khẩu ở trên"
                  className={`w-full pl-10 pr-10 py-2.5 border rounded-xl outline-none font-semibold transition-colors ${
                    errors.confirmPassword ? 'border-rose-500' : 'border-slate-200 focus:border-sky-500'
                  }`}
                />
                <button
                  type="button"
                  onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                  className="absolute right-3.5 text-slate-400 hover:text-slate-600 cursor-pointer"
                >
                  {showConfirmPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
              {errors.confirmPassword && (
                <p className="text-rose-600 text-[11px] mt-1">{errors.confirmPassword}</p>
              )}
            </div>

            {/* Đồng ý điều khoản */}
            <div className="pt-1">
              <label className="flex items-start gap-2 cursor-pointer font-medium text-slate-600">
                <input
                  type="checkbox"
                  name="agreeTerms"
                  checked={formData.agreeTerms}
                  onChange={handleChange}
                  className="accent-sky-600 rounded mt-0.5"
                />
                <span>
                  Tôi đã đọc và đồng ý với <strong className="text-sky-600">Điều khoản sử dụng</strong> &{' '}
                  <strong className="text-sky-600">Chính sách bảo mật</strong> của nhà sách.
                </span>
              </label>
              {errors.agreeTerms && (
                <p className="text-rose-600 text-[11px] mt-1">{errors.agreeTerms}</p>
              )}
            </div>

            {/* Nút Đăng ký */}
            <button
              type="submit"
              disabled={isLoading}
              className="w-full py-3.5 bg-sky-600 hover:bg-sky-700 text-white font-extrabold text-sm rounded-xl transition-all shadow-md shadow-sky-600/20 flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60 hover:scale-[1.01]"
            >
              {isLoading ? (
                <span className="flex items-center gap-2">
                  <span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></span>
                  Đang tạo tài khoản...
                </span>
              ) : (
                <>
                  <span>Tạo Tài Khoản Mới</span>
                  <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>
          </form>

          {/* Chuyển sang Đăng nhập */}
          <div className="pt-4 border-t border-slate-100 text-center text-xs text-slate-500">
            Bạn đã có tài khoản BookStore?{' '}
            <Link to="/login" className="font-extrabold text-sky-600 hover:underline">
              Đăng nhập ngay &rarr;
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
