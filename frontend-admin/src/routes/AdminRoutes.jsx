import React from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import AdminLayout from '../layouts/AdminLayout';
import ProtectedRoute from './ProtectedRoute';

// Import các trang Quản trị
import DashboardOverview from '../pages/dashboard/DashboardOverview';
import BookListPage from '../pages/books/BookListPage';
import CategoryManagePage from '../pages/books/CategoryManagePage';
import AuthorManagePage from '../pages/books/AuthorManagePage';
import PublisherManagePage from '../pages/books/PublisherManagePage';
import OrderListPage from '../pages/orders/OrderListPage';
import OrderDetailPage from '../pages/orders/OrderDetailAdminPage';
import TransactionManagePage from '../pages/transactions/TransactionManagePage';
import CouponManagePage from '../pages/coupons/CouponManagePage';
import ReviewModerationPage from '../pages/reviews/ReviewModerationPage';
import SupportChatPage from '../pages/support/SupportChatPage';
import UserListPage from '../pages/users/UserListPage';
import CustomerDetailPage from '../pages/users/CustomerDetailPage';
import ReportPage from '../pages/reports/ReportPage';
import SettingPage from '../pages/settings/SettingPage';
import IpManagementPage from '../pages/security/IpManagementPage';
import UserTrackingLogsPage from '../pages/security/UserTrackingLogsPage';
import RecommendationMatrixPage from '../pages/recommendation/RecommendationMatrixPage';
import Error429AdminPage from '../pages/security/Error429AdminPage';
import Error403AdminPage from '../pages/security/Error403AdminPage';
import WarehouseManagePage from '../pages/inventory/WarehouseManagePage';
import AdminLoginPage from '../pages/auth/AdminLoginPage';
import NotFoundAdminPage from '../pages/NotFoundAdminPage';
import NotificationListPage from '../pages/notifications/NotificationListPage';
import ContactMessagesPage from '../pages/contacts/ContactMessagesPage';

export default function AdminRoutes() {
  return (
    <Routes>
      {/* 1. Trang Đăng Nhập Public */}
      <Route path="/login" element={<AdminLoginPage />} />

      {/* Trang lỗi bảo mật Public */}
      <Route path="/admin/error/429" element={<Error429AdminPage />} />
      <Route path="/error/429" element={<Error429AdminPage />} />
      <Route path="/admin/error/403" element={<Error403AdminPage />} />
      <Route path="/error/403" element={<Error403AdminPage />} />

      {/* 2. Chuyển hướng trang gốc / về Dashboard */}
      <Route path="/" element={<Navigate to="/admin/dashboard" replace />} />

      {/* 3. Phân hệ Quản Trị được bảo vệ bằng ProtectedRoute */}
      <Route element={<ProtectedRoute allowedRoles={['admin', 'staff']} />}>
        <Route path="/admin" element={<AdminLayout />}>
          {/* Dashboard tổng quan */}
          <Route index element={<Navigate to="dashboard" replace />} />
          <Route path="dashboard" element={<DashboardOverview />} />

          {/* Quản lý sách & danh mục & kho */}
          <Route path="books" element={<BookListPage />} />
          <Route path="inventory/receipts" element={<WarehouseManagePage defaultTab="receipts" />} />
          <Route path="inventory/suppliers" element={<WarehouseManagePage defaultTab="suppliers" />} />
          <Route path="inventory" element={<WarehouseManagePage />} />
          <Route path="warehouse" element={<WarehouseManagePage />} />
          <Route path="suppliers" element={<WarehouseManagePage defaultTab="suppliers" />} />
          <Route path="categories" element={<CategoryManagePage />} />
          <Route path="authors" element={<AuthorManagePage />} />
          <Route path="publishers" element={<PublisherManagePage />} />

          {/* Quản lý bán hàng & Đơn hàng */}
          <Route path="orders" element={<OrderListPage />} />
          <Route path="orders/:orderCode" element={<OrderDetailPage />} />

          {/* Kiểm duyệt đánh giá & Hỗ trợ trực tuyến (Staff & Admin) */}
          <Route path="reviews" element={<ReviewModerationPage />} />
          <Route path="support" element={<SupportChatPage />} />
          <Route path="notifications" element={<NotificationListPage />} />
          <Route path="contacts" element={<ContactMessagesPage />} />

          {/* Các phân hệ chỉ dành riêng cho Quản Trị Viên (Admin Only) */}
          <Route element={<ProtectedRoute allowedRoles={['admin']} />}>
            <Route path="transactions" element={<TransactionManagePage />} />
            <Route path="coupons" element={<CouponManagePage />} />
            <Route path="users" element={<UserListPage />} />
            <Route path="users/:userId" element={<CustomerDetailPage />} />
            <Route path="reports" element={<ReportPage />} />
            <Route path="security/ip-management" element={<IpManagementPage />} />
            <Route path="ip-management" element={<IpManagementPage />} />
            <Route path="security/tracking-logs" element={<UserTrackingLogsPage />} />
            <Route path="tracking-logs" element={<UserTrackingLogsPage />} />
            <Route path="activity-logs" element={<UserTrackingLogsPage />} />
            <Route path="recommendations" element={<RecommendationMatrixPage />} />
            <Route path="security/recommendations" element={<RecommendationMatrixPage />} />
            <Route path="settings" element={<SettingPage />} />
          </Route>

          {/* 404 bên trong Admin layout */}
          <Route path="*" element={<NotFoundAdminPage />} />
        </Route>
      </Route>

      {/* 4. 404 ngoài toàn cục */}
      <Route path="*" element={<NotFoundAdminPage />} />
    </Routes>
  );
}
