import React, { useState, useEffect, useMemo } from 'react';
import {
  Activity,
  Search,
  Filter,
  RefreshCw,
  Copy,
  Check,
  X,
  FileCode,
  Trash2,
  Calendar,
  Layers,
  Eye,
  BookOpen,
  ShoppingBag,
  User,
  ShieldCheck,
  ArrowRight,
  ShieldAlert,
  UserCheck,
  Boxes,
  Truck,
  Ticket,
  Lock,
  Unlock,
  PlusCircle,
  Edit,
  Trash
} from 'lucide-react';
import adminService from '../../services/adminService';

// Danh sách log mẫu đồng bộ chuẩn cả Quản Trị Viên, Nhân Viên và Khách Hàng (dự phòng khi backend offline)
export const MOCK_SYSTEM_LOGS = [
  {
    id: 1,
    userId: 1,
    userName: 'Hệ Thống Quản Trị Viên',
    role: 'admin',
    sessionId: 'sess_admin_master_001',
    ipAddress: '127.0.0.1',
    userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/122.0 AdminPanel',
    actionType: 'APPROVE_PURCHASE_ORDER',
    targetId: 1,
    metadata: JSON.stringify({ receipt_code: 'PNK-202610-0001', supplier: 'NXB Trẻ', total_amount: 9000000, status: 'completed', note: 'Duyệt nhập kho lô 200 cuốn sách' }),
    createdAt: new Date(Date.now() - 3600000 * 2).toISOString()
  },
  {
    id: 2,
    userId: 1,
    userName: 'Hệ Thống Quản Trị Viên',
    role: 'admin',
    sessionId: 'sess_admin_master_001',
    ipAddress: '127.0.0.1',
    userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/122.0 AdminPanel',
    actionType: 'UNBAN_IP',
    targetId: null,
    metadata: JSON.stringify({ target_ip: '113.190.234.12', action: 'Mở khóa truy cập IP thủ công do khách gọi khiếu nại' }),
    createdAt: new Date(Date.now() - 3600000 * 4).toISOString()
  },
  {
    id: 3,
    userId: 2,
    userName: 'Nguyễn Văn Kho (Thủ kho)',
    role: 'staff',
    sessionId: 'sess_staff_wh_002',
    ipAddress: '127.0.0.1',
    userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/122.0 StaffPanel',
    actionType: 'APPROVE_ORDER',
    targetId: 1,
    metadata: JSON.stringify({ order_code: 'ORD-20261028-001', recipient: 'Nguyễn Văn A', status: 'confirmed' }),
    createdAt: new Date(Date.now() - 3600000 * 6).toISOString()
  },
  {
    id: 4,
    userId: 2,
    userName: 'Nguyễn Văn Kho (Thủ kho)',
    role: 'staff',
    sessionId: 'sess_staff_wh_002',
    ipAddress: '127.0.0.1',
    userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/122.0 StaffPanel',
    actionType: 'UPDATE_BOOK_STOCK',
    targetId: 1,
    metadata: JSON.stringify({ book_title: 'Đắc Nhân Tâm', added_quantity: 50, new_stock: 98 }),
    createdAt: new Date(Date.now() - 3600000 * 8).toISOString()
  },
  {
    id: 5,
    userId: 1,
    userName: 'Hệ Thống Quản Trị Viên',
    role: 'admin',
    sessionId: 'sess_admin_master_001',
    ipAddress: '127.0.0.1',
    userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/122.0 AdminPanel',
    actionType: 'CREATE_COUPON',
    targetId: 1,
    metadata: JSON.stringify({ coupon_code: 'SALE20K', discount_value: 20000, min_order: 150000 }),
    createdAt: new Date(Date.now() - 3600000 * 12).toISOString()
  },
  {
    id: 6,
    userId: 1,
    userName: 'Hệ Thống Quản Trị Viên',
    role: 'admin',
    sessionId: 'sess_admin_master_001',
    ipAddress: '127.0.0.1',
    userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/122.0 AdminPanel',
    actionType: 'PERMANENT_BAN_IP',
    targetId: null,
    metadata: JSON.stringify({ target_ip: '192.168.1.99', reason: 'Tấn công brute force đăng nhập sai quá 5 lần' }),
    createdAt: new Date(Date.now() - 3600000 * 16).toISOString()
  },
  {
    id: 7,
    userId: 1,
    userName: 'Hệ Thống Quản Trị Viên',
    role: 'admin',
    sessionId: 'sess_admin_master_001',
    ipAddress: '127.0.0.1',
    userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/122.0 AdminPanel',
    actionType: 'LOGIN_ADMIN',
    targetId: null,
    metadata: JSON.stringify({ action: 'Đăng nhập thành công tài khoản Quản trị cấp cao', ip: '127.0.0.1' }),
    createdAt: new Date(Date.now() - 3600000 * 20).toISOString()
  },
  {
    id: 8,
    userId: 3,
    userName: 'Trần Văn Khách (Thành viên)',
    role: 'customer',
    sessionId: 'sess_cust_002',
    ipAddress: '127.0.0.1',
    userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) Mobile Safari/537.36',
    actionType: 'PURCHASE_SUCCESS',
    targetId: 1,
    metadata: JSON.stringify({ order_code: 'ORD-20261028-01', total: 88000, items_count: 1 }),
    createdAt: new Date(Date.now() - 3600000 * 24).toISOString()
  },
  {
    id: 9,
    userId: 3,
    userName: 'Trần Văn Khách (Thành viên)',
    role: 'customer',
    sessionId: 'sess_cust_002',
    ipAddress: '127.0.0.1',
    userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) Mobile Safari/537.36',
    actionType: 'PREVIEW_SAMPLE',
    targetId: 1,
    metadata: JSON.stringify({ book_title: 'Đắc Nhân Tâm', pages_read: 12, dwell_seconds: 120 }),
    createdAt: new Date(Date.now() - 3600000 * 25).toISOString()
  },
  {
    id: 10,
    userId: 3,
    userName: 'Trần Văn Khách (Thành viên)',
    role: 'customer',
    sessionId: 'sess_cust_002',
    ipAddress: '127.0.0.1',
    userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) Mobile Safari/537.36',
    actionType: 'ADD_TO_CART',
    targetId: 1,
    metadata: JSON.stringify({ price: 88000, quantity: 1 }),
    createdAt: new Date(Date.now() - 3600000 * 26).toISOString()
  },
  {
    id: 11,
    userId: null,
    userName: 'Khách Vãng Lai',
    role: 'guest',
    sessionId: 'sess_guest_9918',
    ipAddress: '118.69.12.44',
    userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/120.0',
    actionType: 'SEARCH',
    targetId: null,
    metadata: JSON.stringify({ keyword: 'kinh tế học vĩ mô', results_count: 8 }),
    createdAt: new Date(Date.now() - 3600000 * 28).toISOString()
  },
  {
    id: 12,
    userId: null,
    userName: 'Khách Vãng Lai',
    role: 'guest',
    sessionId: 'sess_guest_9918',
    ipAddress: '118.69.12.44',
    userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/120.0',
    actionType: 'PAGE_VIEW',
    targetId: null,
    metadata: JSON.stringify({ path: '/category/kinh-te', title: 'Sách Kinh Tế Bán Chạy' }),
    createdAt: new Date(Date.now() - 3600000 * 29).toISOString()
  }
];

