import React from 'react';
import { useNavigate } from 'react-router-dom';
import { ShieldBan, AlertOctagon, RotateCcw } from 'lucide-react';

export default function Error403AdminPage() {
  const navigate = useNavigate();
  const errorMessage = sessionStorage.getItem('admin_banned_ip_message') ||
    'Địa chỉ IP của bạn đã bị khóa do vi phạm tiêu chuẩn bảo mật hệ thống.';

  return (
    <div className="min-h-screen bg-slate-900 flex items-center justify-center px-4 font-sans text-slate-100">
      <div className="max-w-md w-full bg-slate-800 border border-rose-900/50 rounded-3xl p-8 text-center shadow-2xl relative overflow-hidden">
        <div className="w-20 h-20 rounded-2xl bg-gradient-to-tr from-rose-600 to-red-700 text-white flex items-center justify-center mx-auto mb-5 shadow-lg shadow-rose-600/30">
          <ShieldBan className="w-10 h-10" />
        </div>

        <div className="inline-block px-3 py-1 rounded-full bg-rose-500/20 text-rose-400 text-xs font-black uppercase tracking-wider mb-3 border border-rose-500/30">
          HTTP 403 - IP Banned
        </div>

        <h1 className="text-2xl font-black text-white mb-2">Truy Cập Quản Trị Bị Khóa</h1>

        <div className="p-4 rounded-2xl bg-rose-950/60 border border-rose-800/80 text-rose-200 text-xs mb-6 text-left flex items-start gap-2.5">
          <AlertOctagon className="w-4 h-4 text-rose-400 flex-shrink-0 mt-0.5" />
          <span>{errorMessage}</span>
        </div>

        <p className="text-slate-400 text-xs leading-relaxed mb-6">
          Địa chỉ IP này đã vượt quá ngưỡng vi phạm cho phép và bị khóa bởi động cơ bảo mật tự động. Vui lòng liên hệ Trưởng nhóm kỹ thuật hoặc mở khóa bằng lệnh CSDL:
          <br />
          <code className="block mt-2 bg-slate-950 p-2 rounded text-emerald-400 font-mono text-[11px] text-left overflow-x-auto">
            DELETE FROM ip_blacklist WHERE ip_address = '127.0.0.1';
          </code>
        </p>

        <button
          onClick={() => window.location.reload()}
          className="w-full py-2.5 rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-bold text-xs flex items-center justify-center gap-2 transition cursor-pointer"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          <span>Thử tải lại</span>
        </button>
      </div>
    </div>
  );
}

