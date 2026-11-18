import React, { useState } from 'react';
import { AlertTriangle, X, Send } from 'lucide-react';

const PRESET_REASONS = [
  'Quá thời gian dự kiến nhưng chưa thấy bưu tá liên hệ giao hàng',
  'Trạng thái đơn báo đang vận chuyển lâu nhưng tôi chưa nhận được sách',
  'Bưu tá hẹn giao lại nhưng chưa thấy giao tới',
  'Địa chỉ / Số điện thoại nhận hàng cần hỗ trợ kiểm tra lại',
];

export default function DeliveryIssueModal({ isOpen, onClose, order, onSubmitIssue }) {
  const [selectedReason, setSelectedReason] = useState(PRESET_REASONS[0]);
  const [customNote, setCustomNote] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  if (!isOpen || !order) return null;

  const handleConfirm = async (e) => {
    e.preventDefault();
    const finalReason = customNote.trim()
      ? `${selectedReason} (${customNote.trim()})`
      : selectedReason;
    setIsSubmitting(true);
    try {
      await onSubmitIssue(order, finalReason);
      setCustomNote('');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in duration-150 font-sans">
      <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl border border-slate-100 space-y-5">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-amber-100 text-amber-600 flex items-center justify-center shrink-0">
              <AlertTriangle className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-black text-slate-900">
                Báo Chưa Nhận Được Hàng
              </h3>
              <p className="text-xs text-slate-500">
                Mã đơn: <span className="font-mono font-bold text-sky-600">{order.orderCode}</span>
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-xl text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-3.5 rounded-2xl bg-amber-50/80 border border-amber-200/80 text-xs text-amber-900 leading-relaxed">
          Khi bạn gửi phản hồi này, hệ thống sẽ <strong>tạm dừng tự động hoàn tất đơn hàng (7 ngày)</strong> và thông báo ngay cho bộ phận CSKH để kiểm tra với đơn vị vận chuyển.
        </div>

        <form onSubmit={handleConfirm} className="space-y-4">
          <div className="space-y-2">
            <label className="block text-xs font-bold text-slate-700">
              Chọn tình trạng bạn đang gặp phải:
            </label>
            <div className="space-y-2">
              {PRESET_REASONS.map((r, idx) => (
                <label
                  key={idx}
                  className={`flex items-start gap-2.5 p-3 rounded-xl border text-xs cursor-pointer transition-all ${
                    selectedReason === r
                      ? 'border-amber-500 bg-amber-50/50 font-semibold text-slate-900'
                      : 'border-slate-200 hover:bg-slate-50 text-slate-600'
                  }`}
                >
                  <input
                    type="radio"
                    name="delivery_issue_reason"
                    checked={selectedReason === r}
                    onChange={() => setSelectedReason(r)}
                    className="mt-0.5 accent-amber-600"
                  />
                  <span>{r}</span>
                </label>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1.5">
              Ghi chú thêm cho Shop (tùy chọn):
            </label>
            <textarea
              rows={2}
              value={customNote}
              onChange={(e) => setCustomNote(e.target.value)}
              placeholder="Nhập thêm chi tiết (ví dụ: khung giờ bạn có thể nhận hàng)..."
              className="w-full px-3.5 py-2.5 text-xs border border-slate-200 rounded-xl focus:border-amber-500 outline-none resize-none"
            />
          </div>

          <div className="flex items-center justify-end gap-2.5 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2.5 rounded-xl border border-slate-200 text-xs font-bold text-slate-600 hover:bg-slate-50 cursor-pointer"
            >
              Đóng
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="px-4 py-2.5 rounded-xl bg-amber-600 hover:bg-amber-700 disabled:opacity-50 text-white text-xs font-bold flex items-center gap-1.5 shadow-sm cursor-pointer"
            >
              <Send className="w-3.5 h-3.5" />
              <span>{isSubmitting ? 'Đang gửi...' : 'Gửi Phản Hồi Cho Shop'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
