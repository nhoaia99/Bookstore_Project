import React, { useState } from 'react';
import { Menu, Search, X, Command, ExternalLink } from 'lucide-react';
import Breadcrumbs from './Breadcrumbs';
import NotificationDropdown from './NotificationDropdown';
import AdminUserMenu from './AdminUserMenu';

export default function AdminTopbar({ isCollapsed, setIsMobileOpen }) {
  const [globalSearch, setGlobalSearch] = useState('');

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    if (!globalSearch.trim()) return;
    alert(`Tìm kiếm toàn cục cho: "${globalSearch.trim()}". Tính năng đang lọc dữ liệu.`);
  };

  return (
    <header className="sticky top-0 z-30 h-16 bg-white/95 backdrop-blur-md border-b border-slate-200/80 px-4 sm:px-6 flex items-center justify-between gap-4 font-sans">
      {/* CỘT TRÁI: MOBILE TOGGLE & BREADCRUMBS */}
      <div className="flex items-center gap-3 min-w-0">
        {/* Nút Hamburger menu trên Mobile */}
        <button
          type="button"
          onClick={() => setIsMobileOpen(true)}
          className="lg:hidden p-2 rounded-xl text-slate-600 hover:text-slate-900 hover:bg-slate-100 transition-colors cursor-pointer"
          title="Mở menu điều hướng"
        >
          <Menu className="w-5 h-5" />
        </button>

        {/* Breadcrumbs tự động */}
        <div className="hidden sm:block truncate">
          <Breadcrumbs />
        </div>
      </div>

      {/* CỘT GIỮA: GLOBAL QUICK SEARCH */}
      <div className="flex-1 max-w-md hidden md:block">
        <form onSubmit={handleSearchSubmit} className="relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={globalSearch}
            onChange={(e) => setGlobalSearch(e.target.value)}
            placeholder="Tìm kiếm sách, mã đơn, khách hàng... (Ctrl + K)"
            className="w-full pl-10 pr-10 py-2 rounded-xl bg-slate-100 hover:bg-slate-100/80 focus:bg-white border border-transparent focus:border-sky-500 text-xs text-slate-800 placeholder-slate-400 outline-none transition-all focus:ring-3 focus:ring-sky-100"
          />
          {globalSearch ? (
            <button
              type="button"
              onClick={() => setGlobalSearch('')}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          ) : (
            <kbd className="hidden lg:inline-flex items-center gap-0.5 absolute right-3 top-1/2 -translate-y-1/2 px-1.5 py-0.5 rounded bg-white border border-slate-200 text-[10px] text-slate-400 font-mono shadow-2xs">
              <Command className="w-2.5 h-2.5" /> K
            </kbd>
          )}
        </form>
      </div>

      {/* CỘT PHẢI: ACTIONS (VIEW CLIENT, NOTIFICATIONS, ADMIN USER) */}
      <div className="flex items-center gap-2 sm:gap-3 flex-shrink-0">
        {/* Nút xem Client Store ngoài thực tế */}
        <a
          href="http://localhost:3000"
          target="_blank"
          rel="noopener noreferrer"
          className="hidden sm:flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-200 text-slate-600 hover:text-sky-600 hover:border-sky-300 text-xs font-bold transition-colors shadow-2xs"
          title="Mở giao diện khách hàng (Client Store)"
        >
          <span>Xem Website</span>
          <ExternalLink className="w-3 h-3" />
        </a>

        {/* Chuông thông báo */}
        <NotificationDropdown />

        {/* Divider */}
        <div className="h-6 w-px bg-slate-200 mx-1 hidden sm:block" />

        {/* Admin User Profile & Dropdown Menu */}
        <AdminUserMenu />
      </div>
    </header>
  );
}