export default function UserTrackingLogsPage() {
  const [logs, setLogs] = useState(MOCK_SYSTEM_LOGS);
  const [logsLoading, setLogsLoading] = useState(false);
  const [toastMessage, setToastMessage] = useState(null);

  // Phạm vi hiển thị: 'all' | 'admin_staff' | 'customer'
  const [activeScope, setActiveScope] = useState('all');

  // Bộ lọc
  const [logFilter, setLogFilter] = useState({
    ip: '',
    userId: '',
    role: 'all', // 'all' | 'admin' | 'staff' | 'customer' | 'guest'
    actionType: 'all',
  });

  const [logPagination, setLogPagination] = useState({
    page: 0,
    size: 20,
    totalElements: MOCK_SYSTEM_LOGS.length,
    totalPages: 1,
  });

  const [viewingMetadata, setViewingMetadata] = useState(null);
  const [copiedSession, setCopiedSession] = useState('');

  const showToast = (msg, type = 'success') => {
    setToastMessage({ text: msg, type });
    setTimeout(() => setToastMessage(null), 3000);
  };

  const loadTrackingLogs = async (page = 0, size = 20) => {
    try {
      setLogsLoading(true);
      const params = { page, size };
      if (logFilter.ip.trim()) params.ip = logFilter.ip.trim();
      if (logFilter.userId.trim()) params.userId = Number(logFilter.userId.trim());
      if (logFilter.actionType !== 'all') params.actionType = logFilter.actionType;
      if (logFilter.role !== 'all') params.role = logFilter.role.toUpperCase();

      const res = await adminService.getTrackingLogs(params);
      const fetchedList = res?.content || (Array.isArray(res) ? res : []);
      if (fetchedList.length > 0) {
        setLogs(fetchedList);
        setLogPagination({
          page: res?.number ?? page,
          size: res?.size ?? size,
          totalElements: res?.totalElements ?? fetchedList.length,
          totalPages: res?.totalPages ?? 1,
        });
      } else {
        // Nếu API trả về rỗng hoặc chưa có log, giữ lại mock để admin xem được giao diện
        setLogs(MOCK_SYSTEM_LOGS);
      }
    } catch {
      // Khi offline giữ mock fallback mượt mà
      setLogs(MOCK_SYSTEM_LOGS);
    } finally {
      setLogsLoading(false);
    }
  };

  const handleCleanupOldLogs = async () => {
    if (!window.confirm('Bạn có chắc chắn muốn dọn dẹp các bản ghi log cũ hơn 30 ngày để tối ưu dung lượng cơ sở dữ liệu?')) {
      return;
    }
    try {
      const res = await adminService.cleanupTrackingLogs(30);
      showToast(res?.message || 'Đã dọn dẹp logs cũ hơn 30 ngày thành công!');
      loadTrackingLogs(0, logPagination.size);
    } catch (err) {
      showToast('Lỗi dọn dẹp logs: ' + err.message, 'error');
    }
  };

  useEffect(() => {
    loadTrackingLogs(0, logPagination.size);
  }, [logFilter.actionType, logFilter.role]);

  const handleCopy = (text, key) => {
    navigator.clipboard.writeText(text);
    setCopiedSession(key);
    setTimeout(() => setCopiedSession(''), 2000);
  };

  // Lọc dữ liệu hiển thị theo Tab và Filter state
  const displayedLogs = useMemo(() => {
    return logs.filter((logItem) => {
      // Lọc theo Tab phạm vi
      const roleLower = (logItem.role || '').toLowerCase();
      if (activeScope === 'admin_staff' && roleLower !== 'admin' && roleLower !== 'staff') {
        return false;
      }
      if (activeScope === 'customer' && roleLower !== 'customer' && roleLower !== 'guest') {
        return false;
      }

      // Lọc theo Role dropdown
      if (logFilter.role !== 'all' && roleLower !== logFilter.role.toLowerCase()) {
        return false;
      }

      // Lọc theo ActionType dropdown
      if (logFilter.actionType !== 'all' && (logItem.actionType || '').toUpperCase() !== logFilter.actionType.toUpperCase()) {
        return false;
      }

      // Lọc theo IP
      if (logFilter.ip.trim() && !(logItem.ipAddress || '').includes(logFilter.ip.trim())) {
        return false;
      }

      // Lọc theo UserID
      if (logFilter.userId.trim() && String(logItem.userId || '') !== logFilter.userId.trim()) {
        return false;
      }

      return true;
    });
  }, [logs, activeScope, logFilter]);

  // Badge Vai trò
  const getRoleBadge = (role) => {
    const r = (role || '').toLowerCase();
    switch (r) {
      case 'admin':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-black bg-purple-100 text-purple-800 border border-purple-200">
            👑 Quản Trị Viên
          </span>
        );
      case 'staff':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-black bg-sky-100 text-sky-800 border border-sky-200">
            👔 Nhân Viên
          </span>
        );
      case 'customer':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-black bg-emerald-100 text-emerald-800 border border-emerald-200">
            🛒 Khách Hàng
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-slate-100 text-slate-600 border border-slate-200">
            👤 Khách Vãng Lai
          </span>
        );
    }
  };

  // Badge Hành động chi tiết
  const getActionBadge = (action) => {
    const a = (action || '').toUpperCase();
    switch (a) {
      // 1. Thao tác Quản trị & Nhân viên
      case 'APPROVE_PURCHASE_ORDER':
        return <span className="px-2.5 py-0.5 rounded-full text-[10px] font-black bg-emerald-100 text-emerald-800 border border-emerald-200">📦 DUYỆT NHẬP KHO</span>;
      case 'CREATE_PURCHASE_ORDER':
        return <span className="px-2.5 py-0.5 rounded-full text-[10px] font-black bg-sky-100 text-sky-800 border border-sky-200">📝 LẬP PHIẾU NHẬP</span>;
      case 'APPROVE_ORDER':
      case 'UPDATE_ORDER_STATUS':
        return <span className="px-2.5 py-0.5 rounded-full text-[10px] font-black bg-indigo-100 text-indigo-800 border border-indigo-200">🚚 CẬP NHẬT ĐƠN HÀNG</span>;
      case 'UPDATE_BOOK_STOCK':
        return <span className="px-2.5 py-0.5 rounded-full text-[10px] font-black bg-teal-100 text-teal-800 border border-teal-200">📊 CẬP NHẬT TỒN KHO</span>;
      case 'CREATE_BOOK':
        return <span className="px-2.5 py-0.5 rounded-full text-[10px] font-black bg-green-100 text-green-800 border border-green-200">➕ THÊM SÁCH MỚI</span>;
      case 'UPDATE_BOOK':
        return <span className="px-2.5 py-0.5 rounded-full text-[10px] font-black bg-amber-100 text-amber-800 border border-amber-200">✏️ SỬA THÔNG TIN SÁCH</span>;
      case 'HIDE_BOOK':
        return <span className="px-2.5 py-0.5 rounded-full text-[10px] font-black bg-rose-100 text-rose-800 border border-rose-200">🙈 ẨN SÁCH KHỎI WEB</span>;
      case 'RESTORE_BOOK':
      case 'SHOW_BOOK':
        return <span className="px-2.5 py-0.5 rounded-full text-[10px] font-black bg-emerald-100 text-emerald-800 border border-emerald-200">👁️ HIỂN THỊ LẠI SÁCH</span>;
      case 'DELETE_BOOK':
        return <span className="px-2.5 py-0.5 rounded-full text-[10px] font-black bg-rose-100 text-rose-800 border border-rose-200">🗑️ XÓA / ẨN SÁCH</span>;
      case 'CREATE_SUPPLIER':
        return <span className="px-2.5 py-0.5 rounded-full text-[10px] font-black bg-blue-100 text-blue-800 border border-blue-200">🏢 THÊM NHÀ CUNG CẤP</span>;
      case 'UNBAN_IP':
        return <span className="px-2.5 py-0.5 rounded-full text-[10px] font-black bg-emerald-100 text-emerald-800 border border-emerald-200">🟢 MỞ KHÓA IP</span>;
      case 'PERMANENT_BAN_IP':
        return <span className="px-2.5 py-0.5 rounded-full text-[10px] font-black bg-rose-100 text-rose-800 border border-rose-200">🚫 KHÓA IP VĨNH VIỄN</span>;
      case 'BAN_IP':
        return <span className="px-2.5 py-0.5 rounded-full text-[10px] font-black bg-rose-100 text-rose-800 border border-rose-200">🔒 KHÓA IP TẠM THỜI</span>;
      case 'CREATE_COUPON':
        return <span className="px-2.5 py-0.5 rounded-full text-[10px] font-black bg-amber-100 text-amber-800 border border-amber-200">🎟️ TẠO VOUCHER</span>;
      case 'LOGIN_ADMIN':
      case 'ADMIN_LOGIN':
        return <span className="px-2.5 py-0.5 rounded-full text-[10px] font-black bg-purple-100 text-purple-800 border border-purple-200">🔐 LOGIN ADMIN</span>;

      // 2. Thao tác Khách hàng & Người dùng
      case 'PURCHASE':
      case 'PURCHASE_SUCCESS':
        return <span className="px-2.5 py-0.5 rounded-full text-[10px] font-black bg-emerald-100 text-emerald-800">MUA HÀNG (+10)</span>;
      case 'ORDER_CREATED':
        return <span className="px-2.5 py-0.5 rounded-full text-[10px] font-black bg-teal-100 text-teal-800">TẠO ĐƠN HÀNG</span>;
      case 'CHECKOUT_START':
        return <span className="px-2.5 py-0.5 rounded-full text-[10px] font-black bg-purple-100 text-purple-800">BẮT ĐẦU ĐẶT HÀNG</span>;
      case 'ADD_TO_CART':
        return <span className="px-2.5 py-0.5 rounded-full text-[10px] font-black bg-sky-100 text-sky-800">THÊM GIỎ (+5)</span>;
      case 'REMOVE_FROM_CART':
        return <span className="px-2.5 py-0.5 rounded-full text-[10px] font-black bg-rose-100 text-rose-800">XÓA GIỎ</span>;
      case 'CLEAR_CART':
        return <span className="px-2.5 py-0.5 rounded-full text-[10px] font-black bg-rose-100 text-rose-800">LÀM TRỐNG GIỎ</span>;
      case 'WISHLIST':
      case 'ADD_WISHLIST':
        return <span className="px-2.5 py-0.5 rounded-full text-[10px] font-black bg-rose-100 text-rose-800">YÊU THÍCH (+4)</span>;
      case 'REMOVE_WISHLIST':
        return <span className="px-2.5 py-0.5 rounded-full text-[10px] font-black bg-slate-100 text-slate-700 border border-slate-300">BỎ YÊU THÍCH</span>;
      case 'VIEW_CATEGORY':
        return <span className="px-2.5 py-0.5 rounded-full text-[10px] font-black bg-teal-100 text-teal-800">XEM DANH MỤC</span>;
      case 'PREVIEW_SAMPLE':
      case 'READ_SAMPLE':
        return <span className="px-2.5 py-0.5 rounded-full text-[10px] font-black bg-indigo-100 text-indigo-800">ĐỌC THỬ (+3)</span>;
      case 'SEARCH':
        return <span className="px-2.5 py-0.5 rounded-full text-[10px] font-black bg-amber-100 text-amber-800">TÌM KIẾM (+2)</span>;
      case 'VIEW_BOOK':
        return <span className="px-2.5 py-0.5 rounded-full text-[10px] font-black bg-blue-100 text-blue-800">XEM SÁCH (+1)</span>;
      case 'PAGE_VIEW':
        return <span className="px-2.5 py-0.5 rounded-full text-[10px] font-black bg-slate-100 text-slate-700">XEM TRANG</span>;
      case 'LOGIN':
        return <span className="px-2.5 py-0.5 rounded-full text-[10px] font-black bg-purple-100 text-purple-800">ĐĂNG NHẬP</span>;
      case 'LOGOUT':
        return <span className="px-2.5 py-0.5 rounded-full text-[10px] font-black bg-slate-200 text-slate-800">ĐĂNG XUẤT</span>;
      case 'REGISTER':
        return <span className="px-2.5 py-0.5 rounded-full text-[10px] font-black bg-teal-100 text-teal-800">ĐĂNG KÝ</span>;
      case 'CHANGE_PASSWORD':
        return <span className="px-2.5 py-0.5 rounded-full text-[10px] font-black bg-amber-100 text-amber-800">ĐỔI MẬT KHẨU</span>;
      case 'UPDATE_PROFILE':
        return <span className="px-2.5 py-0.5 rounded-full text-[10px] font-black bg-blue-100 text-blue-800">CẬP NHẬT HỒ SƠ</span>;
      case 'WRITE_REVIEW':
        return <span className="px-2.5 py-0.5 rounded-full text-[10px] font-black bg-emerald-100 text-emerald-800">ĐÁNH GIÁ SÁCH</span>;
      default:
        return <span className="px-2.5 py-0.5 rounded-full text-[10px] font-black bg-slate-100 text-slate-700">{action}</span>;
    }
  };

  const renderTargetBadge = (action, targetId) => {
    if (!targetId) return <span className="text-slate-400 text-[11px]">—</span>;
    const a = (action || '').toUpperCase();
    if (a.includes('BOOK') || a.includes('PURCHASE_SUCCESS') || a.includes('WISHLIST') || a.includes('CART') || a.includes('PREVIEW_SAMPLE') || a.includes('REVIEW')) {
      return (
        <span title="Mã sách tác động" className="font-mono text-xs font-bold text-indigo-700 bg-indigo-50 px-2 py-0.5 rounded border border-indigo-100 inline-flex items-center gap-1">
          <span className="text-[10px] text-indigo-400 font-semibold">Sách</span>
          <span>#{targetId}</span>
        </span>
      );
    }
    if (a.includes('CATEGORY')) {
      return (
        <span title="Mã danh mục tác động" className="font-mono text-xs font-bold text-teal-700 bg-teal-50 px-2 py-0.5 rounded border border-teal-100 inline-flex items-center gap-1">
          <span className="text-[10px] text-teal-400 font-semibold">DM</span>
          <span>#{targetId}</span>
        </span>
      );
    }
    if (a.includes('ORDER')) {
      return (
        <span title="Mã đơn hàng tác động" className="font-mono text-xs font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-100 inline-flex items-center gap-1">
          <span className="text-[10px] text-emerald-400 font-semibold">Đơn</span>
          <span>#{targetId}</span>
        </span>
      );
    }
    if (a.includes('USER') || a.includes('PROFILE') || a.includes('PASSWORD') || a.includes('LOGIN') || a.includes('LOGOUT')) {
      return (
        <span title="Mã tài khoản tác động" className="font-mono text-xs font-bold text-blue-700 bg-blue-50 px-2 py-0.5 rounded border border-blue-100 inline-flex items-center gap-1">
          <span className="text-[10px] text-blue-400 font-semibold">User</span>
          <span>#{targetId}</span>
        </span>
      );
    }
    return (
      <span className="font-mono text-xs font-bold text-indigo-700 bg-indigo-50 px-2 py-0.5 rounded border border-indigo-100">
        #{targetId}
      </span>
    );
  };

  // Thống kê nhanh theo vai trò
  const adminCount = logs.filter((l) => (l.role || '').toLowerCase() === 'admin').length;
  const staffCount = logs.filter((l) => (l.role || '').toLowerCase() === 'staff').length;
  const customerCount = logs.filter((l) => (l.role || '').toLowerCase() === 'customer').length;
  const guestCount = logs.filter((l) => (l.role || '').toLowerCase() === 'guest').length;

  return (
    <div className="space-y-6 font-sans">
      {/* Toast Notification */}
      {toastMessage && (
        <div
          className={`fixed top-4 right-4 z-50 px-4 py-3 rounded-2xl shadow-xl flex items-center gap-2 text-xs font-bold transition-all animate-in fade-in ${
            toastMessage.type === 'error'
              ? 'bg-rose-600 text-white shadow-rose-600/30'
              : 'bg-slate-900 text-white shadow-slate-900/30'
          }`}
        >
          <Activity className="w-4 h-4 text-emerald-400" />
          <span>{toastMessage.text}</span>
        </div>
      )}

      {/* HEADER BẢNG NHẬT KÝ HOẠT ĐỘNG */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <h1 className="text-2xl font-black text-slate-900 tracking-tight flex items-center gap-2">
              <Activity className="w-6 h-6 text-sky-600" />
              Nhật Ký Thao Tác &amp; Hoạt Động Hệ Thống
            </h1>
            <span className="px-2.5 py-0.5 rounded-full text-[11px] font-black bg-purple-100 text-purple-700 uppercase tracking-wider">
              Enterprise Audit Trail
            </span>
          </div>
          <p className="text-slate-500 text-xs">
            Theo dõi chi tiết toàn bộ luồng thao tác của Quản trị viên (Admin), Nhân viên (Staff), Khách hàng (Customer) và Khách vãng lai.
          </p>
        </div>

        {/* Nút hành động nhanh */}
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleCleanupOldLogs}
            className="px-3.5 py-2 bg-rose-50 hover:bg-rose-100 text-rose-700 text-xs font-bold rounded-xl transition-all cursor-pointer flex items-center gap-1.5 shadow-2xs"
            title="Dọn dẹp các log cũ hơn 30 ngày để tối ưu dung lượng DB"
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span>Dọn Dẹp Logs &gt; 30 Ngày</span>
          </button>

          <button
            type="button"
            onClick={() => loadTrackingLogs(0, logPagination.size)}
            className="p-2.5 bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 rounded-xl transition-all cursor-pointer shadow-2xs"
            title="Làm mới dữ liệu"
          >
            <RefreshCw className={`w-4 h-4 ${logsLoading ? 'animate-spin text-sky-600' : ''}`} />
          </button>
        </div>
      </div>

      {/* THẺ THỐNG KÊ THEO VAI TRÒ (SUB-KPIS) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-2xs flex items-center justify-between">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Quản Trị Viên (Admin)</p>
            <p className="text-2xl font-black text-purple-700 mt-0.5">{adminCount}</p>
            <p className="text-[10px] font-medium text-slate-500 mt-0.5">Duyệt kho, mở khóa IP, voucher</p>
          </div>
          <div className="p-3 bg-purple-50 rounded-2xl text-purple-600">
            <ShieldCheck className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-2xs flex items-center justify-between">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Nhân Viên (Staff)</p>
            <p className="text-2xl font-black text-sky-600 mt-0.5">{staffCount}</p>
            <p className="text-[10px] font-medium text-slate-500 mt-0.5">Duyệt đơn, cập nhật tồn kho</p>
          </div>
          <div className="p-3 bg-sky-50 rounded-2xl text-sky-600">
            <UserCheck className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-2xs flex items-center justify-between">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Khách Hàng (Customer)</p>
            <p className="text-2xl font-black text-emerald-600 mt-0.5">{customerCount}</p>
            <p className="text-[10px] font-medium text-slate-500 mt-0.5">Mua hàng, đọc thử, thêm giỏ</p>
          </div>
          <div className="p-3 bg-emerald-50 rounded-2xl text-emerald-600">
            <ShoppingBag className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-2xs flex items-center justify-between">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Khách Vãng Lai (Guest)</p>
            <p className="text-2xl font-black text-slate-600 mt-0.5">{guestCount}</p>
            <p className="text-[10px] font-medium text-slate-500 mt-0.5">Tìm kiếm từ khóa, xem trang</p>
          </div>
          <div className="p-3 bg-slate-100 rounded-2xl text-slate-600">
            <User className="w-5 h-5" />
          </div>
        </div>
      </div>

      {/* TABS ĐIỀU HƯỚNG THEO PHẠM VI NGHIỆP VỤ */}
      <div className="flex border-b border-slate-200 gap-6">
        <button
          type="button"
          onClick={() => setActiveScope('all')}
          className={`pb-3 text-sm font-bold flex items-center gap-2 border-b-2 transition-all cursor-pointer ${
            activeScope === 'all'
              ? 'border-sky-600 text-sky-600'
              : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          <Layers className="w-4 h-4" />
          <span>Tất Cả Thao Tác ({logs.length})</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveScope('admin_staff')}
          className={`pb-3 text-sm font-bold flex items-center gap-2 border-b-2 transition-all cursor-pointer ${
            activeScope === 'admin_staff'
              ? 'border-purple-600 text-purple-700'
              : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          <ShieldCheck className="w-4 h-4 text-purple-600" />
          <span>👑 Nhật Ký Quản Trị &amp; Nhân Viên ({adminCount + staffCount})</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveScope('customer')}
          className={`pb-3 text-sm font-bold flex items-center gap-2 border-b-2 transition-all cursor-pointer ${
            activeScope === 'customer'
              ? 'border-emerald-600 text-emerald-700'
              : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          <ShoppingBag className="w-4 h-4 text-emerald-600" />
          <span>🛒 Nhật Ký Khách Hàng &amp; Vãng Lai ({customerCount + guestCount})</span>
        </button>
      </div>

      {/* BỘ LỌC DỮ LIỆU ĐA NĂNG */}
      <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-2xs flex flex-wrap items-center justify-between gap-3 text-xs">
        <div className="flex flex-wrap items-center gap-2.5 flex-1">
          {/* Lọc theo Vai Trò */}
          <select
            value={logFilter.role}
            onChange={(e) => setLogFilter({ ...logFilter, role: e.target.value })}
            className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl font-bold text-slate-800 outline-none cursor-pointer focus:border-sky-500 focus:bg-white transition-all"
          >
            <option value="all">Tất cả vai trò</option>
            <option value="admin">👑 Quản trị viên (admin)</option>
            <option value="staff">👔 Nhân viên (staff)</option>
            <option value="customer">🛒 Khách hàng (customer)</option>
            <option value="guest">👤 Khách vãng lai (guest)</option>
          </select>

          {/* Lọc theo Hành Động */}
          <select
            value={logFilter.actionType}
            onChange={(e) => setLogFilter({ ...logFilter, actionType: e.target.value })}
            className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl font-semibold text-slate-800 outline-none cursor-pointer focus:border-sky-500 focus:bg-white transition-all"
          >
            <option value="all">Tất cả hành động</option>
            <optgroup label="Thao tác Quản trị &amp; Nhân viên">
              <option value="APPROVE_PURCHASE_ORDER">Duyệt nhập kho (APPROVE_PURCHASE_ORDER)</option>
              <option value="CREATE_PURCHASE_ORDER">Lập phiếu nhập kho (CREATE_PURCHASE_ORDER)</option>
              <option value="APPROVE_ORDER">Duyệt đơn hàng (APPROVE_ORDER)</option>
              <option value="UPDATE_ORDER_STATUS">Cập nhật đơn hàng (UPDATE_ORDER_STATUS)</option>
              <option value="UPDATE_BOOK_STOCK">Cập nhật tồn kho (UPDATE_BOOK_STOCK)</option>
              <option value="CREATE_BOOK">Thêm sách mới (CREATE_BOOK)</option>
              <option value="UPDATE_BOOK">Sửa sách (UPDATE_BOOK)</option>
              <option value="HIDE_BOOK">Ẩn sách khỏi website (HIDE_BOOK)</option>
              <option value="RESTORE_BOOK">Hiển thị lại sách (RESTORE_BOOK)</option>
              <option value="DELETE_BOOK">Xóa / Ẩn sách (DELETE_BOOK)</option>
              <option value="CREATE_SUPPLIER">Thêm nhà cung cấp (CREATE_SUPPLIER)</option>
              <option value="UNBAN_IP">Mở khóa IP (UNBAN_IP)</option>
              <option value="PERMANENT_BAN_IP">Khóa vĩnh viễn IP (PERMANENT_BAN_IP)</option>
              <option value="BAN_IP">Khóa IP tạm thời (BAN_IP)</option>
              <option value="CREATE_COUPON">Tạo voucher giảm giá (CREATE_COUPON)</option>
              <option value="LOGIN_ADMIN">Đăng nhập Admin (LOGIN_ADMIN)</option>
            </optgroup>
            <optgroup label="Hành vi Khách hàng &amp; Vãng lai">
              <option value="PURCHASE_SUCCESS">Đặt mua thành công (+10đ)</option>
              <option value="ORDER_CREATED">Tạo đơn hàng thành công (ORDER_CREATED)</option>
              <option value="CHECKOUT_START">Bắt đầu đặt hàng (CHECKOUT_START)</option>
              <option value="ADD_TO_CART">Thêm vào giỏ (+5đ)</option>
              <option value="REMOVE_FROM_CART">Xóa khỏi giỏ (REMOVE_FROM_CART)</option>
              <option value="CLEAR_CART">Làm trống giỏ (CLEAR_CART)</option>
              <option value="WISHLIST">Thêm yêu thích (+4đ)</option>
              <option value="REMOVE_WISHLIST">Bỏ yêu thích (REMOVE_WISHLIST)</option>
              <option value="VIEW_CATEGORY">Xem danh mục (VIEW_CATEGORY)</option>
              <option value="PREVIEW_SAMPLE">Đọc thử sách mẫu (+3đ)</option>
              <option value="SEARCH">Tìm kiếm từ khóa (+2đ)</option>
              <option value="VIEW_BOOK">Xem chi tiết sách (+1đ)</option>
              <option value="PAGE_VIEW">Xem trang (PAGE_VIEW)</option>
              <option value="WRITE_REVIEW">Đánh giá sách (WRITE_REVIEW)</option>
              <option value="CHANGE_PASSWORD">Đổi mật khẩu (CHANGE_PASSWORD)</option>
              <option value="UPDATE_PROFILE">Cập nhật hồ sơ (UPDATE_PROFILE)</option>
              <option value="LOGOUT">Đăng xuất (LOGOUT)</option>
            </optgroup>
          </select>

          {/* Ô tìm IP */}
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={logFilter.ip}
              onChange={(e) => setLogFilter({ ...logFilter, ip: e.target.value })}
              onKeyDown={(e) => e.key === 'Enter' && loadTrackingLogs(0, logPagination.size)}
              placeholder="Lọc theo IP..."
              className="pl-8 pr-3 py-2 bg-slate-50 border border-slate-200 rounded-xl outline-none text-xs w-36 focus:border-sky-500 focus:bg-white transition-all"
            />
          </div>

          {/* Ô tìm User ID */}
          <input
            type="number"
            value={logFilter.userId}
            onChange={(e) => setLogFilter({ ...logFilter, userId: e.target.value })}
            onKeyDown={(e) => e.key === 'Enter' && loadTrackingLogs(0, logPagination.size)}
            placeholder="User ID..."
            className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl outline-none text-xs w-28 focus:border-sky-500 focus:bg-white transition-all"
          />

          <button
            type="button"
            onClick={() => loadTrackingLogs(0, logPagination.size)}
            className="px-4 py-2 bg-sky-600 hover:bg-sky-700 text-white font-bold rounded-xl transition-colors cursor-pointer flex items-center gap-1.5 shadow-2xs"
          >
            <Filter className="w-3.5 h-3.5" />
            <span>Lọc</span>
          </button>
        </div>

        <div className="text-slate-400 font-medium text-[11px]">
          Chính sách TTL: Tự động dọn dẹp log &gt; 30 ngày vào 02:00 sáng
        </div>
      </div>

      {/* BẢNG NHẬT KÝ TRACKING & AUDIT LOGS */}
      <div className="bg-white rounded-3xl border border-slate-200/80 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50/70 text-slate-500 font-bold border-b border-slate-100 uppercase tracking-wider text-[10px]">
              <tr>
                <th className="py-3 px-4">Thời Gian</th>
                <th className="py-3 px-4">Người Thực Hiện / Vai Trò</th>
                <th className="py-3 px-4">Hành Động Thực Hiện</th>
                <th className="py-3 px-4">Mục Tiêu Tác Động</th>
                <th className="py-3 px-4">Địa Chỉ IP &amp; Session</th>
                <th className="py-3 px-4 text-right">Chi Tiết Context</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-slate-700">
              {logsLoading ? (
                <tr>
                  <td colSpan={6} className="py-14 text-center text-slate-400">
                    <RefreshCw className="w-6 h-6 animate-spin mx-auto mb-2 text-sky-500" />
                    Đang nạp dữ liệu nhật ký hệ thống...
                  </td>
                </tr>
              ) : displayedLogs.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-14 text-center text-slate-400">
                    Không tìm thấy bản ghi nhật ký nào phù hợp với bộ lọc.
                  </td>
                </tr>
              ) : (
                displayedLogs.map((logItem) => (
                  <tr key={logItem.id} className="hover:bg-slate-50/80 transition-colors">
                    <td className="py-3.5 px-4 font-mono text-[11px] text-slate-500 whitespace-nowrap">
                      {new Date(logItem.createdAt).toLocaleString('vi-VN')}
                    </td>

                    {/* Cột Người Thực Hiện & Vai Trò */}
                    <td className="py-3.5 px-4">
                      <div className="flex items-center gap-2">
                        {getRoleBadge(logItem.role)}
                        <span className="font-bold text-slate-900 text-xs">
                          {logItem.userName || (logItem.userId ? `User #${logItem.userId}` : 'Khách vãng lai')}
                        </span>
                      </div>
                      <span className="text-[10px] text-slate-400 block font-mono mt-0.5">
                        {logItem.userId ? `ID: ${logItem.userId}` : 'Chưa định danh'}
                      </span>
                    </td>

                    {/* Cột Hành Động */}
                    <td className="py-3.5 px-4 font-medium">
                      {getActionBadge(logItem.actionType)}
                    </td>

                    {/* Cột Mục Tiêu Tác Động */}
                    <td className="py-3.5 px-4">
                      {renderTargetBadge(logItem.actionType, logItem.targetId)}
                    </td>

                    {/* Cột IP & Session */}
                    <td className="py-3.5 px-4 font-mono text-[11px]">
                      <div className="font-bold text-slate-800">{logItem.ipAddress}</div>
                      <div className="flex items-center gap-1 text-slate-400 text-[10px]">
                        <span className="truncate max-w-[100px]">{logItem.sessionId}</span>
                        <button
                          type="button"
                          onClick={() => handleCopy(logItem.sessionId, `sess_${logItem.id}`)}
                          className="hover:text-sky-600 cursor-pointer"
                          title="Sao chép Session"
                        >
                          {copiedSession === `sess_${logItem.id}` ? (
                            <Check className="w-3 h-3 text-emerald-600" />
                          ) : (
                            <Copy className="w-3 h-3" />
                          )}
                        </button>
                      </div>
                    </td>

                    {/* Cột Xem Chi Tiết JSON */}
                    <td className="py-3.5 px-4 text-right">
                      <button
                        type="button"
                        onClick={() => setViewingMetadata(logItem)}
                        className="px-2.5 py-1 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold rounded-lg text-xs transition-colors cursor-pointer inline-flex items-center gap-1"
                      >
                        <FileCode className="w-3.5 h-3.5 text-sky-600" />
                        <span>JSON Context</span>
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* PHÂN TRANG */}
        <div className="p-4 bg-slate-50/70 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
          <div>
            Hiển thị <strong>{displayedLogs.length}</strong> / <strong>{logs.length}</strong> bản ghi nhật ký
          </div>
          <div className="flex items-center gap-1">
            <span className="text-[11px] text-slate-400">
              Trang {logPagination.page + 1} / {logPagination.totalPages || 1}
            </span>
          </div>
        </div>
      </div>

      {/* MODAL XEM CHI TIẾT JSON METADATA */}
      {viewingMetadata && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in">
          <div className="bg-white rounded-3xl shadow-2xl border border-slate-100 w-full max-w-xl overflow-hidden font-sans">
            <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between bg-slate-50/70">
              <div className="flex items-center gap-2">
                <FileCode className="w-5 h-5 text-sky-600" />
                <h3 className="font-black text-slate-900 text-sm">
                  Chi Tiết Log #{viewingMetadata.id} - [{viewingMetadata.actionType}]
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setViewingMetadata(null)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 space-y-4 max-h-[70vh] overflow-y-auto text-xs">
              <div className="grid grid-cols-2 gap-3 p-3 bg-slate-50 rounded-2xl border border-slate-100">
                <div>
                  <span className="text-slate-400 block text-[10px] uppercase font-bold">Người thực hiện:</span>
                  <span className="font-bold text-slate-800">
                    {viewingMetadata.userName || (viewingMetadata.userId ? `User #${viewingMetadata.userId}` : 'Khách vãng lai')}
                  </span>
                </div>
                <div>
                  <span className="text-slate-400 block text-[10px] uppercase font-bold">Vai trò:</span>
                  <div>{getRoleBadge(viewingMetadata.role)}</div>
                </div>
                <div>
                  <span className="text-slate-400 block text-[10px] uppercase font-bold">Địa chỉ IP:</span>
                  <span className="font-mono font-bold text-slate-800">{viewingMetadata.ipAddress}</span>
                </div>
                <div>
                  <span className="text-slate-400 block text-[10px] uppercase font-bold">Thời gian:</span>
                  <span className="font-mono text-slate-800">{new Date(viewingMetadata.createdAt).toLocaleString('vi-VN')}</span>
                </div>
              </div>

              <div>
                <span className="text-slate-500 font-bold block mb-1">Thiết bị &amp; User Agent:</span>
                <p className="p-2.5 bg-slate-50 rounded-xl text-[11px] font-mono text-slate-600 break-all border border-slate-100">
                  {viewingMetadata.userAgent || 'N/A'}
                </p>
              </div>

              <div>
                <span className="text-slate-500 font-bold block mb-1">Dữ liệu Context (JSON Payload):</span>
                <pre className="p-3 bg-slate-900 text-emerald-400 rounded-2xl text-[11px] font-mono overflow-x-auto">
                  {(() => {
                    try {
                      const parsed = typeof viewingMetadata.metadata === 'string'
                        ? JSON.parse(viewingMetadata.metadata)
                        : viewingMetadata.metadata;
                      return JSON.stringify(parsed, null, 2);
                    } catch {
                      return viewingMetadata.metadata || '{}';
                    }
                  })()}
                </pre>
              </div>
            </div>

            <div className="px-6 py-3 border-t border-slate-100 bg-slate-50/70 flex justify-end">
              <button
                type="button"
                onClick={() => setViewingMetadata(null)}
                className="px-4 py-2 bg-slate-200 hover:bg-slate-300 text-slate-700 font-bold rounded-xl text-xs cursor-pointer"
              >
                Đóng
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
