import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  ShieldAlert,
  ShieldCheck,
  ShieldX,
  Search,
  Plus,
  Unlock,
  Ban,
  Clock,
  Activity,
  Globe,
  RefreshCw,
  X,
  Sparkles,
  ArrowRight
} from 'lucide-react';
import adminService from '../../services/adminService';
import { useAdminAuth } from '../../context/AdminAuthContext';

export default function IpManagementPage() {
  const { user } = useAdminAuth();
  const [toastMessage, setToastMessage] = useState(null);

  const showToast = (msg, type = 'success') => {
    setToastMessage({ text: msg, type });
    setTimeout(() => setToastMessage(null), 3000);
  };

  // Sub-KPI Stats
  const [stats, setStats] = useState({
    totalBanned: 0,
    tempBanned: 0,
    permanentlyBanned: 0,
    violationsToday: 0,
  });

  const loadStats = async () => {
    try {
      const res = await adminService.getSecurityStats();
      if (res) setStats(res);
    } catch (err) {
      console.warn('Lỗi load security stats:', err);
    }
  };

  useEffect(() => {
    loadStats();
  }, []);

  // =========================================================================
  // IP BLACKLIST & BAN MANAGEMENT
  // =========================================================================
  const [blacklist, setBlacklist] = useState([]);
  const [blacklistLoading, setBlacklistLoading] = useState(false);
  const [searchIp, setSearchIp] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');

  // Modal Thêm IP vào Blacklist
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [newBanForm, setNewBanForm] = useState({
    ipAddress: '',
    banStatus: 'temp_banned',
    durationHours: 24,
    reason: '',
  });

  const loadBlacklist = async () => {
    try {
      setBlacklistLoading(true);
      const params = {};
      if (statusFilter !== 'all') params.status = statusFilter;
      if (searchIp.trim()) params.search = searchIp.trim();

      const res = await adminService.getIpBlacklist(params);
      const list = res?.content || (Array.isArray(res) ? res : []);
      setBlacklist(list);
    } catch (err) {
      showToast('Lỗi khi tải danh sách IP blacklist: ' + err.message, 'error');
    } finally {
      setBlacklistLoading(false);
    }
  };

  useEffect(() => {
    loadBlacklist();
  }, [statusFilter]);

  const handleSearchBlacklist = (e) => {
    e.preventDefault();
    loadBlacklist();
  };

  const handleUnban = async (ip) => {
    if (window.confirm(`Bạn có chắc chắn muốn mở khóa ngay cho địa chỉ IP: ${ip}?`)) {
      try {
        await adminService.unbanIp(ip);
        showToast(`Đã mở khóa thành công cho IP ${ip}!`);
        await loadBlacklist();
        await loadStats();
      } catch (err) {
        showToast('Lỗi khi mở khóa IP: ' + err.message, 'error');
      }
    }
  };

  const handlePermanentBan = async (ip) => {
    const reason = window.prompt(`Nhập lý do khóa vĩnh viễn IP ${ip}:`, 'Quản trị viên phát hiện hành vi tấn công/spam nghiêm trọng');
    if (reason !== null) {
      try {
        await adminService.permanentBanIp(ip, reason);
        showToast(`Đã khóa vĩnh viễn IP ${ip}!`);
        await loadBlacklist();
        await loadStats();
      } catch (err) {
        showToast('Lỗi khi khóa vĩnh viễn IP: ' + err.message, 'error');
      }
    }
  };

  const handleCreateBan = async (e) => {
    e.preventDefault();
    if (!newBanForm.ipAddress.trim()) {
      alert('Vui lòng nhập địa chỉ IP hợp lệ!');
      return;
    }
    try {
      await adminService.addIpToBlacklist({
        ipAddress: newBanForm.ipAddress.trim(),
        banStatus: newBanForm.banStatus,
        durationHours: newBanForm.banStatus === 'temp_banned' ? Number(newBanForm.durationHours) : null,
        reason: newBanForm.reason.trim() || 'Quản trị viên áp dụng thủ công',
      });
      showToast(`Đã áp dụng hình thức phạt cho IP ${newBanForm.ipAddress}!`);
      setIsAddModalOpen(false);
      setNewBanForm({ ipAddress: '', banStatus: 'temp_banned', durationHours: 24, reason: '' });
      await loadBlacklist();
      await loadStats();
    } catch (err) {
      alert('Lỗi thêm IP: ' + (err?.response?.data?.message || err.message));
    }
  };

  const formatRemainingTime = (bannedUntil) => {
    if (!bannedUntil) return 'Vô thời hạn';
    const diffMs = new Date(bannedUntil).getTime() - Date.now();
    if (diffMs <= 0) return 'Đã hết hạn';
    const hours = Math.floor(diffMs / (1000 * 60 * 60));
    const mins = Math.floor((diffMs % (1000 * 60 * 60)) / (1000 * 60));
    return `Còn ${hours}h ${mins}m`;
  };

  return (
    <div className="space-y-6 font-sans">
      {/* Toast Notification */}
      {toastMessage && (
        <div
          className={`fixed top-4 right-4 z-50 px-4 py-3 rounded-2xl shadow-xl flex items-center gap-2 text-xs font-bold transition-all animate-in fade-in ${
            toastMessage.type === 'error'
              ? 'bg-rose-600 text-white shadow-rose-600/30'
              : 'bg-slate-900 text-white shadow-slate-900/30'
          }`}
        >
          <ShieldAlert className="w-4 h-4 text-amber-400" />
          <span>{toastMessage.text}</span>
        </div>
      )}

      {/* HEADER BẢNG QUẢN TRỊ BẢO MẬT */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <h1 className="text-2xl font-black text-slate-900 tracking-tight flex items-center gap-2">
              <ShieldAlert className="w-6 h-6 text-rose-600" />
              An Ninh Hệ Thống, Rate Limiting & Blacklist IP
            </h1>
            <span className="px-2.5 py-0.5 rounded-full text-[11px] font-black bg-rose-100 text-rose-700 uppercase tracking-wider">
              Bảo Mật Cấp Cao
            </span>
          </div>
          <p className="text-slate-500 text-xs">
            Kiểm soát tần suất yêu cầu (100 req/min), tự động khóa IP vi phạm và quản trị danh sách đen Gateway.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setIsAddModalOpen(true)}
          className="px-4 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-bold text-xs shadow-sm shadow-rose-600/20 transition-all flex items-center gap-2 cursor-pointer self-start sm:self-auto"
        >
          <Plus className="w-4 h-4" />
          <span>Thêm IP Vào Blacklist</span>
        </button>
      </div>

      {/* SUB-KPI STATS CARDS */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white p-5 rounded-3xl border border-slate-200/80 shadow-xs flex items-center justify-between">
          <div>
            <span className="text-xs font-bold text-slate-400 uppercase tracking-wider block">Tổng IP Bị Khóa</span>
            <p className="text-2xl font-black text-rose-600 mt-1">{stats.totalBanned}</p>
            <span className="text-[11px] text-slate-400 font-medium">Bảo vệ tầng Gateway</span>
          </div>
          <div className="w-12 h-12 rounded-2xl bg-rose-50 text-rose-600 flex items-center justify-center">
            <ShieldX className="w-6 h-6" />
          </div>
        </div>

        <div className="bg-white p-5 rounded-3xl border border-slate-200/80 shadow-xs flex items-center justify-between">
          <div>
            <span className="text-xs font-bold text-slate-400 uppercase tracking-wider block">Khóa Tạm Thời (24h)</span>
            <p className="text-2xl font-black text-amber-600 mt-1">{stats.tempBanned}</p>
            <span className="text-[11px] text-amber-600 font-medium">Tự động unban sau 24h</span>
          </div>
          <div className="w-12 h-12 rounded-2xl bg-amber-50 text-amber-600 flex items-center justify-center">
            <Clock className="w-6 h-6" />
          </div>
        </div>

        <div className="bg-white p-5 rounded-3xl border border-slate-200/80 shadow-xs flex items-center justify-between">
          <div>
            <span className="text-xs font-bold text-slate-400 uppercase tracking-wider block">Khóa Vĩnh Viễn</span>
            <p className="text-2xl font-black text-slate-900 mt-1">{stats.permanentlyBanned}</p>
            <span className="text-[11px] text-slate-400 font-medium">Vi phạm quá 3 ngày</span>
          </div>
          <div className="w-12 h-12 rounded-2xl bg-slate-100 text-slate-800 flex items-center justify-center">
            <Ban className="w-6 h-6" />
          </div>
        </div>

        <div className="bg-white p-5 rounded-3xl border border-slate-200/80 shadow-xs flex items-center justify-between">
          <div>
            <span className="text-xs font-bold text-slate-400 uppercase tracking-wider block">Vi Phạm Hôm Nay</span>
            <p className="text-2xl font-black text-sky-600 mt-1">{stats.violationsToday}</p>
            <span className="text-[11px] text-slate-400 font-medium">Chạm ngưỡng 100 req/min</span>
          </div>
          <div className="w-12 h-12 rounded-2xl bg-sky-50 text-sky-600 flex items-center justify-center">
            <Activity className="w-6 h-6" />
          </div>
        </div>
      </div>

      {/* ĐIỀU HƯỚNG CÁC PHÂN HỆ AN NINH & THEO DÕI */}
      <div className="flex border-b border-slate-200 gap-2">
        <button
          type="button"
          className="pb-3 px-4 text-xs font-extrabold flex items-center gap-2 border-b-2 border-rose-600 text-rose-600 cursor-pointer"
        >
          <ShieldAlert className="w-4 h-4" />
          <span>Danh Sách IP Blacklist & Khóa Tự Động</span>
        </button>

        <Link
          to="/admin/security/tracking-logs"
          className="pb-3 px-4 text-xs font-bold flex items-center gap-2 border-b-2 border-transparent text-slate-500 hover:text-sky-600 transition-all"
        >
          <Activity className="w-4 h-4 text-sky-500" />
          <span>Nhật Ký Hoạt Động (User Tracking Logs) ↗</span>
        </Link>

        <Link
          to="/admin/recommendations"
          className="pb-3 px-4 text-xs font-bold flex items-center gap-1.5 border-b-2 border-transparent text-slate-400 hover:text-indigo-600 transition-all ml-auto"
        >
          <Sparkles className="w-3.5 h-3.5 text-indigo-500" />
          <span>Mở Trang Ma Trận Gợi Ý & Sở Thích ↗</span>
        </Link>
      </div>

      {/* DANH SÁCH IP BLACKLIST */}
      <div className="space-y-4">
        {/* Bộ lọc & Tìm kiếm IP */}
        <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-2xs flex flex-col sm:flex-row items-center justify-between gap-3">
          <form onSubmit={handleSearchBlacklist} className="relative flex-1 w-full sm:max-w-md">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchIp}
              onChange={(e) => setSearchIp(e.target.value)}
              placeholder="Tìm theo IP (v4 / v6) hoặc lý do..."
              className="w-full pl-10 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:border-rose-500 outline-none"
            />
          </form>

          <div className="flex items-center gap-2 w-full sm:w-auto">
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-700 outline-none cursor-pointer"
            >
              <option value="all">Tất cả trạng thái</option>
              <option value="temp_banned">Tạm khóa (24h)</option>
              <option value="permanently_banned">Khóa vĩnh viễn</option>
              <option value="none">Cảnh báo (Chưa khóa)</option>
            </select>

            <button
              type="button"
              onClick={loadBlacklist}
              className="p-2 bg-slate-100 hover:bg-slate-200 text-slate-600 rounded-xl transition-colors cursor-pointer"
              title="Làm mới"
            >
              <RefreshCw className={`w-4 h-4 ${blacklistLoading ? 'animate-spin' : ''}`} />
            </button>
          </div>
        </div>

        {/* Bảng IP Blacklist */}
        <div className="bg-white rounded-3xl border border-slate-200/80 shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50/70 text-slate-500 font-bold border-b border-slate-100 uppercase tracking-wider text-[10px]">
                <tr>
                  <th className="py-3 px-4">Địa Chỉ IP</th>
                  <th className="py-3 px-4">Trạng Thái Khóa</th>
                  <th className="py-3 px-4">Thời Hạn Mở Khóa</th>
                  <th className="py-3 px-4 text-center">Vi Phạm Hôm Nay</th>
                  <th className="py-3 px-4 text-center">Tổng Số Ngày</th>
                  <th className="py-3 px-4">Lý Do Khóa / Vi Phạm</th>
                  <th className="py-3 px-4 text-right">Thao Tác</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-slate-700">
                {blacklistLoading ? (
                  <tr>
                    <td colSpan={7} className="py-12 text-center text-slate-400">
                      <RefreshCw className="w-6 h-6 animate-spin mx-auto mb-2 text-rose-500" />
                      Đang kiểm tra danh sách đen an ninh...
                    </td>
                  </tr>
                ) : blacklist.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="py-12 text-center text-slate-400">
                      <ShieldCheck className="w-10 h-10 text-emerald-500 mx-auto mb-2" />
                      <p className="font-bold text-slate-700">Không có IP nào bị chặn</p>
                      <p className="text-xs">Hệ thống đang hoạt động an toàn và ổn định.</p>
                    </td>
                  </tr>
                ) : (
                  blacklist.map((item) => (
                    <tr key={item.id} className="hover:bg-slate-50/80 transition-colors">
                      <td className="py-3.5 px-4 font-mono font-bold text-slate-900">
                        <div className="flex items-center gap-1.5">
                          <Globe className="w-3.5 h-3.5 text-slate-400" />
                          <span>{item.ipAddress}</span>
                        </div>
                      </td>
                      <td className="py-3.5 px-4">
                        {item.banStatus === 'permanently_banned' && (
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider bg-rose-100 text-rose-800 border border-rose-200">
                            <Ban className="w-3 h-3 text-rose-600" /> Khóa Vĩnh Viễn
                          </span>
                        )}
                        {item.banStatus === 'temp_banned' && (
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider bg-amber-100 text-amber-800 border border-amber-200">
                            <Clock className="w-3 h-3 text-amber-600" /> Tạm Khóa 24h
                          </span>
                        )}
                        {item.banStatus === 'none' && (
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider bg-slate-100 text-slate-600 border border-slate-200">
                            Cảnh Báo ({item.violationCountToday} lần)
                          </span>
                        )}
                      </td>
                      <td className="py-3.5 px-4 font-medium text-slate-600">
                        {item.banStatus === 'temp_banned' ? (
                          <span className="text-amber-700 font-bold">{formatRemainingTime(item.bannedUntil)}</span>
                        ) : item.banStatus === 'permanently_banned' ? (
                          <span className="text-rose-600 font-bold">Vô thời hạn</span>
                        ) : (
                          <span className="text-slate-400">Không áp dụng</span>
                        )}
                      </td>
                      <td className="py-3.5 px-4 text-center font-bold text-slate-800">
                        <span
                          className={`px-2 py-0.5 rounded-md ${
                            item.violationCountToday >= 5
                              ? 'bg-rose-100 text-rose-700'
                              : item.violationCountToday > 0
                              ? 'bg-amber-100 text-amber-700'
                              : 'bg-slate-100 text-slate-600'
                          }`}
                        >
                          {item.violationCountToday} / 5
                        </span>
                      </td>
                      <td className="py-3.5 px-4 text-center font-bold">
                        <span
                          className={`px-2 py-0.5 rounded-md ${
                            item.violationDaysCount >= 3
                              ? 'bg-rose-100 text-rose-700'
                              : 'bg-slate-100 text-slate-700'
                          }`}
                        >
                          {item.violationDaysCount} ngày
                        </span>
                      </td>
                      <td className="py-3.5 px-4 text-slate-500 max-w-xs truncate" title={item.reason}>
                        {item.reason || 'Vi phạm tần suất gửi yêu cầu'}
                      </td>
                      <td className="py-3.5 px-4 text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          {item.banStatus !== 'none' && (
                            <button
                              type="button"
                              onClick={() => handleUnban(item.ipAddress)}
                              className="px-2.5 py-1.5 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 rounded-lg text-xs font-bold transition-colors flex items-center gap-1 cursor-pointer"
                              title="Mở khóa IP này"
                            >
                              <Unlock className="w-3.5 h-3.5" />
                              <span>Mở khóa</span>
                            </button>
                          )}

                          {item.banStatus !== 'permanently_banned' && (
                            <button
                              type="button"
                              onClick={() => handlePermanentBan(item.ipAddress)}
                              className="px-2.5 py-1.5 bg-rose-50 hover:bg-rose-100 text-rose-700 rounded-lg text-xs font-bold transition-colors flex items-center gap-1 cursor-pointer"
                              title="Khóa vĩnh viễn IP này"
                            >
                              <Ban className="w-3.5 h-3.5" />
                              <span>Khóa vĩnh viễn</span>
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* MODAL: THÊM IP VÀO BLACKLIST THỦ CÔNG */}
      {isAddModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-in fade-in">
          <div className="bg-white rounded-3xl shadow-2xl border border-slate-100 max-w-md w-full overflow-hidden animate-in zoom-in-95">
            <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between bg-gradient-to-r from-rose-50 to-white">
              <div className="flex items-center gap-2.5">
                <ShieldAlert className="w-5 h-5 text-rose-600" />
                <h3 className="font-black text-slate-900 text-sm">Thêm IP Vào Blacklist</h3>
              </div>
              <button
                type="button"
                onClick={() => setIsAddModalOpen(false)}
                className="p-1 rounded-full text-slate-400 hover:text-slate-600 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleCreateBan} className="p-6 space-y-4 text-xs">
              <div>
                <label className="block font-bold text-slate-700 mb-1.5">
                  Địa chỉ IP (IPv4 hoặc IPv6) <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={newBanForm.ipAddress}
                  onChange={(e) => setNewBanForm({ ...newBanForm, ipAddress: e.target.value })}
                  placeholder="Ví dụ: 192.168.1.100 hoặc 2001:0db8:..."
                  className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl font-mono text-xs focus:border-rose-500 outline-none font-bold"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1.5">Hình thức xử phạt *</label>
                <select
                  value={newBanForm.banStatus}
                  onChange={(e) => setNewBanForm({ ...newBanForm, banStatus: e.target.value })}
                  className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold outline-none cursor-pointer"
                >
                  <option value="temp_banned">Tạm khóa (Có thời hạn)</option>
                  <option value="permanently_banned">Khóa vĩnh viễn (Permanent Ban)</option>
                  <option value="none">Chỉ thêm vào danh sách cảnh báo</option>
                </select>
              </div>

              {newBanForm.banStatus === 'temp_banned' && (
                <div>
                  <label className="block font-bold text-slate-700 mb-1.5">Thời gian tạm khóa (Giờ)</label>
                  <input
                    type="number"
                    min="1"
                    max="720"
                    value={newBanForm.durationHours}
                    onChange={(e) => setNewBanForm({ ...newBanForm, durationHours: e.target.value })}
                    className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold outline-none"
                  />
                  <p className="text-[11px] text-slate-400 mt-1">Mặc định 24 giờ. Hệ thống sẽ tự động unban khi hết hạn.</p>
                </div>
              )}

              <div>
                <label className="block font-bold text-slate-700 mb-1.5">Lý do khóa</label>
                <textarea
                  rows={3}
                  value={newBanForm.reason}
                  onChange={(e) => setNewBanForm({ ...newBanForm, reason: e.target.value })}
                  placeholder="Nhập lý do áp dụng hình phạt..."
                  className="w-full px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs outline-none"
                />
              </div>

              <div className="pt-2 flex items-center justify-end gap-2.5 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setIsAddModalOpen(false)}
                  className="px-4 py-2 border border-slate-200 rounded-xl text-slate-600 hover:bg-slate-50 font-bold transition-colors cursor-pointer"
                >
                  Hủy bỏ
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-rose-600 hover:bg-rose-700 text-white font-bold rounded-xl shadow-sm transition-all cursor-pointer"
                >
                  Xác Nhận Khóa IP
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
