import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Timer, RotateCcw, LayoutDashboard, AlertTriangle } from 'lucide-react';

export default function Error429AdminPage() {
  const navigate = useNavigate();
  const initialRetryAfter = parseInt(sessionStorage.getItem('admin_rate_limit_retry_after') || '60', 10);
  const [timeLeft, setTimeLeft] = useState(initialRetryAfter > 0 ? initialRetryAfter : 60);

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
    sessionStorage.removeItem('admin_rate_limit_retry_after');
    navigate('/admin/dashboard');
  };

  const progressPercent = Math.max(0, Math.min(100, ((60 - timeLeft) / 60) * 100));

  return (
    <div className="min-h-screen bg-slate-900 flex items-center justify-center px-4 font-sans text-slate-100">
      <div className="max-w-md w-full bg-slate-800 border border-slate-700/80 rounded-3xl p-8 text-center shadow-2xl relative overflow-hidden">
        <div className="w-20 h-20 rounded-2xl bg-gradient-to-tr from-amber-500 to-rose-500 text-white flex items-center justify-center mx-auto mb-5 shadow-lg shadow-amber-500/30">
          <Timer className="w-10 h-10 animate-pulse" />
        </div>

        <div className="inline-block px-3 py-1 rounded-full bg-amber-500/20 text-amber-400 text-xs font-black uppercase tracking-wider mb-3 border border-amber-500/30">
          HTTP 429 - Rate Limit Exceeded
        </div>

        <h1 className="text-2xl font-black text-white mb-2">Quá Nhiều Yêu Cầu Quản Trị</h1>
        <p className="text-slate-400 text-xs leading-relaxed mb-6">
          Hệ thống bảo mật phát hiện tài khoản hoặc IP đang gửi quá <strong>100 requests / phút</strong>. Yêu cầu quản trị bị tạm dừng nhằm đảm bảo an toàn máy chủ.
        </p>

        {/* Bộ đếm lùi */}
        <div className="p-4 rounded-2xl bg-slate-900/80 border border-slate-700 mb-6 text-left">
          <div className="flex justify-between items-center mb-2">
            <span className="text-xs text-amber-400 font-bold flex items-center gap-1.5 uppercase tracking-wide">
              <AlertTriangle className="w-3.5 h-3.5" />
              Mở khóa sau:
            </span>
            <span className="text-lg font-black text-white font-mono">{timeLeft > 0 ? `${timeLeft}s` : 'Sẵn sàng!'}</span>
          </div>
          <div className="w-full bg-slate-700 rounded-full h-2 overflow-hidden mb-2">
            <div
              className="bg-gradient-to-r from-amber-500 to-emerald-400 h-2 rounded-full transition-all duration-1000 ease-linear"
              style={{ width: `${progressPercent}%` }}
            />
          </div>
          <p className="text-[11px] text-slate-500 font-medium">Giới hạn tiêu chuẩn: 100 requests / 60 giây</p>
        </div>

        <div className="flex gap-3 justify-center">
          <button
            onClick={handleRetry}
            disabled={timeLeft > 0}
            className={`flex-1 py-2.5 rounded-xl font-bold text-xs flex items-center justify-center gap-2 transition ${
              timeLeft === 0
                ? 'bg-emerald-600 hover:bg-emerald-500 text-white cursor-pointer'
                : 'bg-slate-700 text-slate-500 cursor-not-allowed'
            }`}
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Thử lại ngay</span>
          </button>
          <button
            onClick={() => navigate('/admin/dashboard')}
            className="flex-1 py-2.5 rounded-xl bg-slate-700 hover:bg-slate-600 text-slate-200 font-bold text-xs flex items-center justify-center gap-2 transition cursor-pointer"
          >
            <LayoutDashboard className="w-3.5 h-3.5" />
            <span>Dashboard</span>
          </button>
        </div>
      </div>
    </div>
  );
}

