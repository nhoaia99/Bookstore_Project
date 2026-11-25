import React, { useState, useEffect } from 'react';
import { Outlet } from 'react-router-dom';
import AdminSidebar from '../components/common/AdminSidebar';
import AdminTopbar from '../components/common/AdminTopbar';
import AdminChatBot  from "../components/common/AdminChatBot";
import { AdminNotificationProvider } from "../context/AdminNotificationContext";

export default function AdminLayout() {
  // Trạng thái thu gọn sidebar (lưu trong localStorage)
  const [isCollapsed, setIsCollapsed] = useState(() => {
    return localStorage.getItem('admin_sidebar_collapsed') === 'true';
  });

  const [isMobileOpen, setIsMobileOpen] = useState(false);

  useEffect(() => {
    localStorage.setItem('admin_sidebar_collapsed', isCollapsed);
  }, [isCollapsed]);

  return (
    <AdminNotificationProvider>
      <div className="min-h-screen bg-slate-50 font-sans text-slate-900 flex">
        {/* 1. SIDEBAR ĐIỀU HƯỚNG ĐA CẤP */}
        <AdminSidebar
            isCollapsed={isCollapsed}
            setIsCollapsed={setIsCollapsed}
            isMobileOpen={isMobileOpen}
            setIsMobileOpen={setIsMobileOpen}
        />

        {/* 2. MAIN WRAPPER (TOPBAR + CONTENT + FOOTER) */}
        <div
            className={`flex-1 flex flex-col min-w-0 transition-all duration-300 ease-in-out ${
                isCollapsed ? 'lg:pl-20' : 'lg:pl-64'
            }`}
        >
          {/* TOPBAR */}
          <AdminTopbar
              isCollapsed={isCollapsed}
              setIsMobileOpen={setIsMobileOpen}
          />

          {/* CONTENT AREA */}
          <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto">
            <Outlet />
          </main>

          {/* FOOTER */}
          <footer className="h-12 border-t border-slate-200/80 bg-white/80 px-6 flex items-center justify-between text-xs text-slate-500">
            <p>© 2026 BookStore Management System. Dành riêng cho Quản trị viên & Nhân viên.</p>
            <div className="flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
              <span className="font-semibold text-slate-700">Máy chủ API: Trực tuyến</span>
            </div>
          </footer>
        </div>

        {/* Trợ lý Thống kê & Quản trị AI hiển thị nổi ở góc màn hình */}
        <AdminChatBot />
      </div>
    </AdminNotificationProvider>
  );
}