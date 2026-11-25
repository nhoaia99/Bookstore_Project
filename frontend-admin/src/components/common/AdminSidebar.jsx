import React, { useState } from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import {
  LayoutDashboard,
  BookOpen,
  FolderTree,
  Users,
  Building2,
  ShoppingCart,
  CreditCard,
  Ticket,
  Star,
  UserCog,
  BarChart3,
  Settings,
  ShieldAlert,
  Activity,
  ChevronDown,
  ChevronRight,
  ChevronLeft,
  BookMarked,
  Sparkles,
  Layers,
  Boxes,
  Truck,
  Headphones,
  Inbox
} from 'lucide-react';
import { useAdminAuth } from '../../context/AdminAuthContext';

export default function AdminSidebar({ isCollapsed, setIsCollapsed, isMobileOpen, setIsMobileOpen }) {
  const location = useLocation();
  const { user } = useAdminAuth();
  const isAdmin = user?.role === 'admin';

  // Quản lý trạng thái mở submenu đa cấp
  const [openSubmenus, setOpenSubmenus] = useState({
    books: location.pathname.includes('/admin/books') ||
           location.pathname.includes('/admin/categories') ||
           location.pathname.includes('/admin/authors') ||
           location.pathname.includes('/admin/publishers'),
    sales: location.pathname.includes('/admin/orders') ||
           location.pathname.includes('/admin/transactions'),
  });

  const toggleSubmenu = (menuKey) => {
    if (isCollapsed) setIsCollapsed(false);
    setOpenSubmenus((prev) => ({
      ...prev,
      [menuKey]: !prev[menuKey],
    }));
  };

  // Cấu hình danh mục menu
  const MENU_SECTIONS = [
    {
      title: 'TỔNG QUAN',
      items: [
        {
          name: 'Dashboard',
          path: '/admin/dashboard',
          icon: LayoutDashboard,
        },
      ],
    },
    {
      title: 'QUẢN LÝ SÁCH & KHO HÀNG',
      items: [
        {
          name: 'Quản Lý Sách',
          key: 'books',
          icon: BookOpen,
          hasChildren: true,
          children: [
            { name: 'Tất Cả Sách', path: '/admin/books', icon: BookMarked },
            { name: 'Danh Mục Đa Cấp', path: '/admin/categories', icon: FolderTree },
            { name: 'Tác Giả', path: '/admin/authors', icon: Users },
            { name: 'Nhà Xuất Bản', path: '/admin/publishers', icon: Building2 },
          ],
        },
        {
          name: 'Quản Lý Kho Hàng',
          path: '/admin/inventory',
          icon: Boxes,
        },
      ],
    },
    {
      title: 'BÁN HÀNG & TIẾP THỊ',
      items: [
        {
          name: 'Quản Lý Bán Hàng',
          key: 'sales',
          icon: ShoppingCart,
          hasChildren: true,
          children: [
            { name: 'Đơn Hàng', path: '/admin/orders', icon: ShoppingCart },
            ...(isAdmin
              ? [{ name: 'Giao Dịch', path: '/admin/transactions', icon: CreditCard }]
              : []),
          ],
        },
        ...(isAdmin
          ? [
              {
                name: 'Mã Giảm Giá',
                path: '/admin/coupons',
                icon: Ticket,
              },
            ]
          : []),
        {
          name: 'Đánh Giá & Nhận Xét',
          path: '/admin/reviews',
          icon: Star,
        },
        {
          name: 'Hỗ Trợ Trực Tuyến',
          path: '/admin/support',
          icon: Headphones,
        },
        {
          name: 'Liên Hệ Khách Hàng',
          path: '/admin/contacts',
          icon: Inbox,
        },
      ],
    },
    ...(isAdmin
      ? [
          {
            title: 'HỆ THỐNG & NGƯỜI DÙNG',
            items: [
              {
                name: 'Người Dùng & Phân Quyền',
                path: '/admin/users',
                icon: UserCog,
              },
              {
                name: 'Báo Cáo Thống Kê',
                path: '/admin/reports',
                icon: BarChart3,
              },
              {
                name: 'Bảo Mật & Quản Lý IP',
                path: '/admin/security/ip-management',
                icon: ShieldAlert,
              },
              {
                name: 'Nhật Ký Hoạt Động',
                path: '/admin/security/tracking-logs',
                icon: Activity,
              },
              {
                name: 'Ma Trận Gợi Ý & Sở Thích',
                path: '/admin/recommendations',
                icon: Sparkles,
              },
              {
                name: 'Cài Đặt Hệ Thống',
                path: '/admin/settings',
                icon: Settings,
              },
            ],
          },
        ]
      : []),
  ];

  return (
    <>
      {/* Backdrop trên màn hình điện thoại */}
      {isMobileOpen && (
        <div
          onClick={() => setIsMobileOpen(false)}
          className="fixed inset-0 z-40 bg-slate-900/50 backdrop-blur-xs lg:hidden"
        />
      )}

      {/* Sidebar Container */}
      <aside
        className={`fixed top-0 bottom-0 left-0 z-40 bg-white border-r border-slate-200/90 flex flex-col transition-all duration-300 ease-in-out font-sans ${
          isCollapsed ? 'w-20' : 'w-64'
        } ${
          isMobileOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
        }`}
      >
        {/* 1. BRAND LOGO */}
        <div className="h-16 px-4 border-b border-slate-100 flex items-center justify-between flex-shrink-0">
          <div className="flex items-center gap-3 overflow-hidden">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-sky-600 to-indigo-600 text-white flex items-center justify-center flex-shrink-0 shadow-md shadow-sky-500/20">
              <BookOpen className="w-5 h-5" />
            </div>
            {!isCollapsed && (
              <div className="truncate">
                <span className="text-base font-black tracking-tight text-slate-800 flex items-center">
                  Book<span className="text-sky-600">Admin</span>
                </span>
                <span className="block text-[10px] text-slate-400 font-semibold tracking-wider uppercase">
                  Quản Trị Bán Sách
                </span>
              </div>
            )}
          </div>

          {/* Nút Collapse ở header desktop */}
          <button
            type="button"
            onClick={() => setIsCollapsed(!isCollapsed)}
            className="hidden lg:flex p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer"
            title={isCollapsed ? 'Mở rộng sidebar' : 'Thu nhỏ sidebar'}
          >
            {isCollapsed ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
          </button>
        </div>

        {/* 2. NAVIGATION MENU */}
        <div className="flex-1 overflow-y-auto px-3 py-4 space-y-6 scrollbar-thin">
          {MENU_SECTIONS.map((section, sIdx) => (
            <div key={sIdx} className="space-y-1">
              {!isCollapsed && (
                <div className="px-3 pb-1 text-[10px] font-black uppercase tracking-wider text-slate-400">
                  {section.title}
                </div>
              )}

              {section.items.map((item) => {
                const Icon = item.icon;

                // Nếu là menu có cấp con (đa cấp)
                if (item.hasChildren) {
                  const isOpen = openSubmenus[item.key];
                  const hasActiveChild = item.children.some((c) =>
                    location.pathname.startsWith(c.path)
                  );

                  return (
                    <div key={item.key} className="space-y-1">
                      <button
                        type="button"
                        onClick={() => toggleSubmenu(item.key)}
                        className={`w-full flex items-center justify-between p-2.5 rounded-xl text-xs font-semibold transition-all cursor-pointer ${
                          hasActiveChild
                            ? 'bg-sky-50 text-sky-700 font-bold'
                            : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                        }`}
                        title={isCollapsed ? item.name : undefined}
                      >
                        <div className="flex items-center gap-3">
                          <Icon className={`w-5 h-5 flex-shrink-0 ${hasActiveChild ? 'text-sky-600' : 'text-slate-400'}`} />
                          {!isCollapsed && <span>{item.name}</span>}
                        </div>

                        {!isCollapsed && (
                          <div className="flex items-center gap-1.5">
                            {item.badge && (
                              <span className="bg-rose-500 text-white text-[10px] font-black px-1.5 py-0.2 rounded-md">
                                {item.badge}
                              </span>
                            )}
                            <ChevronDown
                              className={`w-4 h-4 text-slate-400 transition-transform duration-200 ${
                                isOpen ? 'rotate-180 text-sky-600' : ''
                              }`}
                            />
                          </div>
                        )}
                      </button>

                      {/* Submenu danh sách con */}
                      {!isCollapsed && isOpen && (
                        <div className="pl-4 pr-1 space-y-1 animate-in fade-in slide-in-from-top-1 duration-150">
                          {item.children.map((child) => {
                            const ChildIcon = child.icon;
                            return (
                              <NavLink
                                key={child.path}
                                to={child.path}
                                onClick={() => setIsMobileOpen(false)}
                                className={({ isActive }) =>
                                  `flex items-center justify-between px-3 py-2 rounded-lg text-xs font-medium transition-all ${
                                    isActive
                                      ? 'bg-sky-600 text-white font-bold shadow-sm shadow-sky-600/30'
                                      : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                                  }`
                                }
                              >
                                <div className="flex items-center gap-2.5">
                                  <ChildIcon className="w-3.5 h-3.5 flex-shrink-0" />
                                  <span>{child.name}</span>
                                </div>
                                {child.badge && (
                                  <span className="bg-rose-500 text-white text-[9px] font-bold px-1.5 py-0.2 rounded-full">
                                    {child.badge}
                                  </span>
                                )}
                              </NavLink>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  );
                }

                // Nếu là link đơn
                return (
                  <NavLink
                    key={item.path}
                    to={item.path}
                    onClick={() => setIsMobileOpen(false)}
                    className={({ isActive }) => {
                      const isItemActive =
                        isActive ||
                        (item.path === '/admin/inventory' &&
                          (location.pathname.startsWith('/admin/inventory') ||
                           location.pathname.startsWith('/admin/warehouse') ||
                           location.pathname.startsWith('/admin/suppliers')));
                      return `flex items-center justify-between p-2.5 rounded-xl text-xs font-semibold transition-all ${
                        isItemActive
                          ? 'bg-sky-600 text-white font-bold shadow-sm shadow-sky-600/30'
                          : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                      }`;
                    }}
                    title={isCollapsed ? item.name : undefined}
                  >
                    <div className="flex items-center gap-3">
                      <Icon className="w-5 h-5 flex-shrink-0" />
                      {!isCollapsed && <span>{item.name}</span>}
                    </div>

                    {!isCollapsed && item.badge && (
                      <span className="bg-rose-500 text-white text-[10px] font-black px-1.5 py-0.2 rounded-md">
                        {item.badge}
                      </span>
                    )}
                  </NavLink>
                );
              })}
            </div>
          ))}
        </div>

        {/* 3. FOOTER BANNER / VERSION */}
        <div className="p-3 border-t border-slate-100 flex-shrink-0 bg-slate-50/50">
          {!isCollapsed ? (
            <div className="flex items-center justify-between text-[11px] text-slate-400">
              <span className="flex items-center gap-1 font-semibold text-slate-600">
                <Sparkles className="w-3.5 h-3.5 text-amber-500" /> V2.5.0 Stable
              </span>
              <span>Trực tuyến</span>
            </div>
          ) : (
            <div className="text-center">
              <span className="text-[10px] font-bold text-slate-400">v2.5</span>
            </div>
          )}
        </div>
      </aside>
    </>
  );
}
