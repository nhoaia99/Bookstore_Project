import React from 'react';
import { Link } from 'react-router-dom';
import { AlertTriangle, Home, ArrowLeft } from 'lucide-react';

export default function NotFoundAdminPage() {
  return (
    <div className="min-h-[70vh] flex flex-col items-center justify-center text-center p-6 font-sans">
      <div className="w-16 h-16 rounded-2xl bg-amber-100 text-amber-600 flex items-center justify-center mb-4 shadow-xs">
        <AlertTriangle className="w-8 h-8" />
      </div>
      <h1 className="text-3xl font-black text-slate-800 tracking-tight">404</h1>
      <h2 className="text-base font-bold text-slate-700 mt-1 mb-2">Trang Quản Trị Không Tồn Tại</h2>
      <p className="text-xs text-slate-400 max-w-sm mb-6">
        Liên kết bạn vừa truy cập không tồn tại hoặc đã được di chuyển trong hệ thống quản lý.
      </p>
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={() => window.history.back()}
          className="px-4 py-2 rounded-xl border border-slate-200 text-slate-700 hover:bg-slate-50 text-xs font-bold transition-colors cursor-pointer flex items-center gap-1.5"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Quay lại</span>
        </button>
        <Link
          to="/admin/dashboard"
          className="px-4 py-2 rounded-xl bg-sky-600 hover:bg-sky-700 text-white text-xs font-bold transition-colors shadow-xs flex items-center gap-1.5"
        >
          <Home className="w-3.5 h-3.5" />
          <span>Về Dashboard</span>
        </Link>
      </div>
    </div>
  );
}
