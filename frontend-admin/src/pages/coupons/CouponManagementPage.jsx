import React, { useState, useMemo, useEffect } from 'react';
import {
  Ticket,
  Plus,
  Search,
  Filter,
  Edit3,
  Trash2,
  Calendar,
  CheckCircle2,
  Clock,
  AlertCircle,
  Copy,
  Percent,
  DollarSign,
  X,
  Check,
  Tag,
  ArrowRight,
  Loader2
} from 'lucide-react';
import adminService from '../../services/adminService';

export default function CouponManagementPage() {
  const [coupons, setCoupons] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [search, setSearch] = useState('');
  const [filterType, setFilterType] = useState('all'); // 'all' | 'percentage' | 'fixed_amount'
  const [filterStatus, setFilterStatus] = useState('all'); // 'all' | 'active' | 'inactive' | 'expired'

  // Modal State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingCoupon, setEditingCoupon] = useState(null);
  const [toastMessage, setToastMessage] = useState(null);

  // Form State
  const [formData, setFormData] = useState({
    code: '',
    title: '',
    discountType: 'fixed_amount',
    discountValue: '',
    minOrderValue: '',
    maxDiscountAmount: '',
    usageLimit: '',
    startDate: '',
    endDate: '',
    isActive: true,
  });
  const [errors, setErrors] = useState({});

  const showToast = (msg) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3000);
  };

  const loadCoupons = async () => {
    try {
      setIsLoading(true);
      const res = await adminService.getCoupons();
      const list = res?.data || (Array.isArray(res) ? res : []);
      setCoupons(list);
    } catch (err) {
      console.error('Lỗi khi tải mã giảm giá:', err);
      showToast('Không thể kết nối đến máy chủ để lấy danh sách voucher');
      setCoupons([]);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadCoupons();
  }, []);

  // Lọc Coupons
  const todayStr = new Date().toISOString().split('T')[0];
  const filteredCoupons = useMemo(() => {
    return coupons.filter((c) => {
      const matchSearch =
        (c.code || '').toLowerCase().includes(search.toLowerCase().trim()) ||
        (c.title || '').toLowerCase().includes(search.toLowerCase().trim());

      const matchType = filterType === 'all' || c.discountType === filterType;

      let matchStatus = true;
      const isExpired = c.endDate < todayStr;
      if (filterStatus === 'active') {
        matchStatus = c.isActive && !isExpired && (c.usedCount || 0) < (c.usageLimit || 999999);
      } else if (filterStatus === 'inactive') {
        matchStatus = !c.isActive;
      } else if (filterStatus === 'expired') {
        matchStatus = isExpired || (c.usedCount || 0) >= (c.usageLimit || 0);
      }

      return matchSearch && matchType && matchStatus;
    });
  }, [coupons, search, filterType, filterStatus, todayStr]);

  // Mở modal thêm mới
  const handleOpenCreateModal = () => {
    setEditingCoupon(null);
    setFormData({
      code: '',
      title: '',
      discountType: 'fixed_amount',
      discountValue: '20000',
      minOrderValue: '150000',
      maxDiscountAmount: '',
      usageLimit: '200',
      startDate: todayStr,
      endDate: '2026-12-31',
      isActive: true,
    });
    setErrors({});
    setIsModalOpen(true);
  };

  // Mở modal sửa
  const handleOpenEditModal = (coupon) => {
    setEditingCoupon(coupon);
    setFormData({
      code: coupon.code,
      title: coupon.title,
      discountType: coupon.discountType || 'fixed_amount',
      discountValue: (coupon.discountValue || 0).toString(),
      minOrderValue: (coupon.minOrderValue || 0).toString(),
      maxDiscountAmount: coupon.maxDiscountAmount ? coupon.maxDiscountAmount.toString() : '',
      usageLimit: (coupon.usageLimit || 100).toString(),
      startDate: coupon.startDate ? String(coupon.startDate).slice(0, 10) : todayStr,
      endDate: coupon.endDate ? String(coupon.endDate).slice(0, 10) : '2026-12-31',
      isActive: coupon.isActive ?? true,
    });
    setErrors({});
    setIsModalOpen(true);
  };

  // Validate form
  const validate = () => {
    const errs = {};
    if (!formData.code.trim()) {
      errs.code = 'Mã voucher không được để trống';
    } else if (/\s/.test(formData.code)) {
      errs.code = 'Mã voucher không được chứa khoảng trắng';
    }

    if (!formData.title.trim()) {
      errs.title = 'Vui lòng nhập mô tả chương trình';
    }

    const val = parseFloat(formData.discountValue);
    if (!formData.discountValue || isNaN(val) || val <= 0) {
      errs.discountValue = 'Giá trị giảm phải lớn hơn 0';
    } else if (formData.discountType === 'percentage' && (val <= 0 || val > 100)) {
      errs.discountValue = 'Phần trăm giảm giá phải từ 1% đến 100%';
    }

    const minOrder = parseFloat(formData.minOrderValue);
    if (isNaN(minOrder) || minOrder < 0) {
      errs.minOrderValue = 'Giá trị đơn tối thiểu không hợp lệ (≥ 0)';
    }

    const limit = parseInt(formData.usageLimit, 10);
    if (!formData.usageLimit || isNaN(limit) || limit <= 0) {
      errs.usageLimit = 'Giới hạn lượt dùng phải là số nguyên dương';
    }

    // Validate Ngày tháng
    if (!formData.startDate) {
      errs.startDate = 'Vui lòng chọn ngày bắt đầu';
    }
    if (!formData.endDate) {
      errs.endDate = 'Vui lòng chọn ngày kết thúc';
    } else if (formData.startDate && formData.endDate < formData.startDate) {
      errs.endDate = 'Ngày kết thúc phải diễn ra sau hoặc bằng ngày bắt đầu';
    }

    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  // Submit Modal
  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validate()) return;

    const payload = {
      code: formData.code.toUpperCase().trim(),
      title: formData.title.trim(),
      discountType: formData.discountType,
      discountValue: parseFloat(formData.discountValue),
      minOrderValue: parseFloat(formData.minOrderValue) || 0,
      maxDiscountAmount: formData.maxDiscountAmount ? parseFloat(formData.maxDiscountAmount) : null,
      usageLimit: parseInt(formData.usageLimit, 10),
      startDate: formData.startDate.includes('T') ? formData.startDate : `${formData.startDate}T00:00:00`,
      endDate: formData.endDate.includes('T') ? formData.endDate : `${formData.endDate}T23:59:59`,
      isActive: formData.isActive,
    };

    try {
      setIsSubmitting(true);
      if (editingCoupon) {
        await adminService.updateCoupon(editingCoupon.id, payload);
        showToast(`Đã cập nhật mã giảm giá [${payload.code}]!`);
      } else {
        await adminService.createCoupon(payload);
        showToast(`Đã tạo mã giảm giá mới [${payload.code}]!`);
      }
      setIsModalOpen(false);
      await loadCoupons();
    } catch (err) {
      console.error('Lỗi khi lưu mã giảm giá:', err);
      showToast('Lỗi: ' + (err.response?.data?.message || err.message));
    } finally {
      setIsSubmitting(false);
    }
  };

  // Toggle kích hoạt
  const handleToggleActive = async (couponId) => {
    try {
      await adminService.toggleCouponStatus(couponId);
      await loadCoupons();
      showToast('Đã thay đổi trạng thái kích hoạt của voucher!');
    } catch (err) {
      console.error('Lỗi khi đổi trạng thái voucher:', err);
      showToast('Lỗi: ' + (err.response?.data?.message || err.message));
    }
  };

  // Xóa mã
  const handleDelete = async (coupon) => {
    if (!window.confirm(`Bạn có chắc muốn xóa mã giảm giá "${coupon.code}"?`)) return;
    try {
      await adminService.deleteCoupon(coupon.id);
      await loadCoupons();
      showToast(`Đã xóa mã voucher [${coupon.code}]!`);
    } catch (err) {
      console.error('Lỗi khi xóa voucher:', err);
      showToast('Lỗi: ' + (err.response?.data?.message || err.message));
    }
  };

  // Copy code
  const handleCopyCode = (code) => {
    navigator.clipboard?.writeText(code);
    showToast(`Đã sao chép mã "${code}" vào clipboard!`);
  };

  // Thống kê nhanh
  const activeCount = coupons.filter((c) => c.isActive && c.endDate >= todayStr && (c.usedCount || 0) < (c.usageLimit || 999999)).length;
  const totalUses = coupons.reduce((sum, c) => sum + (c.usedCount || 0), 0);

  return (
    <div className="space-y-6 font-sans">
      {/* Toast Alert */}
      {toastMessage && (
        <div className="fixed bottom-6 right-6 z-50 bg-slate-900 text-white text-xs font-bold px-4 py-3 rounded-2xl shadow-2xl flex items-center gap-2 border border-slate-700 animate-in fade-in duration-200">
          <CheckCircle2 className="w-4 h-4 text-emerald-400" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* ========================================================= */}
      {/* 1. HEADER & SUB-KPI */}
      {/* ========================================================= */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight">
            Quản Lý Mã Khuyến Mãi
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
            Cấu hình mã giảm giá, tỷ lệ chiết khấu và hạn mức sử dụng
          </p>
        </div>

        <button
          type="button"
          onClick={handleOpenCreateModal}
          className="px-4 py-2.5 rounded-xl bg-sky-600 hover:bg-sky-700 text-white font-bold text-xs shadow-sm shadow-sky-600/20 transition-all flex items-center gap-1.5 cursor-pointer self-start sm:self-auto"
        >
          <Plus className="w-4 h-4" />
          <span>Tạo Mã Giảm Giá Mới</span>
        </button>
      </div>

      {/* Sub-KPI */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-4">
        <div className="p-3.5 rounded-2xl bg-white border border-slate-200/80 shadow-2xs flex items-center justify-between">
          <div>
            <p className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Tổng Voucher</p>
            <p className="text-xl font-black text-slate-900 mt-0.5">{coupons.length}</p>
          </div>
          <div className="p-2.5 rounded-xl bg-sky-50 text-sky-600">
            <Ticket className="w-4 h-4" />
          </div>
        </div>

        <div className="p-3.5 rounded-2xl bg-white border border-slate-200/80 shadow-2xs flex items-center justify-between">
          <div>
            <p className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Đang Hiệu Lực</p>
            <p className="text-xl font-black text-emerald-600 mt-0.5">{activeCount}</p>
          </div>
          <div className="p-2.5 rounded-xl bg-emerald-50 text-emerald-600">
            <CheckCircle2 className="w-4 h-4" />
          </div>
        </div>

        <div className="p-3.5 rounded-2xl bg-white border border-slate-200/80 shadow-2xs flex items-center justify-between">
          <div>
            <p className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Lượt Đã Áp Dụng</p>
            <p className="text-xl font-black text-indigo-600 mt-0.5">{totalUses.toLocaleString('vi-VN')}</p>
          </div>
          <div className="p-2.5 rounded-xl bg-indigo-50 text-indigo-600">
            <Tag className="w-4 h-4" />
          </div>
        </div>

        <div className="p-3.5 rounded-2xl bg-white border border-slate-200/80 shadow-2xs flex items-center justify-between">
          <div>
            <p className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Hết Hạn / Tạm Dừng</p>
            <p className="text-xl font-black text-slate-500 mt-0.5">{coupons.length - activeCount}</p>
          </div>
          <div className="p-2.5 rounded-xl bg-slate-100 text-slate-500">
            <Clock className="w-4 h-4" />
          </div>
        </div>
      </div>

      {/* ========================================================= */}
      {/* 2. FILTER & SEARCH */}
      {/* ========================================================= */}
      <div className="p-4 rounded-2xl bg-white border border-slate-200/80 shadow-xs flex flex-col sm:flex-row items-center justify-between gap-3">
        <div className="relative w-full sm:w-80">
          <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Tìm theo mã voucher hoặc tên..."
            className="w-full pl-10 pr-4 py-2 rounded-xl border border-slate-200 text-xs sm:text-sm focus:border-sky-500 focus:outline-hidden"
          />
        </div>

        <div className="flex items-center gap-2 w-full sm:w-auto">
          <select
            value={filterType}
            onChange={(e) => setFilterType(e.target.value)}
            className="px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs font-semibold text-slate-700 focus:border-sky-500 focus:outline-hidden cursor-pointer"
          >
            <option value="all">Mọi loại giảm</option>
            <option value="percentage">Giảm theo %</option>
            <option value="fixed_amount">Giảm tiền mặt (VNĐ)</option>
          </select>

          <select
            value={filterStatus}
            onChange={(e) => setFilterStatus(e.target.value)}
            className="px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs font-semibold text-slate-700 focus:border-sky-500 focus:outline-hidden cursor-pointer"
          >
            <option value="all">Tất cả tình trạng</option>
            <option value="active">Đang chạy (Active)</option>
            <option value="expired">Đã hết lượt / Hết hạn</option>
            <option value="inactive">Tạm dừng (Disabled)</option>
          </select>
        </div>
      </div>

      {/* ========================================================= */}
      {/* 3. BẢNG DỮ LIỆU VOUCHER (DATA TABLE) */}
      {/* ========================================================= */}
      <div className="rounded-2xl bg-white border border-slate-200/90 shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50/70 text-slate-500 font-bold border-b border-slate-100 uppercase tracking-wider text-[10px]">
              <tr>
                <th className="py-3 px-4">Mã Voucher</th>
                <th className="py-3 px-4">Loại & Mức Giảm</th>
                <th className="py-3 px-4">Đơn Tối Thiểu</th>
                <th className="py-3 px-4 min-w-[170px]">Lượt Dùng (Đã dùng / Giới hạn)</th>
                <th className="py-3 px-4">Thời Hạn Hiệu Lực</th>
                <th className="py-3 px-4 text-center">Kích Hoạt</th>
                <th className="py-3 px-4 text-right">Thao Tác</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-slate-700">
              {isLoading ? (
                <tr>
                  <td colSpan={7} className="py-12 text-center text-slate-400">
                    <Loader2 className="w-8 h-8 animate-spin text-sky-600 mx-auto mb-2" />
                    <p className="text-xs font-semibold">Đang tải danh sách voucher từ database...</p>
                  </td>
                </tr>
              ) : filteredCoupons.length > 0 ? (
                filteredCoupons.map((c) => {
                  const isExpired = c.endDate < todayStr;
                  const isExhausted = (c.usedCount || 0) >= (c.usageLimit || 0);
                  const usagePercent = Math.min(100, Math.round(((c.usedCount || 0) / (c.usageLimit || 1)) * 100));

                  return (
                    <tr key={c.id} className="hover:bg-slate-50/80 transition-colors">
                      {/* Mã voucher */}
                      <td className="py-3.5 px-4">
                        <div className="flex items-center gap-2">
                          <span
                            onClick={() => handleCopyCode(c.code)}
                            className="font-mono font-black text-sky-700 bg-sky-50 px-2 py-1 rounded-lg border border-sky-200/80 cursor-pointer hover:bg-sky-100 flex items-center gap-1 transition-colors"
                            title="Bấm để sao chép"
                          >
                            <span>{c.code}</span>
                            <Copy className="w-3 h-3 text-sky-500 opacity-60" />
                          </span>
                        </div>
                        <p className="text-[11px] text-slate-500 mt-1 truncate max-w-xs">{c.title}</p>
                      </td>

                      {/* Loại & Mức giảm */}
                      <td className="py-3.5 px-4">
                        {c.discountType === 'percentage' ? (
                          <div className="flex items-center gap-1.5">
                            <span className="p-1 rounded-md bg-purple-100 text-purple-700 font-black text-[11px]">
                              %{c.discountValue}
                            </span>
                            <span className="font-bold text-slate-900">
                              Giảm {c.discountValue}%
                            </span>
                          </div>
                        ) : (
                          <div className="flex items-center gap-1.5">
                            <span className="p-1 rounded-md bg-emerald-100 text-emerald-700 font-black text-[11px]">
                              VNĐ
                            </span>
                            <span className="font-bold text-emerald-700">
                              -{c.discountValue.toLocaleString('vi-VN')} đ
                            </span>
                          </div>
                        )}
                        {c.maxDiscountAmount && (
                          <span className="text-[10px] text-slate-400 block mt-0.5">
                            Tối đa: {c.maxDiscountAmount.toLocaleString('vi-VN')} đ
                          </span>
                        )}
                      </td>

                      {/* Đơn tối thiểu */}
                      <td className="py-3.5 px-4 font-bold text-slate-700">
                        {c.minOrderValue > 0 ? `${c.minOrderValue.toLocaleString('vi-VN')} đ` : '0 đ (Mọi đơn)'}
                      </td>

                      {/* Lượt dùng (Progress bar) */}
                      <td className="py-3.5 px-4">
                        <div className="flex items-center justify-between text-[11px] mb-1">
                          <span className="font-bold text-slate-800">
                            {c.usedCount} / {c.usageLimit}
                          </span>
                          <span className="text-slate-400 font-semibold">{usagePercent}%</span>
                        </div>
                        <div className="w-full bg-slate-100 rounded-full h-2 overflow-hidden">
                          <div
                            style={{ width: `${usagePercent}%` }}
                            className={`h-full rounded-full transition-all ${
                              usagePercent >= 100
                                ? 'bg-rose-500'
                                : usagePercent >= 80
                                ? 'bg-amber-500'
                                : 'bg-sky-600'
                            }`}
                          />
                        </div>
                      </td>

                      {/* Thời hạn */}
                      <td className="py-3.5 px-4">
                        <div className="text-[11px] text-slate-600 flex items-center gap-1">
                          <Calendar className="w-3.5 h-3.5 text-slate-400" />
                          <span>{c.startDate} &rarr; {c.endDate}</span>
                        </div>
                        <div className="mt-1">
                          {isExpired ? (
                            <span className="text-[10px] font-bold text-rose-600 bg-rose-50 px-2 py-0.5 rounded-full">
                              Đã hết hạn
                            </span>
                          ) : isExhausted ? (
                            <span className="text-[10px] font-bold text-amber-700 bg-amber-50 px-2 py-0.5 rounded-full">
                              Hết lượt dùng
                            </span>
                          ) : (
                            <span className="text-[10px] font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full">
                              Đang hiệu lực
                            </span>
                          )}
                        </div>
                      </td>

                      {/* Toggle Kích hoạt */}
                      <td className="py-3.5 px-4 text-center">
                        <button
                          type="button"
                          onClick={() => handleToggleActive(c.id)}
                          className={`relative inline-flex h-5 w-9 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-hidden ${
                            c.isActive ? 'bg-sky-600' : 'bg-slate-300'
                          }`}
                        >
                          <span
                            className={`pointer-events-none inline-block h-4 w-4 transform rounded-full bg-white shadow-lg ring-0 transition duration-200 ease-in-out ${
                              c.isActive ? 'translate-x-4' : 'translate-x-0'
                            }`}
                          />
                        </button>
                      </td>

                      {/* Thao tác */}
                      <td className="py-3.5 px-4 text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            type="button"
                            onClick={() => handleOpenEditModal(c)}
                            className="p-1.5 rounded-lg border border-slate-200 text-slate-600 hover:text-indigo-600 hover:border-indigo-300 transition-colors cursor-pointer"
                            title="Chỉnh sửa mã"
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                          </button>

                          <button
                            type="button"
                            onClick={() => handleDelete(c)}
                            className="p-1.5 rounded-lg border border-slate-200 text-slate-400 hover:text-rose-600 hover:border-rose-300 transition-colors cursor-pointer"
                            title="Xóa mã"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              ) : (
                <tr>
                  <td colSpan={7} className="py-10 text-center text-slate-400">
                    <Ticket className="w-8 h-8 mx-auto mb-2 opacity-40" />
                    <p className="text-xs font-bold text-slate-600">Không tìm thấy mã giảm giá nào phù hợp</p>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* ========================================================= */}
      {/* 4. MODAL THÊM MỚI / CHỈNH SỬA VOUCHER */}
      {/* ========================================================= */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-slate-900/60 backdrop-blur-xs animate-in fade-in duration-200">
          <div className="relative w-full max-w-lg bg-white rounded-3xl shadow-2xl border border-slate-100 overflow-hidden font-sans">
            <div className="px-6 py-4.5 border-b border-slate-100 flex items-center justify-between bg-slate-50/70">
              <div className="flex items-center gap-2.5">
                <div className="p-2 rounded-xl bg-sky-600 text-white">
                  <Ticket className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-black text-slate-900">
                    {editingCoupon ? 'Chỉnh Sửa Mã Giảm Giá' : 'Tạo Mã Giảm Giá Mới'}
                  </h3>
                  <p className="text-xs text-slate-400">Thiết lập điều kiện chiết khấu và thời hạn</p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setIsModalOpen(false)}
                className="p-1.5 rounded-full text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="p-6 space-y-4 text-xs max-h-[80vh] overflow-y-auto">
              {/* Code */}
              <div>
                <label className="block font-bold text-slate-700 uppercase tracking-wider mb-1">
                  Mã Voucher (Code) <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  value={formData.code}
                  onChange={(e) => setFormData({ ...formData, code: e.target.value.toUpperCase() })}
                  placeholder="Vd: BOOKSTORE20"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 font-mono font-bold text-sm focus:border-sky-500 focus:outline-hidden"
                />
                {errors.code && <p className="mt-1 text-rose-500 font-medium">{errors.code}</p>}
              </div>

              {/* Title */}
              <div>
                <label className="block font-bold text-slate-700 uppercase tracking-wider mb-1">
                  Mô Tả Chương Trình <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  value={formData.title}
                  onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                  placeholder="Vd: Giảm 20K cho mọi đơn từ 150K"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 focus:border-sky-500 focus:outline-hidden"
                />
                {errors.title && <p className="mt-1 text-rose-500 font-medium">{errors.title}</p>}
              </div>

              {/* Loại giảm */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 uppercase tracking-wider mb-1">
                    Loại Giảm Giá
                  </label>
                  <select
                    value={formData.discountType}
                    onChange={(e) => setFormData({ ...formData, discountType: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 font-bold focus:border-sky-500 focus:outline-hidden"
                  >
                    <option value="fixed_amount">Tiền Cố Định (VNĐ)</option>
                    <option value="percentage">Phần Trăm (%)</option>
                  </select>
                </div>

                <div>
                  <label className="block font-bold text-slate-700 uppercase tracking-wider mb-1">
                    Giá Trị Giảm <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="number"
                    value={formData.discountValue}
                    onChange={(e) => setFormData({ ...formData, discountValue: e.target.value })}
                    placeholder={formData.discountType === 'percentage' ? '10' : '20000'}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 font-bold focus:border-sky-500 focus:outline-hidden"
                  />
                  {errors.discountValue && <p className="mt-1 text-rose-500 font-medium">{errors.discountValue}</p>}
                </div>
              </div>

              {/* Đơn tối thiểu & Giảm tối đa */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 uppercase tracking-wider mb-1">
                    Đơn Tối Thiểu (VNĐ)
                  </label>
                  <input
                    type="number"
                    value={formData.minOrderValue}
                    onChange={(e) => setFormData({ ...formData, minOrderValue: e.target.value })}
                    placeholder="150000"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 focus:border-sky-500 focus:outline-hidden"
                  />
                  {errors.minOrderValue && <p className="mt-1 text-rose-500 font-medium">{errors.minOrderValue}</p>}
                </div>

                <div>
                  <label className="block font-bold text-slate-700 uppercase tracking-wider mb-1">
                    Giảm Tối Đa (VNĐ)
                  </label>
                  <input
                    type="number"
                    value={formData.maxDiscountAmount}
                    onChange={(e) => setFormData({ ...formData, maxDiscountAmount: e.target.value })}
                    placeholder="50000 (nếu có)"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 focus:border-sky-500 focus:outline-hidden"
                  />
                </div>
              </div>

              {/* Giới hạn lượt dùng */}
              <div>
                <label className="block font-bold text-slate-700 uppercase tracking-wider mb-1">
                  Giới Hạn Lượt Sử Dụng <span className="text-rose-500">*</span>
                </label>
                <input
                  type="number"
                  value={formData.usageLimit}
                  onChange={(e) => setFormData({ ...formData, usageLimit: e.target.value })}
                  placeholder="500"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 focus:border-sky-500 focus:outline-hidden"
                />
                {errors.usageLimit && <p className="mt-1 text-rose-500 font-medium">{errors.usageLimit}</p>}
              </div>

              {/* Ngày bắt đầu - Ngày kết thúc (validate ngày hợp lệ) */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 uppercase tracking-wider mb-1">
                    Ngày Bắt Đầu <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="date"
                    value={formData.startDate}
                    onChange={(e) => setFormData({ ...formData, startDate: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 focus:border-sky-500 focus:outline-hidden"
                  />
                  {errors.startDate && <p className="mt-1 text-rose-500 font-medium">{errors.startDate}</p>}
                </div>

                <div>
                  <label className="block font-bold text-slate-700 uppercase tracking-wider mb-1">
                    Ngày Kết Thúc <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="date"
                    value={formData.endDate}
                    onChange={(e) => setFormData({ ...formData, endDate: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 focus:border-sky-500 focus:outline-hidden"
                  />
                  {errors.endDate && <p className="mt-1 text-rose-500 font-medium">{errors.endDate}</p>}
                </div>
              </div>

              <div className="pt-2 flex items-center justify-between border-t border-slate-100">
                <label className="flex items-center gap-2 cursor-pointer font-bold text-slate-700">
                  <input
                    type="checkbox"
                    checked={formData.isActive}
                    onChange={(e) => setFormData({ ...formData, isActive: e.target.checked })}
                    className="rounded border-slate-300 text-sky-600 focus:ring-sky-500"
                  />
                  <span>Kích hoạt voucher ngay lập tức</span>
                </label>

                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => setIsModalOpen(false)}
                    className="px-4 py-2 rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-100 font-bold transition-colors cursor-pointer"
                  >
                    Hủy
                  </button>
                  <button
                    type="submit"
                    className="px-5 py-2 rounded-xl bg-sky-600 hover:bg-sky-700 text-white font-bold transition-colors cursor-pointer shadow-xs"
                  >
                    {editingCoupon ? 'Lưu Thay Đổi' : 'Tạo Voucher'}
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
