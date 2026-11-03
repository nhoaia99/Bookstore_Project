import React, { useState, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { ShieldAlert, Timer, RotateCcw, Home, AlertTriangle, ArrowRight } from 'lucide-react';

/**
 * Trang chuyên dụng hiển thị lỗi HTTP 429 - Too Many Requests (Vượt quá giới hạn tần suất 100 req/min)
 */
export default function Error429Page() {
  const navigate = useNavigate();
  const location = useLocation();

  // Lấy thời gian retry từ state hoặc sessionStorage (mặc định 60 giây)
  const initialRetryAfter = location.state?.retryAfter ||
    parseInt(sessionStorage.getItem('rate_limit_retry_after') || '60', 10);

  const [timeLeft, setTimeLeft] = useState(initialRetryAfter > 0 ? initialRetryAfter : 60);
  const [clientIp, setClientIp] = useState(location.state?.ip || '127.0.0.1');

  // Đếm ngược từng giây
  useEffect(() => {
    if (timeLeft <= 0) return;

    const timer = setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          clearInterval(timer);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, [timeLeft]);

  const handleRetry = () => {
    sessionStorage.removeItem('rate_limit_retry_after');
    // Trở về trang trước đó hoặc trang chủ
    if (window.history.length > 2) {
      navigate(-1);
    } else {
      navigate('/');
    }
  };

  const progressPercent = Math.max(0, Math.min(100, ((60 - timeLeft) / 60) * 100));

  return (
    <div className="min-h-[75vh] flex items-center justify-center px-4 py-12 font-sans">
      <div className="max-w-xl w-full bg-white rounded-3xl border border-slate-200/90 shadow-xl shadow-amber-500/5 p-8 sm:p-10 text-center relative overflow-hidden">
        {/* Họa tiết nền trang trí */}
        <div className="absolute -top-24 -right-24 w-48 h-48 bg-amber-100/50 rounded-full blur-2xl pointer-events-none" />
        <div className="absolute -bottom-24 -left-24 w-48 h-48 bg-rose-100/40 rounded-full blur-2xl pointer-events-none" />

        {/* Icon & Badge 429 */}
        <div className="relative inline-block mb-6">
          <div className="w-24 h-24 rounded-3xl bg-gradient-to-tr from-amber-500 to-rose-500 text-white flex items-center justify-center mx-auto shadow-lg shadow-amber-500/25">
            <Timer className="w-12 h-12 animate-pulse" />
          </div>
          <div className="absolute -bottom-2 -right-2 px-2.5 py-0.5 rounded-full bg-slate-900 text-amber-400 text-xs font-black tracking-wider uppercase shadow-md border-2 border-white">
            HTTP 429
          </div>
        </div>

        {/* Tiêu đề */}
        <h1 className="text-2xl sm:text-3xl font-black text-slate-800 tracking-tight mb-3">
          Vượt Quá Giới Hạn Tần Suất
        </h1>
        <p className="text-slate-600 text-sm leading-relaxed mb-6">
          Hệ thống bảo mật phát hiện bạn đang gửi quá nhiều yêu cầu liên tục (vượt quá <strong>100 requests / phút</strong>). Nhằm đảm bảo ổn định và an toàn hệ thống, yêu cầu của bạn tạm thời bị tạm dừng.
        </p>

        {/* Bộ đếm ngược thời gian thử lại */}
        <div className="p-5 rounded-2xl bg-amber-50/80 border border-amber-200/70 mb-6 text-left">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-bold text-amber-800 flex items-center gap-1.5 uppercase tracking-wide">
              <AlertTriangle className="w-4 h-4 text-amber-600" />
              Thời gian mở khóa gửi yêu cầu:
            </span>
            <span className="text-lg font-black text-amber-900 font-mono">
              {timeLeft > 0 ? `${timeLeft}s` : 'Sẵn sàng!'}
            </span>
          </div>

          {/* Thanh tiến trình */}
          <div className="w-full bg-amber-200/60 rounded-full h-2.5 overflow-hidden">
            <div
              className="bg-gradient-to-r from-amber-500 to-emerald-500 h-2.5 rounded-full transition-all duration-1000 ease-linear"
              style={{ width: `${progressPercent}%` }}
            />
          </div>

          <div className="flex justify-between items-center text-[11px] text-amber-700/80 mt-2 font-medium">
            <span>Địa chỉ IP: <code className="font-mono bg-white/70 px-1.5 py-0.5 rounded border border-amber-200">{clientIp}</code></span>
            <span>Giới hạn: 100 req/60s</span>
          </div>
        </div>

        {/* Cảnh báo leo thang vi phạm (Multi-tier Ban Engine) */}
        <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/80 text-slate-500 text-xs leading-relaxed mb-8 text-left">
          <strong className="text-slate-700 block mb-0.5">Lưu ý về cơ chế xử phạt tự động:</strong>
          Nếu tiếp tục gửi request quá 100 req/phút quá 5 lần trong cùng ngày, địa chỉ IP của bạn sẽ bị tự động khóa tạm thời 24 giờ theo tiêu chuẩn bảo mật của hệ thống.
        </div>

        {/* Các nút hành động */}
        <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
          <button
            onClick={handleRetry}
            disabled={timeLeft > 0}
            className={`w-full sm:w-auto px-6 py-3 rounded-xl font-bold text-sm flex items-center justify-center gap-2 transition-all shadow-md ${
              timeLeft === 0
                ? 'bg-emerald-600 hover:bg-emerald-700 text-white shadow-emerald-600/20 cursor-pointer'
                : 'bg-slate-200 text-slate-400 cursor-not-allowed'
            }`}
          >
            <RotateCcw className="w-4 h-4" />
            <span>{timeLeft === 0 ? 'Thử lại ngay' : `Thử lại sau (${timeLeft}s)`}</span>
          </button>

          <button
            onClick={() => navigate('/')}
            className="w-full sm:w-auto px-6 py-3 rounded-xl bg-white hover:bg-slate-50 border border-slate-200 text-slate-700 font-bold text-sm flex items-center justify-center gap-2 transition cursor-pointer"
          >
            <Home className="w-4 h-4 text-slate-500" />
            <span>Về trang chủ</span>
          </button>
        </div>
      </div>
    </div>
  );
}

