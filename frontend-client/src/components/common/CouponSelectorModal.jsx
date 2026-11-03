import React, { useState, useEffect } from 'react';
import {
  X,
  Ticket,
  Check,
  Clock,
  Sparkles,
  AlertCircle,
  Copy,
  Info,
  ChevronRight,
  Truck
} from 'lucide-react';
import couponService from '../../services/couponService';

export default function CouponSelectorModal({
  isOpen,
  onClose,
  orderAmount = 0,
  appliedCoupon = null,
  onSelectCoupon,
  onRemoveCoupon,
}) {
  const [coupons, setCoupons] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  const [activeTab, setActiveTab] = useState('all'); // 'all' | 'discount' | 'shipping'
  const [manualCode, setManualCode] = useState('');
  const [manualError, setManualError] = useState('');
  const [copiedCode, setCopiedCode] = useState('');

  useEffect(() => {
    if (isOpen) {
      const fetchCoupons = async () => {
        setIsLoading(true);
        try {
          const data = await couponService.getActiveCoupons();
          setCoupons(data);
        } catch (err) {
          console.warn('[CouponSelectorModal] Lỗi lấy voucher:', err.message);
        } finally {
          setIsLoading(false);
        }
      };
      fetchCoupons();
    }
  }, [isOpen]);

  if (!isOpen) return null;

  // Lọc voucher theo Tab
  const filteredCoupons = coupons.filter((coupon) => {
    if (activeTab === 'all') return true;
    return coupon.category === activeTab;
  });

  const handleManualApply = async (e) => {
    e.preventDefault();
    setManualError('');
    if (!manualCode.trim()) {
      setManualError('Vui lòng nhập mã giảm giá.');
      return;
    }

    try {
      const res = await couponService.validateCoupon(manualCode.trim().toUpperCase(), orderAmount);
      if (res.valid && res.coupon) {
        onSelectCoupon(res.coupon);
        setManualCode('');
        onClose();
      } else {
        setManualError(res.message || 'Mã giảm giá không hợp lệ.');
      }
    } catch (err) {
      setManualError(err.response?.data?.message || 'Mã giảm giá không tồn tại hoặc đã hết hạn.');
    }
  };

  const handleCopyCode = (code, e) => {
    e.stopPropagation();
    navigator.clipboard.writeText(code);
    setCopiedCode(code);
    setTimeout(() => setCopiedCode(''), 2000);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="relative w-full max-w-lg bg-white rounded-3xl shadow-2xl border border-slate-100 overflow-hidden font-sans flex flex-col max-h-[85vh]">
        {/* Header Modal */}
        <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between flex-shrink-0">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center">
              <Ticket className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-base font-black text-slate-900">
                Chọn BookStore Voucher
              </h3>
              <p className="text-[11px] text-slate-400">
                Đơn hàng hiện tại: <strong className="text-sky-600">{orderAmount.toLocaleString('vi-VN')} đ</strong>
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-full transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Khung nhập mã thủ công */}
        <div className="px-6 pt-4 pb-2 flex-shrink-0">
          <form onSubmit={handleManualApply} className="flex gap-2 text-xs">
            <input
              type="text"
              value={manualCode}
              onChange={(e) => {
                setManualCode(e.target.value.toUpperCase());
                if (manualError) setManualError('');
              }}
              placeholder="Nhập mã voucher (ví dụ: BOOKSTORE20)..."
              className="flex-1 px-3.5 py-2.5 border border-slate-200 rounded-xl font-bold uppercase tracking-wider text-slate-800 outline-none focus:border-sky-500 bg-slate-50"
            />
            <button
              type="submit"
              className="px-5 py-2.5 bg-sky-600 hover:bg-sky-700 text-white font-bold rounded-xl transition-colors cursor-pointer"
            >
              Áp Dụng
            </button>
          </form>

          {manualError && (
            <p className="text-[11px] text-rose-600 font-semibold mt-1.5 flex items-center gap-1">
              <AlertCircle className="w-3.5 h-3.5 flex-shrink-0" />
              {manualError}
            </p>
          )}

          {/* Filter Tabs */}
          <div className="flex items-center gap-2 mt-4 border-b border-slate-100 pb-2 text-xs">
            <button
              type="button"
              onClick={() => setActiveTab('all')}
              className={`px-3 py-1.5 rounded-xl font-bold transition-all cursor-pointer ${
                activeTab === 'all'
                  ? 'bg-slate-900 text-white'
                  : 'text-slate-500 hover:bg-slate-100'
              }`}
            >
              Tất cả ({coupons.length})
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('discount')}
              className={`px-3 py-1.5 rounded-xl font-bold transition-all cursor-pointer ${
                activeTab === 'discount'
                  ? 'bg-slate-900 text-white'
                  : 'text-slate-500 hover:bg-slate-100'
              }`}
            >
              Giảm giá sách
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('shipping')}
              className={`px-3 py-1.5 rounded-xl font-bold transition-all cursor-pointer flex items-center gap-1 ${
                activeTab === 'shipping'
                  ? 'bg-slate-900 text-white'
                  : 'text-slate-500 hover:bg-slate-100'
              }`}
            >
              <Truck className="w-3.5 h-3.5" /> Miễn phí ship
            </button>
          </div>
        </div>

        {/* Danh sách voucher cuộn */}
        <div className="px-6 py-3 space-y-3 overflow-y-auto flex-1">
          {filteredCoupons.map((coupon) => {
            const isEligible = orderAmount >= coupon.minOrderValue;
            const isSelected = appliedCoupon?.code === coupon.code;
            const amountNeeded = Math.max(0, coupon.minOrderValue - orderAmount);

            return (
              <div
                key={coupon.id}
                className={`relative rounded-2xl border transition-all p-3.5 flex items-start justify-between gap-3 ${
                  isSelected
                    ? 'border-sky-500 bg-sky-50/50 shadow-sm'
                    : isEligible
                    ? 'border-slate-200 hover:border-sky-300 bg-white'
                    : 'border-slate-200/60 bg-slate-50/70 opacity-75'
                }`}
              >
                {/* Cột thông tin voucher */}
                <div className="flex-1 min-w-0 space-y-1 text-xs">
                  <div className="flex items-center gap-2">
                    <span className="font-black text-slate-800 text-sm font-mono tracking-wide">
                      {coupon.code}
                    </span>
                    <button
                      type="button"
                      onClick={(e) => handleCopyCode(coupon.code, e)}
                      title="Sao chép mã"
                      className="text-slate-400 hover:text-sky-600 transition-colors p-1"
                    >
                      {copiedCode === coupon.code ? (
                        <Check className="w-3.5 h-3.5 text-emerald-600" />
                      ) : (
                        <Copy className="w-3.5 h-3.5" />
                      )}
                    </button>
                    {isSelected && (
                      <span className="px-2 py-0.5 rounded-full bg-sky-600 text-white text-[10px] font-bold">
                        Đang chọn
                      </span>
                    )}
                  </div>

                  <p className="font-bold text-slate-800">{coupon.title}</p>
                  <p className="text-[11px] text-slate-500 leading-tight">
                    {coupon.description}
                  </p>

                  <div className="flex items-center gap-2 text-[10px] text-slate-400 pt-1">
                    <span className="flex items-center gap-1">
                      <Clock className="w-3 h-3" /> HSD: {coupon.endDate}
                    </span>
                    <span>•</span>
                    <span>Đơn tối thiểu {coupon.minOrderValue.toLocaleString('vi-VN')}đ</span>
                  </div>

                  {/* Cảnh báo chưa đủ điều kiện */}
                  {!isEligible && (
                    <div className="pt-1.5">
                      <p className="text-[11px] text-amber-700 font-semibold flex items-center gap-1">
                        <AlertCircle className="w-3 h-3 flex-shrink-0" />
                        Mua thêm {amountNeeded.toLocaleString('vi-VN')}đ để sử dụng mã này
                      </p>
                    </div>
                  )}
                </div>

                {/* Nút hành động Áp dụng */}
                <div className="flex-shrink-0 pt-1">
                  {isEligible ? (
                    isSelected ? (
                      <button
                        type="button"
                        onClick={() => {
                          if (onRemoveCoupon) onRemoveCoupon();
                        }}
                        className="px-3 py-1.5 border border-rose-300 text-rose-600 hover:bg-rose-50 text-xs font-bold rounded-xl transition-colors cursor-pointer"
                      >
                        Bỏ chọn
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => {
                          onSelectCoupon(coupon);
                          onClose();
                        }}
                        className="px-4 py-1.5 bg-sky-600 hover:bg-sky-700 text-white text-xs font-bold rounded-xl transition-colors shadow-xs cursor-pointer hover:scale-105"
                      >
                        Áp Dụng
                      </button>
                    )
                  ) : (
                    <button
                      type="button"
                      disabled
                      className="px-3 py-1.5 bg-slate-200 text-slate-400 text-xs font-bold rounded-xl cursor-not-allowed"
                    >
                      Chưa đủ
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        {/* Footer Modal */}
        <div className="px-6 py-3 border-t border-slate-100 flex items-center justify-between bg-slate-50 flex-shrink-0 text-xs">
          <span className="text-slate-500">
            {appliedCoupon ? (
              <span>
                Đang áp dụng: <strong className="text-slate-800">{appliedCoupon.code}</strong>
              </span>
            ) : (
              'Chưa áp dụng voucher nào'
            )}
          </span>

          <div className="flex items-center gap-2">
            {appliedCoupon && (
              <button
                type="button"
                onClick={() => {
                  if (onRemoveCoupon) onRemoveCoupon();
                }}
                className="text-rose-600 font-bold hover:underline cursor-pointer"
              >
                Hủy áp dụng
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 bg-slate-800 hover:bg-slate-900 text-white font-bold rounded-xl transition-colors cursor-pointer"
            >
              Đóng
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
