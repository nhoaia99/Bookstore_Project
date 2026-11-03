import React from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { ShieldBan, AlertOctagon, RotateCcw, Home, ExternalLink } from 'lucide-react';

/**
 * Trang chuyên dụng hiển thị lỗi HTTP 403 - IP Banned do vi phạm tiêu chuẩn bảo mật hệ thống
 */
export default function Error403Page() {
  const navigate = useNavigate();
  const location = useLocation();

  const errorMessage = location.state?.message ||
    sessionStorage.getItem('banned_ip_message') ||
    'Địa chỉ IP của bạn đã bị khóa do vi phạm tiêu chuẩn bảo mật hệ thống.';

  const ipAddress = location.state?.ip || '127.0.0.1';

  return (
    <div className="min-h-[75vh] flex items-center justify-center px-4 py-12 font-sans">
      <div className="max-w-xl w-full bg-white rounded-3xl border border-rose-200 shadow-xl shadow-rose-500/10 p-8 sm:p-10 text-center relative overflow-hidden">
        {/* Họa tiết trang trí */}
        <div className="absolute -top-24 -right-24 w-48 h-48 bg-rose-100/50 rounded-full blur-2xl pointer-events-none" />

        {/* Icon & Badge 403 */}
        <div className="relative inline-block mb-6">
          <div className="w-24 h-24 rounded-3xl bg-gradient-to-tr from-rose-600 to-red-700 text-white flex items-center justify-center mx-auto shadow-lg shadow-rose-600/30">
            <ShieldBan className="w-12 h-12" />
          </div>
          <div className="absolute -bottom-2 -right-2 px-2.5 py-0.5 rounded-full bg-slate-900 text-rose-400 text-xs font-black tracking-wider uppercase shadow-md border-2 border-white">
            HTTP 403
          </div>
        </div>

        {/* Tiêu đề */}
        <h1 className="text-2xl sm:text-3xl font-black text-slate-800 tracking-tight mb-3">
          Truy Cập Bị Chặn
        </h1>

        {/* Khung thông điệp vi phạm từ Backend */}
        <div className="p-4 rounded-2xl bg-rose-50 border border-rose-200 text-rose-800 text-sm font-semibold mb-6 flex items-start gap-3 text-left">
          <AlertOctagon className="w-5 h-5 text-rose-600 flex-shrink-0 mt-0.5" />
          <div className="space-y-1">
            <p>{errorMessage}</p>
            <p className="text-xs text-rose-600/80 font-normal">
              Động cơ bảo mật (Multi-tier Ban Engine) đã ghi nhận địa chỉ IP của bạn vượt quá số lần vi phạm tần suất trong ngày.
            </p>
          </div>
        </div>

        {/* Hướng dẫn mở khóa */}
        <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-600 text-left space-y-2 mb-8">
          <p className="font-bold text-slate-700">Các phương án mở khóa:</p>
          <ul className="list-disc list-inside space-y-1 text-slate-500">
            <li>Nếu là khóa tạm thời (temp_banned 24h): Hệ thống sẽ tự động mở khóa khi hết hạn.</li>
            <li>Nếu là Quản trị viên: Đăng nhập tài khoản Admin và vào mục <strong>Bảo Mật & Quản Lý IP</strong> để mở khóa thủ công.</li>
            <li>Nếu đang kiểm thử Database: Chạy lệnh SQL: <code className="bg-slate-200 text-slate-800 px-1 py-0.5 rounded font-mono text-[11px]">DELETE FROM ip_blacklist WHERE ip_address = '{ipAddress}';</code></li>
          </ul>
        </div>

        {/* Nút hành động */}
        <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
          <a
            href="http://localhost:3001/admin/security/ip-management"
            target="_blank"
            rel="noreferrer"
            className="w-full sm:w-auto px-6 py-3 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-bold text-sm flex items-center justify-center gap-2 transition shadow-md shadow-slate-900/15"
          >
            <span>Mở Bảng Quản Trị IP</span>
            <ExternalLink className="w-4 h-4 text-slate-400" />
          </a>

          <button
            onClick={() => window.location.reload()}
            className="w-full sm:w-auto px-6 py-3 rounded-xl bg-white hover:bg-slate-50 border border-slate-200 text-slate-700 font-bold text-sm flex items-center justify-center gap-2 transition"
          >
            <RotateCcw className="w-4 h-4 text-slate-500" />
            <span>Thử tải lại</span>
          </button>
        </div>
      </div>
    </div>
  );
}

