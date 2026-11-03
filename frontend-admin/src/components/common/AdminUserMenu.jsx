import React, { useState, useRef, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { useNavigate } from 'react-router-dom';
import {
  LogOut,
  Key,
  Settings,
  ShieldCheck,
  ChevronDown,
  Eye,
  EyeOff,
  X,
  CheckCircle2,
  AlertCircle,
  Loader2,
  Lock,
  ExternalLink
} from 'lucide-react';
import { useAdminAuth } from '../../context/AdminAuthContext';
import adminAuthService from '../../services/adminAuthService';

export default function AdminUserMenu() {
  const { user, logout } = useAdminAuth();
  const navigate = useNavigate();
  const [isOpen, setIsOpen] = useState(false);
  const dropdownRef = useRef(null);

  // State cho Modal Đổi Mật Khẩu hiển thị giữa màn hình
  const [isPasswordModalOpen, setIsPasswordModalOpen] = useState(false);
  const [passwordForm, setPasswordForm] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: '',
  });
  const [showPasswords, setShowPasswords] = useState({
    current: false,
    new: false,
    confirm: false,
  });
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [feedback, setFeedback] = useState({ type: '', message: '' });

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  const handleOpenPasswordModal = () => {
    setIsOpen(false);
    setPasswordForm({ currentPassword: '', newPassword: '', confirmPassword: '' });
    setShowPasswords({ current: false, new: false, confirm: false });
    setFeedback({ type: '', message: '' });
    setIsPasswordModalOpen(true);
  };

  const handlePasswordSubmit = async (e) => {
    e.preventDefault();
    setFeedback({ type: '', message: '' });

    const { currentPassword, newPassword, confirmPassword } = passwordForm;

    if (!currentPassword || !newPassword || !confirmPassword) {
      setFeedback({ type: 'error', message: 'Vui lòng điền đầy đủ các trường mật khẩu!' });
      return;
    }

    if (newPassword.length < 6) {
      setFeedback({ type: 'error', message: 'Mật khẩu mới phải có tối thiểu 6 ký tự!' });
      return;
    }

    if (newPassword === currentPassword) {
      setFeedback({ type: 'error', message: 'Mật khẩu mới phải khác mật khẩu hiện tại!' });
      return;
    }

    if (newPassword !== confirmPassword) {
      setFeedback({ type: 'error', message: 'Xác nhận mật khẩu mới không khớp!' });
      return;
    }

    try {
      setIsSubmitting(true);
      await adminAuthService.changePassword({
        currentPassword,
        newPassword,
        confirmPassword,
      });
      setFeedback({
        type: 'success',
        message: 'Đổi mật khẩu thành công! Hệ thống đã cập nhật thông tin bảo mật của bạn.',
      });
      setPasswordForm({ currentPassword: '', newPassword: '', confirmPassword: '' });
      setTimeout(() => {
        setIsPasswordModalOpen(false);
      }, 1600);
    } catch (err) {
      const errorMsg =
        err.response?.data?.message ||
        err.message ||
        'Đổi mật khẩu thất bại. Vui lòng kiểm tra lại mật khẩu hiện tại!';
      setFeedback({ type: 'error', message: errorMsg });
    } finally {
      setIsSubmitting(false);
    }
  };

  if (!user) return null;

  const fallbackAvatar =
    'https://ui-avatars.com/api/?name=' +
    encodeURIComponent(user.fullName || 'Admin') +
    '&background=0284c7&color=fff';
  const avatarSrc = user.avatarUrl || user.avatar || fallbackAvatar;

  return (
    <>
      <div className="relative" ref={dropdownRef}>
        {/* Nút Avatar User */}
        <button
          type="button"
          onClick={() => setIsOpen(!isOpen)}
          className="flex items-center gap-2.5 p-1 sm:px-2 sm:py-1.5 rounded-xl hover:bg-slate-100 transition-colors cursor-pointer"
        >
          <img
            src={avatarSrc}
            alt={user.fullName || 'Admin'}
            onError={(e) => {
              e.target.onerror = null;
              e.target.src = fallbackAvatar;
            }}
            className="w-8 h-8 rounded-full object-cover ring-2 ring-sky-500/30 flex-shrink-0"
          />
          <div className="hidden md:block text-left">
            <p className="text-xs font-bold text-slate-800 leading-tight">{user.fullName}</p>
            <span
              className={`inline-block text-[10px] font-bold px-1.5 py-0.2 rounded-md uppercase tracking-wider ${
                user.role === 'admin'
                  ? 'bg-rose-100 text-rose-700'
                  : 'bg-sky-100 text-sky-700'
              }`}
            >
              {user.role === 'admin' ? 'Quản Trị Viên' : 'Nhân Viên'}
            </span>
          </div>
          <ChevronDown className="w-3.5 h-3.5 text-slate-400 hidden sm:block" />
        </button>

        {/* Dropdown Menu */}
        {isOpen && (
          <div className="absolute right-0 mt-2 w-64 rounded-2xl bg-white shadow-2xl border border-slate-200 z-50 overflow-hidden animate-in fade-in">
            {/* Header Thông tin */}
            <div className="p-4 border-b border-slate-100 bg-slate-50/50">
              <p className="text-xs font-bold text-slate-800">{user.fullName}</p>
              <p className="text-[11px] text-slate-400 truncate">{user.email}</p>
              <div className="mt-2 flex items-center gap-1.5 text-[11px] text-slate-600">
                <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
                <span>
                  Quyền hạn: <strong>{(user.role || 'staff').toUpperCase()}</strong>
                </span>
              </div>
            </div>

            {/* Links */}
            <div className="p-1 text-xs">
              {user?.role === 'admin' && (
                <button
                  type="button"
                  onClick={() => {
                    setIsOpen(false);
                    navigate('/admin/settings');
                  }}
                  className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer text-left"
                >
                  <Settings className="w-4 h-4 text-slate-500" />
                  <span>Cài đặt hệ thống</span>
                </button>
              )}

              <button
                type="button"
                onClick={handleOpenPasswordModal}
                className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer text-left"
              >
                <Key className="w-4 h-4 text-slate-500" />
                <span>Đổi mật khẩu</span>
              </button>
            </div>

            {/* Đăng xuất */}
            <div className="p-1 border-t border-slate-100">
              <button
                type="button"
                onClick={handleLogout}
                className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer text-left font-bold text-xs"
              >
                <LogOut className="w-4 h-4" />
                <span>Đăng xuất phiên làm việc</span>
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Modal Đổi Mật Khẩu render qua Portal ra ngoài document.body để luôn nằm chính giữa màn hình */}
      {isPasswordModalOpen &&
        createPortal(
          <div
            className="fixed inset-0 z-[9999] flex items-center justify-center p-4 bg-slate-900/65 backdrop-blur-sm animate-in fade-in duration-200 font-sans"
            onClick={() => setIsPasswordModalOpen(false)}
          >
            <div
              className="relative w-full max-w-md bg-white rounded-3xl shadow-2xl border border-slate-100 overflow-hidden animate-in zoom-in-95 duration-200"
              onClick={(e) => e.stopPropagation()}
            >
              {/* Modal Header */}
              <div className="px-6 py-4.5 border-b border-slate-100 flex items-center justify-between bg-gradient-to-r from-sky-50 via-indigo-50/50 to-white">
                <div className="flex items-center gap-3">
                  <div className="p-2.5 rounded-2xl bg-sky-600 text-white shadow-md shadow-sky-600/20">
                    <Lock className="w-4 h-4" />
                  </div>
                  <div>
                    <h3 className="text-sm font-black text-slate-900">Đổi Mật Khẩu Bảo Mật</h3>
                    <p className="text-[11px] text-slate-500">
                      Cập nhật mật khẩu cho tài khoản <strong>{user.email}</strong>
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setIsPasswordModalOpen(false)}
                  className="p-1.5 rounded-full text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition-colors cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* Modal Form */}
              <form onSubmit={handlePasswordSubmit} className="p-6 space-y-4">
                {feedback.message && (
                  <div
                    className={`p-3 rounded-xl text-xs font-semibold flex items-start gap-2 border ${
                      feedback.type === 'success'
                        ? 'bg-emerald-50 border-emerald-200 text-emerald-700'
                        : 'bg-rose-50 border-rose-200 text-rose-700'
                    }`}
                  >
                    {feedback.type === 'success' ? (
                      <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                    ) : (
                      <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                    )}
                    <span>{feedback.message}</span>
                  </div>
                )}

                {/* Mật khẩu hiện tại */}
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">
                    Mật khẩu hiện tại <span className="text-rose-500">*</span>
                  </label>
                  <div className="relative">
                    <input
                      type={showPasswords.current ? 'text' : 'password'}
                      value={passwordForm.currentPassword}
                      onChange={(e) =>
                        setPasswordForm((prev) => ({ ...prev, currentPassword: e.target.value }))
                      }
                      placeholder="Nhập mật khẩu đang sử dụng..."
                      className="w-full pl-3.5 pr-10 py-2.5 rounded-xl border border-slate-200 text-xs focus:border-sky-500 focus:outline-hidden font-semibold text-slate-800"
                      required
                    />
                    <button
                      type="button"
                      onClick={() =>
                        setShowPasswords((prev) => ({ ...prev, current: !prev.current }))
                      }
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer"
                      tabIndex={-1}
                    >
                      {showPasswords.current ? (
                        <EyeOff className="w-4 h-4" />
                      ) : (
                        <Eye className="w-4 h-4" />
                      )}
                    </button>
                  </div>
                </div>

                {/* Mật khẩu mới */}
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">
                    Mật khẩu mới <span className="text-rose-500">*</span>
                  </label>
                  <div className="relative">
                    <input
                      type={showPasswords.new ? 'text' : 'password'}
                      value={passwordForm.newPassword}
                      onChange={(e) =>
                        setPasswordForm((prev) => ({ ...prev, newPassword: e.target.value }))
                      }
                      placeholder="Tối thiểu 6 ký tự, khác mật khẩu cũ..."
                      className="w-full pl-3.5 pr-10 py-2.5 rounded-xl border border-slate-200 text-xs focus:border-sky-500 focus:outline-hidden font-semibold text-slate-800"
                      required
                    />
                    <button
                      type="button"
                      onClick={() => setShowPasswords((prev) => ({ ...prev, new: !prev.new }))}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer"
                      tabIndex={-1}
                    >
                      {showPasswords.new ? (
                        <EyeOff className="w-4 h-4" />
                      ) : (
                        <Eye className="w-4 h-4" />
                      )}
                    </button>
                  </div>
                </div>

                {/* Xác nhận mật khẩu mới */}
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">
                    Xác nhận mật khẩu mới <span className="text-rose-500">*</span>
                  </label>
                  <div className="relative">
                    <input
                      type={showPasswords.confirm ? 'text' : 'password'}
                      value={passwordForm.confirmPassword}
                      onChange={(e) =>
                        setPasswordForm((prev) => ({ ...prev, confirmPassword: e.target.value }))
                      }
                      placeholder="Nhập lại mật khẩu mới..."
                      className="w-full pl-3.5 pr-10 py-2.5 rounded-xl border border-slate-200 text-xs focus:border-sky-500 focus:outline-hidden font-semibold text-slate-800"
                      required
                    />
                    <button
                      type="button"
                      onClick={() =>
                        setShowPasswords((prev) => ({ ...prev, confirm: !prev.confirm }))
                      }
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer"
                      tabIndex={-1}
                    >
                      {showPasswords.confirm ? (
                        <EyeOff className="w-4 h-4" />
                      ) : (
                        <Eye className="w-4 h-4" />
                      )}
                    </button>
                  </div>
                </div>

                {/* Footer Actions */}
                <div className="pt-2 flex items-center justify-end gap-2.5 border-t border-slate-100">
                  <button
                    type="button"
                    onClick={() => setIsPasswordModalOpen(false)}
                    disabled={isSubmitting}
                    className="px-4 py-2 rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-50 font-bold text-xs transition-colors cursor-pointer"
                  >
                    Hủy bỏ
                  </button>
                  <button
                    type="submit"
                    disabled={isSubmitting}
                    className="px-4 py-2 rounded-xl bg-sky-600 hover:bg-sky-700 disabled:opacity-60 text-white font-bold text-xs shadow-sm shadow-sky-600/20 transition-all flex items-center gap-1.5 cursor-pointer"
                  >
                    {isSubmitting && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                    <span>Cập Nhật Mật Khẩu</span>
                  </button>
                </div>
              </form>
            </div>
          </div>,
          document.body
        )}
    </>
  );
}
