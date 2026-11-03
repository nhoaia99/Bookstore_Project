import React, { useState, useEffect } from 'react';
import {
  X,
  AlertTriangle,
  CheckCircle2,
  AlertCircle,
  HelpCircle,
  Info
} from 'lucide-react';

export default function CancelOrderModal({
  isOpen,
  onClose,
  order,
  onConfirmCancel,
}) {
  const [selectedReason, setSelectedReason] = useState('');
  const [customReason, setCustomReason] = useState('');
  const [confirmCheckbox, setConfirmCheckbox] = useState(false);
  const [error, setError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Danh sách các lý do hủy phổ biến
  const CANCELLATION_REASONS = [
    {
      id: 'change_address',
      label: 'Muốn thay đổi địa chỉ nhận hàng hoặc số điện thoại',
    },
    {
      id: 'change_items',
      label: 'Muốn thay đổi số lượng hoặc thêm/bớt cuốn sách khác',
    },
    {
      id: 'found_cheaper',
      label: 'Tìm thấy sách giá tốt hơn ở nhà sách khác',
    },
    {
      id: 'payment_method',
      label: 'Muốn đổi sang phương thức thanh toán khác (VNPay/MoMo/COD)',
    },
    {
      id: 'no_longer_needed',
      label: 'Đặt nhầm hoặc tạm thời không còn nhu cầu mua nữa',
    },
    {
      id: 'other',
      label: 'Lý do khác...',
    },
  ];

  useEffect(() => {
    if (isOpen) {
      setSelectedReason('');
      setCustomReason('');
      setConfirmCheckbox(false);
      setError('');
      setIsSubmitting(false);
    }
  }, [isOpen]);

  if (!isOpen || !order) return null;

  const handleSubmit = (e) => {
    e.preventDefault();
    setError('');

    if (!selectedReason) {
      setError('Vui lòng chọn một lý do hủy đơn hàng.');
      return;
    }

    if (selectedReason === 'other' && !customReason.trim()) {
      setError('Vui lòng nhập chi tiết lý do bạn muốn hủy đơn.');
      return;
    }

    if (!confirmCheckbox) {
      setError('Vui lòng tích chọn xác nhận hủy đơn để tiếp tục.');
      return;
    }

    const finalReason =
      selectedReason === 'other'
        ? `Khác: ${customReason.trim()}`
        : CANCELLATION_REASONS.find((r) => r.id === selectedReason)?.label || 'Khách yêu cầu hủy';

    setIsSubmitting(true);
    setTimeout(() => {
      setIsSubmitting(false);
      if (onConfirmCancel) {
        onConfirmCancel(order.orderCode, finalReason);
      }
      onClose();
    }, 800);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="relative w-full max-w-md bg-white rounded-3xl shadow-2xl border border-slate-100 overflow-hidden font-sans">
        {/* Nút đóng modal */}
        <button
          type="button"
          onClick={onClose}
          className="absolute top-4 right-4 p-1.5 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-full transition-colors cursor-pointer z-10"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Header Modal */}
        <div className="p-6 border-b border-slate-100">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-rose-50 text-rose-600 flex items-center justify-center flex-shrink-0">
              <AlertTriangle className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-black text-slate-900">
                Yêu Cầu Hủy Đơn Hàng
              </h3>
              <p className="text-xs text-slate-500 font-mono">
                Mã đơn: <strong className="text-slate-800">{order.orderCode}</strong>
              </p>
            </div>
          </div>
        </div>

        {/* Nội dung form */}
        <form onSubmit={handleSubmit} className="p-6 space-y-4 text-xs">
          {/* Cảnh báo */}
          <div className="p-3 bg-amber-50 border border-amber-200 rounded-xl text-amber-800 leading-relaxed flex items-start gap-2">
            <Info className="w-4 h-4 text-amber-600 flex-shrink-0 mt-0.5" />
            <span>
              Lưu ý: Khi bạn bấm xác nhận hủy, đơn hàng sẽ không thể khôi phục lại và các mã giảm giá đã dùng sẽ hết hiệu lực.
            </span>
          </div>

          {error && (
            <div className="p-2.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 font-semibold flex items-center gap-2">
              <AlertCircle className="w-4 h-4 flex-shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {/* Danh sách lựa chọn lý do */}
          <div className="space-y-2">
            <label className="block font-bold text-slate-700">
              Chọn lý do hủy đơn *
            </label>
            <div className="space-y-1.5">
              {CANCELLATION_REASONS.map((r) => (
                <label
                  key={r.id}
                  className={`flex items-start gap-2.5 p-2.5 rounded-xl border transition-all cursor-pointer ${
                    selectedReason === r.id
                      ? 'border-rose-500 bg-rose-50/40 text-slate-900 font-semibold'
                      : 'border-slate-200 hover:border-slate-300 text-slate-600'
                  }`}
                >
                  <input
                    type="radio"
                    name="cancellationReason"
                    value={r.id}
                    checked={selectedReason === r.id}
                    onChange={(e) => {
                      setSelectedReason(e.target.value);
                      if (error) setError('');
                    }}
                    className="accent-rose-600 mt-0.5 cursor-pointer"
                  />
                  <span className="flex-1">{r.label}</span>
                </label>
              ))}
            </div>
          </div>

          {/* Ô nhập chi tiết nếu chọn lý do khác */}
          {selectedReason === 'other' && (
            <div className="space-y-1 pt-1 animate-in fade-in duration-150">
              <label className="block font-bold text-slate-700">
                Nhập chi tiết lý do của bạn *
              </label>
              <textarea
                rows="3"
                value={customReason}
                onChange={(e) => {
                  setCustomReason(e.target.value);
                  if (error) setError('');
                }}
                placeholder="Vui lòng chia sẻ thêm lý do bạn muốn hủy đơn hàng..."
                className="w-full p-2.5 rounded-xl border border-slate-200 focus:border-rose-500 outline-none font-medium text-slate-800 bg-white"
              ></textarea>
            </div>
          )}

          {/* Checkbox xác nhận */}
          <div className="pt-2 border-t border-slate-100">
            <label className="flex items-start gap-2 cursor-pointer select-none text-slate-700">
              <input
                type="checkbox"
                checked={confirmCheckbox}
                onChange={(e) => {
                  setConfirmCheckbox(e.target.checked);
                  if (error) setError('');
                }}
                className="accent-rose-600 rounded mt-0.5 cursor-pointer"
              />
              <span className="font-medium">
                Tôi hiểu và đồng ý hủy đơn hàng này cùng toàn bộ quyền lợi mã giảm giá đi kèm.
              </span>
            </label>
          </div>

          {/* Cụm nút hành động */}
          <div className="pt-3 flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              disabled={isSubmitting}
              className="px-4 py-2.5 rounded-xl border border-slate-200 text-slate-700 font-bold hover:bg-slate-50 transition-colors cursor-pointer"
            >
              Giữ Lại Đơn
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="px-5 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-extrabold transition-all shadow-md shadow-rose-600/20 cursor-pointer disabled:opacity-60 flex items-center gap-1.5"
            >
              {isSubmitting ? (
                <>
                  <span className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin"></span>
                  Đang xử lý...
                </>
              ) : (
                'Xác Nhận Hủy'
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
