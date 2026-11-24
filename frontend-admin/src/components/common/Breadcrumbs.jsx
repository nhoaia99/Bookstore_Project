import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { ChevronRight, Home } from 'lucide-react';

const PATH_NAME_MAP = {
  admin: 'Bảng Quản Trị',
  dashboard: 'Tổng Quan',
  books: 'Quản Lý Sách',
  categories: 'Danh Mục',
  authors: 'Tác Giả',
  publishers: 'Nhà Xuất Bản',
  orders: 'Quản Lý Đơn Hàng',
  transactions: 'Giao Dịch Thanh Toán',
  coupons: 'Mã Giảm Giá (Coupons)',
  reviews: 'Đánh Giá & Phản Hồi',
  notifications: 'Thông Báo',
  contacts: 'Liên Hệ Khách Hàng',
  users: 'Người Dùng & Phân Quyền',
  reports: 'Báo Cáo Doanh Thu',
  settings: 'Cài Đặt Hệ Thống',
  create: 'Thêm Mới',
  edit: 'Chỉnh Sửa',
};

export default function Breadcrumbs() {
  const location = useLocation();
  const pathnames = location.pathname.split('/').filter((x) => x);

  return (
    <nav className="flex items-center text-xs font-medium text-slate-500">
      <Link
        to="/admin/dashboard"
        className="flex items-center gap-1 hover:text-sky-600 transition-colors"
      >
        <Home className="w-3.5 h-3.5" />
        <span>Trang chủ</span>
      </Link>

      {pathnames.map((value, index) => {
        // Bỏ qua chữ admin ở đầu nếu muốn
        if (value === 'admin' && index === 0) return null;

        const to = `/${pathnames.slice(0, index + 1).join('/')}`;
        const isLast = index === pathnames.length - 1;
        const displayName = PATH_NAME_MAP[value] || decodeURIComponent(value);

        return (
          <React.Fragment key={to}>
            <ChevronRight className="w-3.5 h-3.5 mx-1.5 text-slate-400 flex-shrink-0" />
            {isLast ? (
              <span className="text-slate-800 font-bold truncate max-w-xs">
                {displayName}
              </span>
            ) : (
              <Link to={to} className="hover:text-sky-600 transition-colors truncate max-w-xs">
                {displayName}
              </Link>
            )}
          </React.Fragment>
        );
      })}
    </nav>
  );
}
