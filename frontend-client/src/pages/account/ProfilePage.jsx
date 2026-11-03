import React, { useState, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import authService from '../../services/authService';
import {
  User,
  Mail,
  Phone,
  Save,
  CheckCircle2,
  Calendar,
  AlertCircle
} from 'lucide-react';

export default function ProfilePage() {
  const { user, login } = useAuth();

  // State thông tin cá nhân
  const [profileData, setProfileData] = useState({
    fullName: user?.fullName || user?.full_name || '',
    email: user?.email || '',
    phone: user?.phone || '',
    gender: user?.gender || 'male',
    birthDate: user?.birthDate || user?.birth_date || '',
  });

  const [profileSuccess, setProfileSuccess] = useState('');
  const [profileError, setProfileError] = useState('');

  useEffect(() => {
    authService
      .getMe()
      .then((me) => {
        if (me) {
          const fullName = me.fullName || me.full_name || user?.fullName || '';
          const email = me.email || user?.email || '';
          const phone = me.phone || user?.phone || '';
          setProfileData((prev) => ({
            ...prev,
            fullName,
            email,
            phone,
          }));
          login({ ...user, ...me, fullName, email, phone });
        }
      })
      .catch(() => {});
  }, []);

  const handleProfileChange = (e) => {
    setProfileData({ ...profileData, [e.target.name]: e.target.value });
  };

  // Cập nhật thông tin hồ sơ
  const handleSaveProfile = async (e) => {
    e.preventDefault();
    setProfileError('');
    setProfileSuccess('');
    try {
      const updated = await authService.updateProfile({
        fullName: profileData.fullName.trim(),
        phone: profileData.phone.trim(),
        avatarUrl: user?.avatarUrl || user?.avatar_url || null,
      });
      const resolvedUser = {
        ...user,
        ...(updated || {}),
        fullName: updated?.fullName || updated?.full_name || profileData.fullName.trim(),
        phone: updated?.phone || profileData.phone.trim(),
      };
      login(resolvedUser);
      setProfileSuccess('Cập nhật hồ sơ cá nhân thành công!');
      setTimeout(() => setProfileSuccess(''), 3000);
    } catch (err) {
      setProfileError(err?.response?.data?.message || err?.message || 'Cập nhật hồ sơ thất bại.');
    }
  };

  return (
    <div className="space-y-6 font-sans">
      <div className="bg-white p-6 sm:p-8 rounded-3xl border border-slate-200/80 shadow-sm space-y-6">
        <div className="flex items-center justify-between pb-4 border-b border-slate-100">
          <div>
            <h2 className="text-lg font-black text-slate-900">Hồ Sơ Cá Nhân</h2>
            <p className="text-xs text-slate-500">Quản lý thông tin cá nhân của tài khoản</p>
          </div>
          {profileSuccess && (
            <span className="px-3 py-1 bg-emerald-50 text-emerald-700 text-xs font-bold rounded-full flex items-center gap-1 animate-in fade-in">
              <CheckCircle2 className="w-3.5 h-3.5" />
              {profileSuccess}
            </span>
          )}
        </div>

        {profileError && (
          <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-semibold flex items-center gap-2">
            <AlertCircle className="w-4 h-4 flex-shrink-0" />
            <span>{profileError}</span>
          </div>
        )}

        <form onSubmit={handleSaveProfile} className="space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
            {/* Họ và tên */}
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5">
                Họ và tên *
              </label>
              <div className="relative flex items-center">
                <User className="w-4 h-4 text-slate-400 absolute left-3.5" />
                <input
                  type="text"
                  required
                  name="fullName"
                  value={profileData.fullName}
                  onChange={handleProfileChange}
                  placeholder="Nguyễn Văn A"
                  className="w-full pl-10 pr-4 py-2.5 text-xs border border-slate-200 rounded-xl focus:border-sky-500 outline-none"
                />
              </div>
            </div>

            {/* Email (readonly) */}
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5">
                Địa chỉ Email
              </label>
              <div className="relative flex items-center">
                <Mail className="w-4 h-4 text-slate-400 absolute left-3.5" />
                <input
                  type="email"
                  disabled
                  name="email"
                  value={profileData.email}
                  className="w-full pl-10 pr-4 py-2.5 text-xs border border-slate-200 rounded-xl bg-slate-50 text-slate-500 cursor-not-allowed"
                />
              </div>
            </div>

            {/* Số điện thoại */}
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5">
                Số điện thoại *
              </label>
              <div className="relative flex items-center">
                <Phone className="w-4 h-4 text-slate-400 absolute left-3.5" />
                <input
                  type="tel"
                  required
                  name="phone"
                  value={profileData.phone}
                  onChange={handleProfileChange}
                  placeholder="0987654321"
                  className="w-full pl-10 pr-4 py-2.5 text-xs border border-slate-200 rounded-xl focus:border-sky-500 outline-none"
                />
              </div>
            </div>

            {/* Ngày sinh */}
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5">
                Ngày sinh
              </label>
              <div className="relative flex items-center">
                <Calendar className="w-4 h-4 text-slate-400 absolute left-3.5" />
                <input
                  type="date"
                  name="birthDate"
                  value={profileData.birthDate}
                  onChange={handleProfileChange}
                  className="w-full pl-10 pr-4 py-2.5 text-xs border border-slate-200 rounded-xl focus:border-sky-500 outline-none"
                />
              </div>
            </div>
          </div>

          {/* Giới tính */}
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-2">
              Giới tính
            </label>
            <div className="flex items-center gap-6 text-xs text-slate-700 font-medium">
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="radio"
                  name="gender"
                  value="male"
                  checked={profileData.gender === 'male'}
                  onChange={handleProfileChange}
                  className="accent-sky-600"
                />
                <span>Nam</span>
              </label>
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="radio"
                  name="gender"
                  value="female"
                  checked={profileData.gender === 'female'}
                  onChange={handleProfileChange}
                  className="accent-sky-600"
                />
                <span>Nữ</span>
              </label>
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="radio"
                  name="gender"
                  value="other"
                  checked={profileData.gender === 'other'}
                  onChange={handleProfileChange}
                  className="accent-sky-600"
                />
                <span>Khác</span>
              </label>
            </div>
          </div>

          <div className="pt-2">
            <button
              type="submit"
              className="px-6 py-2.5 bg-sky-600 hover:bg-sky-700 text-white font-extrabold text-xs rounded-xl transition-all shadow-md shadow-sky-600/20 flex items-center gap-2 cursor-pointer hover:scale-105"
            >
              <Save className="w-4 h-4" />
              <span>Lưu thông tin</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}