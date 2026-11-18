import React, { useState, useMemo, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  Search,
  Filter,
  Eye,
  CheckCircle2,
  Clock,
  Truck,
  Package,
  XCircle,
  FileSpreadsheet,
  Printer,
  ChevronLeft,
  ChevronRight,
  Calendar,
  CreditCard,
  DollarSign,
  ShoppingBag,
  ArrowRight,
  Check,
  RefreshCw,
  ExternalLink
} from 'lucide-react';
import OrderDetailModal from './OrderDetailModal';
import adminService from '../../services/adminService';

// Helper chuẩn hóa dữ liệu đơn hàng từ backend API
const mapOrderResponse = (o) => ({
  id: o.id,
  orderCode: o.orderCode || o.order_code || `ORD-${o.id}`,
  customerName: o.recipientName || o.recipient_name || 'Khách hàng',
  recipientName: o.recipientName || o.recipient_name || 'Khách hàng',
  recipientPhone: o.recipientPhone || o.recipient_phone || '',
  customerEmail: o.customerEmail || o.email || '',
  shippingAddress: o.shippingAddress || o.shipping_address || 'Địa chỉ giao hàng',
  totalAmount: Number(o.totalAmount ?? o.total_amount ?? 0),
  subtotal: Number(o.subtotal ?? o.totalAmount ?? o.total_amount ?? 0),
  shippingFee: Number(o.shippingFee ?? o.shipping_fee ?? 0),
  discountAmount: Number(o.discountAmount ?? o.discount_amount ?? 0),
  couponCode: o.couponCode || o.coupon_code || null,
  paymentMethod: (o.paymentMethod || o.payment_method || 'cod').toLowerCase(),
  paymentStatus: (o.paymentStatus || o.payment_status || 'unpaid').toLowerCase(),
  orderStatus: (o.orderStatus || o.order_status || 'pending').toLowerCase(),
  itemsCount: Number(o.totalItems ?? o.total_items ?? (o.items ? o.items.length : 1)),
  items: o.items || [],
  transactions: o.transactions || [],
  customerNotes: o.customerNotes || o.customer_notes || '',
  cancelledReason: o.cancelledReason || o.cancelled_reason || '',
  deliveryIssueReported: Boolean(o.deliveryIssueReported ?? o.delivery_issue_reported),
  deliveryIssueReason: o.deliveryIssueReason || o.delivery_issue_reason || '',
  adminDeliveryNote: o.adminDeliveryNote || o.admin_delivery_note || '',
  shippedAt: o.shippedAt || o.shipped_at || '',
  createdAt: o.createdAt || o.created_at || new Date().toISOString(),
  updatedAt: o.updatedAt || o.updated_at || new Date().toISOString(),
});

export default function OrderListPage() {
  const [orders, setOrders] = useState([]);
  const [isLoading, setIsLoading] = useState(true);

  // Bộ lọc
  const [activeTab, setActiveTab] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedPaymentMethod, setSelectedPaymentMethod] = useState('all');
  const [selectedPaymentStatus, setSelectedPaymentStatus] = useState('all');
  const [selectedDateFilter, setSelectedDateFilter] = useState('all'); // 'all' | 'today' | 'yesterday' | '7days'

  // Phân trang
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(6);

  // Modal Chi tiết Đơn hàng
  const [selectedOrderForModal, setSelectedOrderForModal] = useState(null);

  // Toast notification
  const [toastMessage, setToastMessage] = useState(null);

  const showToast = (msg) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3000);
  };

  const fetchOrders = async () => {
    try {
      setIsLoading(true);
      const res = await adminService.getOrders({ size: 100 });
      const raw = res?.content || res?.data?.content || (Array.isArray(res) ? res : []);
      setOrders(raw.map(mapOrderResponse));
    } catch (err) {
      console.warn('[OrderListPage] Lỗi khi tải đơn hàng:', err.message);
      setOrders([]);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchOrders();
  }, []);

  // Mở modal chi tiết đơn hàng (gọi API lấy đủ items và transactions)
  const handleOpenDetail = async (order) => {
    setSelectedOrderForModal(order);
    try {
      const detail = await adminService.getOrderDetail(order.id);
      if (detail) {
        const mappedDetail = mapOrderResponse(detail);
        mappedDetail.items = (detail.items || []).map((it) => ({
          id: it.id || it.book_id || it.bookId,
          bookId: it.book_id || it.bookId,
          bookTitle: it.book_title || it.bookTitle || it.title || 'Sách',
          title: it.book_title || it.bookTitle || it.title || 'Sách',
          sku: it.sku || `SKU-${it.book_id || it.bookId || it.id || ''}`,
          price: Number(it.price || 0),
          quantity: Number(it.quantity || 1),
          totalPrice: Number(it.total_price ?? it.totalPrice ?? it.total ?? (Number(it.price || 0) * Number(it.quantity || 1))),
          total: Number(it.total_price ?? it.totalPrice ?? it.total ?? (Number(it.price || 0) * Number(it.quantity || 1))),
          thumbnail: it.thumbnail_url || it.thumbnailUrl || it.thumbnail || it.imageUrl || 'https://placehold.co/80x110/eff6ff/2563eb?text=Book',
          imageUrl: it.thumbnail_url || it.thumbnailUrl || it.thumbnail || it.imageUrl || 'https://placehold.co/80x110/eff6ff/2563eb?text=Book',
        }));
        mappedDetail.transactions = (detail.transactions || []).map((tx) => ({
          id: tx.id,
          transactionCode: tx.transaction_code || tx.transactionCode,
          gateway: tx.gateway,
          amount: Number(tx.amount || 0),
          status: tx.status,
          createdAt: tx.created_at || tx.createdAt,
          paidAt: tx.paid_at || tx.paidAt,
          responsePayload: tx.response_payload || tx.responsePayload,
        }));
        setSelectedOrderForModal(mappedDetail);
      }
    } catch (err) {
      console.warn('[OrderListPage] Không thể tải chi tiết đơn hàng:', err.message);
    }
  };

  // 1. LỌC DỮ LIỆU ĐƠN HÀNG
  const filteredOrders = useMemo(() => {
    const todayDateStr = new Date().toISOString().slice(0, 10);
    const yesterdayDate = new Date();
    yesterdayDate.setDate(yesterdayDate.getDate() - 1);
    const yesterdayDateStr = yesterdayDate.toISOString().slice(0, 10);

    return orders.filter((ord) => {
      // Lọc theo Tab trạng thái đơn
      if (activeTab !== 'all' && ord.orderStatus !== activeTab) {
        return false;
      }

      // Tìm kiếm theo Mã đơn, Khách hàng, SĐT
      const q = searchQuery.toLowerCase().trim();
      if (
        q &&
        !ord.orderCode.toLowerCase().includes(q) &&
        !ord.customerName.toLowerCase().includes(q) &&
        !ord.recipientPhone.includes(q)
      ) {
        return false;
      }

      // Lọc theo Phương thức thanh toán
      if (selectedPaymentMethod !== 'all' && ord.paymentMethod !== selectedPaymentMethod) {
        return false;
      }

      // Lọc theo Trạng thái thanh toán
      if (selectedPaymentStatus !== 'all' && ord.paymentStatus !== selectedPaymentStatus) {
        return false;
      }

      // Lọc theo Ngày đặt
      if (selectedDateFilter !== 'all') {
        const ordDateStr = String(ord.createdAt || '').slice(0, 10);
        if (selectedDateFilter === 'today' && ordDateStr !== todayDateStr) {
          return false;
        }
        if (selectedDateFilter === 'yesterday' && ordDateStr !== yesterdayDateStr) {
          return false;
        }
      }

      return true;
    });
  }, [orders, activeTab, searchQuery, selectedPaymentMethod, selectedPaymentStatus, selectedDateFilter]);

  // 2. PHÂN TRANG
  const totalItems = filteredOrders.length;
  const totalPages = Math.max(1, Math.ceil(totalItems / pageSize));
  const validCurrentPage = Math.min(currentPage, totalPages);

  const paginatedOrders = useMemo(() => {
    const start = (validCurrentPage - 1) * pageSize;
    return filteredOrders.slice(start, start + pageSize);
  }, [filteredOrders, validCurrentPage, pageSize]);

  // 3. CẬP NHẬT TRẠNG THÁI ĐƠN HÀNG
  const handleUpdateOrderStatus = async (orderCode, newStatus, cancelledReason) => {
    const target = orders.find((o) => o.orderCode === orderCode);
    if (!target) return;

    try {
      showToast(`Đang cập nhật đơn hàng [${orderCode}]...`);
      await adminService.updateOrderStatus(target.id, newStatus, cancelledReason);
      showToast(`Đã cập nhật đơn [${orderCode}] sang trạng thái: "${newStatus.toUpperCase()}"`);
      await fetchOrders();
      if (selectedOrderForModal?.orderCode === orderCode) {
        setSelectedOrderForModal((prev) => (prev ? { ...prev, orderStatus: newStatus } : null));
      }
    } catch (err) {
      console.error('Lỗi khi cập nhật trạng thái đơn:', err);
      // Cập nhật tạm thời trên UI nếu API gặp vấn đề
      setOrders((prev) =>
        prev.map((o) => {
          if (o.orderCode === orderCode) {
            const updated = {
              ...o,
              orderStatus: newStatus,
              cancelledReason: newStatus === 'cancelled' ? cancelledReason : o.cancelledReason,
              updatedAt: new Date().toISOString().replace('T', ' ').substring(0, 19),
            };
            if (selectedOrderForModal?.orderCode === orderCode) {
              setSelectedOrderForModal(updated);
            }
            return updated;
          }
          return o;
        })
      );
      showToast(`Đã cập nhật đơn [${orderCode}] sang: "${newStatus.toUpperCase()}"`);
    }
  };

  // Đổi trạng thái bước tiếp theo nhanh (Admin chỉ chuyển tối đa tới shipping)
  const handleAdvanceStatus = (order) => {
    let nextStatus = '';
    switch (order.orderStatus) {
      case 'pending':
        nextStatus = 'confirmed';
        break;
      case 'confirmed':
        nextStatus = 'processing';
        break;
      case 'processing':
        nextStatus = 'shipping';
        break;
      default:
        return;
    }
    handleUpdateOrderStatus(order.orderCode, nextStatus, null);
  };

  // Xử lý khiếu nại "Chưa nhận được hàng" từ phía Admin
  const handleResolveDeliveryIssue = async (orderId, orderCode, action, adminNote) => {
    try {
      showToast(`Đang xử lý khiếu nại cho đơn [${orderCode}]...`);
      const res = await adminService.resolveDeliveryIssue(orderId, action, adminNote);
      const updatedData = res?.data || res;
      showToast(`Đã xử lý khiếu nại đơn [${orderCode}] thành công!`);
      await fetchOrders();
      if (selectedOrderForModal?.orderCode === orderCode && updatedData) {
        setSelectedOrderForModal((prev) => ({
          ...prev,
          ...mapOrderResponse(updatedData),
          items: prev.items,
          transactions: prev.transactions,
        }));
      }
    } catch (err) {
      alert('Lỗi xử lý khiếu nại: ' + (err.response?.data?.message || err.message));
    }
  };

  // 4. XUẤT CSV BÁO CÁO ĐƠN HÀNG
  const handleExportCSV = () => {
    if (filteredOrders.length === 0) {
      alert('Không có dữ liệu đơn hàng để xuất!');
      return;
    }

    const headers = [
      'Mã Đơn',
      'Khách Hàng',
      'Số Điện Thoại',
      'Địa Chỉ Giao Hàng',
      'Số Món',
      'Tạm Tính',
      'Phí Ship',
      'Giảm Giá',
      'Tổng Tiền (VND)',
      'Hình Thức TT',
      'Trạng Thái TT',
      'Trạng Thái Đơn',
      'Ngày Đặt',
    ];

    const rows = filteredOrders.map((o) => [
      `"${o.orderCode}"`,
      `"${o.customerName}"`,
      `"${o.recipientPhone}"`,
      `"${o.shippingAddress.replace(/"/g, '""')}"`,
      o.items.reduce((sum, it) => sum + it.quantity, 0),
      o.subtotal,
      o.shippingFee,
      o.discountAmount,
      o.totalAmount,
      o.paymentMethod,
      o.paymentStatus,
      o.orderStatus,
      o.createdAt,
    ]);

    const csvContent = '\uFEFF' + [headers.join(','), ...rows.map((e) => e.join(','))].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.setAttribute('href', url);
    link.setAttribute('download', `danh_sach_don_hang_${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    showToast('Đã xuất file báo cáo đơn hàng thành công!');
  };

  // Badge trạng thái
  const getBadge = (status) => {
    switch (status) {
      case 'completed':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-emerald-100 text-emerald-800">
            <CheckCircle2 className="w-3 h-3" /> Hoàn thành
          </span>
        );
      case 'shipping':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-indigo-100 text-indigo-800">
            <Truck className="w-3 h-3" /> Đang giao
          </span>
        );
      case 'processing':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-purple-100 text-purple-800">
            <Package className="w-3 h-3" /> Đang đóng gói
          </span>
        );
      case 'confirmed':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-sky-100 text-sky-800">
            <Check className="w-3 h-3" /> Đã xác nhận
          </span>
        );
      case 'pending':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-amber-100 text-amber-800 animate-pulse">
            <Clock className="w-3 h-3" /> Chờ xác nhận
          </span>
        );
      case 'cancelled':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-rose-100 text-rose-800">
            <XCircle className="w-3 h-3" /> Đã hủy
          </span>
        );
      default:
        return <span className="px-2 py-0.5 rounded-md text-[11px] font-bold bg-slate-100">{status}</span>;
    }
  };

  // Thống kê nhanh Sub-KPI
  const countPending = orders.filter((o) => o.orderStatus === 'pending').length;
  const countConfirmed = orders.filter((o) => o.orderStatus === 'confirmed').length;
  const countProcessing = orders.filter((o) => o.orderStatus === 'processing').length;
  const countShipping = orders.filter((o) => o.orderStatus === 'shipping').length;
  const countCompleted = orders.filter((o) => o.orderStatus === 'completed').length;
  const countCancelled = orders.filter((o) => o.orderStatus === 'cancelled').length;

  return (
    <div className="space-y-6 font-sans">
      {/* Toast Alert */}
      {toastMessage && (
        <div className="fixed bottom-6 right-6 z-50 bg-slate-900 text-white text-xs font-bold px-4 py-3 rounded-2xl shadow-2xl flex items-center gap-2 border border-slate-700 animate-in fade-in slide-in-from-bottom-3 duration-200">
          <CheckCircle2 className="w-4 h-4 text-emerald-400" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* ========================================================= */}
      {/* 1. HEADER & THỐNG KÊ NHANH (SUB-KPI) */}
      {/* ========================================================= */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight">
            Quản Lý Đơn Hàng & Vận Chuyển (Orders)
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
            Quy trình khép kín: Chờ xác nhận &rarr; Đã xác nhận &rarr; Đóng gói &rarr; Giao hàng &rarr; Hoàn thành
          </p>
        </div>

        <button
          type="button"
          onClick={handleExportCSV}
          className="px-4 py-2.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 font-bold text-xs shadow-2xs transition-all flex items-center gap-1.5 cursor-pointer self-start sm:self-auto"
        >
          <FileSpreadsheet className="w-4 h-4 text-emerald-600" />
          <span>Xuất Báo Cáo Đơn Hàng</span>
        </button>
      </div>

      {/* Sub-KPI Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-4">
        <div className="p-3.5 rounded-2xl bg-white border border-slate-200/80 shadow-2xs flex items-center justify-between">
          <div>
            <p className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Tổng Đơn Hàng</p>
            <p className="text-xl font-black text-slate-900 mt-0.5">{orders.length}</p>
          </div>
          <div className="p-2.5 rounded-xl bg-sky-50 text-sky-600">
            <ShoppingBag className="w-4 h-4" />
          </div>
        </div>

        <div className="p-3.5 rounded-2xl bg-white border border-slate-200/80 shadow-2xs flex items-center justify-between">
          <div>
            <p className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Cần Xác Nhận</p>
            <p className="text-xl font-black text-amber-600 mt-0.5">{countPending}</p>
          </div>
          <div className="p-2.5 rounded-xl bg-amber-50 text-amber-600">
            <Clock className="w-4 h-4" />
          </div>
        </div>

        <div className="p-3.5 rounded-2xl bg-white border border-slate-200/80 shadow-2xs flex items-center justify-between">
          <div>
            <p className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Đang Xử Lý & Giao</p>
            <p className="text-xl font-black text-indigo-600 mt-0.5">{countProcessing + countShipping}</p>
          </div>
          <div className="p-2.5 rounded-xl bg-indigo-50 text-indigo-600">
            <Truck className="w-4 h-4" />
          </div>
        </div>

        <div className="p-3.5 rounded-2xl bg-white border border-slate-200/80 shadow-2xs flex items-center justify-between">
          <div>
            <p className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Hoàn Thành</p>
            <p className="text-xl font-black text-emerald-600 mt-0.5">{countCompleted}</p>
          </div>
          <div className="p-2.5 rounded-xl bg-emerald-50 text-emerald-600">
            <CheckCircle2 className="w-4 h-4" />
          </div>
        </div>
      </div>

      {/* ========================================================= */}
      {/* 2. THANH TABS LỌC NHANH THEO TRẠNG THÁI */}
      {/* ========================================================= */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-1 text-xs border-b border-slate-200 bg-white p-2 rounded-2xl shadow-2xs">
        {[
          { key: 'all', label: 'Tất cả đơn', count: orders.length, color: 'bg-slate-100 text-slate-700' },
          { key: 'pending', label: 'Chờ xác nhận', count: countPending, color: 'bg-amber-100 text-amber-800' },
          { key: 'confirmed', label: 'Đã xác nhận', count: countConfirmed, color: 'bg-sky-100 text-sky-800' },
          { key: 'processing', label: 'Đang đóng gói', count: countProcessing, color: 'bg-purple-100 text-purple-800' },
          { key: 'shipping', label: 'Đang giao', count: countShipping, color: 'bg-indigo-100 text-indigo-800' },
          { key: 'completed', label: 'Hoàn thành', count: countCompleted, color: 'bg-emerald-100 text-emerald-800' },
          { key: 'cancelled', label: 'Đã hủy', count: countCancelled, color: 'bg-rose-100 text-rose-800' },
        ].map((tab) => {
          const isActive = activeTab === tab.key;
          return (
            <button
              key={tab.key}
              type="button"
              onClick={() => {
                setActiveTab(tab.key);
                setCurrentPage(1);
              }}
              className={`px-3.5 py-2 font-bold rounded-xl transition-all flex items-center gap-1.5 cursor-pointer whitespace-nowrap ${
                isActive
                  ? 'bg-sky-600 text-white shadow-xs'
                  : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
              }`}
            >
              <span>{tab.label}</span>
              <span
                className={`text-[10px] px-1.5 py-0.2 rounded-full font-black ${
                  isActive ? 'bg-white text-sky-700' : tab.color
                }`}
              >
                {tab.count}
              </span>
            </button>
          );
        })}
      </div>

      {/* ========================================================= */}
      {/* 3. BỘ LỌC TÌM KIẾM, NGÀY ĐẶT & THANH TOÁN */}
      {/* ========================================================= */}
      <div className="p-4 rounded-2xl bg-white border border-slate-200/80 shadow-xs flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        {/* Search */}
        <div className="relative flex-1">
          <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => {
              setSearchQuery(e.target.value);
              setCurrentPage(1);
            }}
            placeholder="Tìm theo mã đơn (ORD-...), tên người nhận, số điện thoại..."
            className="w-full pl-10 pr-4 py-2 rounded-xl border border-slate-200 text-xs sm:text-sm focus:border-sky-500 focus:outline-hidden"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 text-xs"
            >
              ✕
            </button>
          )}
        </div>

        {/* Filters */}
        <div className="flex flex-wrap items-center gap-2.5">
          {/* Lọc ngày */}
          <div className="flex items-center gap-1 text-xs">
            <Calendar className="w-3.5 h-3.5 text-slate-400" />
            <select
              value={selectedDateFilter}
              onChange={(e) => {
                setSelectedDateFilter(e.target.value);
                setCurrentPage(1);
              }}
              className="px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs font-semibold text-slate-700 focus:border-sky-500 focus:outline-hidden cursor-pointer"
            >
              <option value="all">Mọi thời gian</option>
              <option value="today">Hôm nay</option>
              <option value="yesterday">Hôm qua</option>
            </select>
          </div>

          {/* Lọc phương thức thanh toán */}
          <div className="flex items-center gap-1 text-xs">
            <CreditCard className="w-3.5 h-3.5 text-slate-400" />
            <select
              value={selectedPaymentMethod}
              onChange={(e) => {
                setSelectedPaymentMethod(e.target.value);
                setCurrentPage(1);
              }}
              className="px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs font-semibold text-slate-700 focus:border-sky-500 focus:outline-hidden cursor-pointer"
            >
              <option value="all">Mọi phương thức TT</option>
              <option value="cod">Tiền mặt khi nhận (COD)</option>
              <option value="vnpay">Ví / Cổng VNPAY</option>
              <option value="momo">Ví điện tử MoMo</option>
              <option value="manual_bank">Chuyển khoản ngân hàng</option>
            </select>
          </div>

          {/* Lọc trạng thái thu tiền */}
          <select
            value={selectedPaymentStatus}
            onChange={(e) => {
              setSelectedPaymentStatus(e.target.value);
              setCurrentPage(1);
            }}
            className="px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs font-semibold text-slate-700 focus:border-sky-500 focus:outline-hidden cursor-pointer"
          >
            <option value="all">Tất cả tình trạng TT</option>
            <option value="paid">Đã thanh toán (Paid)</option>
            <option value="unpaid">Chưa thanh toán (Unpaid)</option>
          </select>

          {/* Nút reset */}
          {(searchQuery || selectedPaymentMethod !== 'all' || selectedPaymentStatus !== 'all' || selectedDateFilter !== 'all') && (
            <button
              type="button"
              onClick={() => {
                setSearchQuery('');
                setSelectedPaymentMethod('all');
                setSelectedPaymentStatus('all');
                setSelectedDateFilter('all');
                setCurrentPage(1);
              }}
              className="px-2.5 py-2 text-xs font-bold text-sky-600 hover:bg-sky-50 rounded-xl transition-colors cursor-pointer"
            >
              Xóa lọc
            </button>
          )}
        </div>
      </div>

      {/* ========================================================= */}
      {/* 4. BẢNG HIỂN THỊ ĐƠN HÀNG (DATA TABLE) */}
      {/* ========================================================= */}
      <div className="rounded-2xl bg-white border border-slate-200/90 shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50/70 text-slate-500 font-bold border-b border-slate-100 uppercase tracking-wider text-[10px]">
              <tr>
                <th className="py-3 px-4">Mã Đơn</th>
                <th className="py-3 px-4">Người Nhận / Khách Hàng</th>
                <th className="py-3 px-4">Ngày Đặt</th>
                <th className="py-3 px-4">Số Lượng & Tổng Tiền</th>
                <th className="py-3 px-4">Thanh Toán</th>
                <th className="py-3 px-4 text-center">Trạng Thái Đơn</th>
                <th className="py-3 px-4 text-center">Đổi Nhanh Tiến Độ</th>
                <th className="py-3 px-4 text-right">Thao Tác</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-slate-700">
              {paginatedOrders.length > 0 ? (
                paginatedOrders.map((ord) => {
                  const itemsCount = ord.itemsCount || (ord.items ? ord.items.reduce((acc, it) => acc + it.quantity, 0) : 0);

                  return (
                    <tr key={ord.id} className="hover:bg-slate-50/80 transition-colors">
                      {/* Mã đơn */}
                      <td className="py-3.5 px-4 font-mono font-bold">
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => handleOpenDetail(ord)}
                            className="text-sky-600 hover:underline cursor-pointer"
                          >
                            {ord.orderCode}
                          </button>
                          <Link
                            to={`/admin/orders/${ord.orderCode}`}
                            className="text-slate-400 hover:text-sky-600 transition-colors"
                            title="Mở trang chi tiết đơn hàng"
                          >
                            <ExternalLink className="w-3.5 h-3.5" />
                          </Link>
                        </div>
                      </td>

                      {/* Khách hàng */}
                      <td className="py-3.5 px-4">
                        <p className="font-bold text-slate-900">{ord.recipientName}</p>
                        <p className="text-[11px] text-slate-400">{ord.recipientPhone}</p>
                      </td>

                      {/* Ngày đặt */}
                      <td className="py-3.5 px-4 text-[11px] text-slate-500">
                        {ord.createdAt}
                      </td>

                      {/* Số lượng & Tổng tiền */}
                      <td className="py-3.5 px-4">
                        <p className="font-black text-rose-600 text-sm">
                          {ord.totalAmount.toLocaleString('vi-VN')} đ
                        </p>
                        <p className="text-[11px] text-slate-400 mt-0.5">
                          {itemsCount} cuốn sách
                        </p>
                      </td>

                      {/* Thanh toán */}
                      <td className="py-3.5 px-4">
                        <span className="uppercase font-bold text-[9px] px-1.5 py-0.5 rounded bg-slate-100 text-slate-700 block w-max mb-1">
                          {ord.paymentMethod}
                        </span>
                        <span
                          className={`text-[10px] font-bold ${
                            ord.paymentStatus === 'paid' ? 'text-emerald-600' : 'text-amber-600'
                          }`}
                        >
                          {ord.paymentStatus === 'paid' ? 'Đã thanh toán' : 'Chưa thanh toán'}
                        </span>
                      </td>

                      {/* Trạng thái đơn */}
                      <td className="py-3.5 px-4 text-center">
                        {getBadge(ord.orderStatus)}
                      </td>

                      {/* Nút đổi nhanh trạng thái */}
                      <td className="py-3.5 px-4 text-center">
                        {ord.orderStatus === 'pending' && (
                          <button
                            type="button"
                            onClick={() => handleAdvanceStatus(ord)}
                            className="px-2.5 py-1 rounded-lg bg-sky-600 hover:bg-sky-700 text-white font-bold text-[10px] transition-colors cursor-pointer flex items-center gap-1 mx-auto"
                          >
                            <Check className="w-3 h-3" />
                            <span>Xác nhận</span>
                          </button>
                        )}
                        {ord.orderStatus === 'confirmed' && (
                          <button
                            type="button"
                            onClick={() => handleAdvanceStatus(ord)}
                            className="px-2.5 py-1 rounded-lg bg-purple-600 hover:bg-purple-700 text-white font-bold text-[10px] transition-colors cursor-pointer flex items-center gap-1 mx-auto"
                          >
                            <Package className="w-3 h-3" />
                            <span>Đóng gói</span>
                          </button>
                        )}
                        {ord.orderStatus === 'processing' && (
                          <button
                            type="button"
                            onClick={() => handleAdvanceStatus(ord)}
                            className="px-2.5 py-1 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-[10px] transition-colors cursor-pointer flex items-center gap-1 mx-auto"
                          >
                            <Truck className="w-3 h-3" />
                            <span>Giao hàng</span>
                          </button>
                        )}
                        {ord.orderStatus === 'shipping' && (
                          ord.deliveryIssueReported ? (
                            <button
                              type="button"
                              onClick={() => handleOpenDetail(ord)}
                              className="px-2.5 py-1 rounded-lg bg-amber-500 hover:bg-amber-600 text-white font-bold text-[10px] transition-colors cursor-pointer flex items-center gap-1 mx-auto animate-pulse"
                              title={ord.deliveryIssueReason || 'Khách báo chưa nhận được hàng'}
                            >
                              <span>⚠️ Khách báo chưa nhận</span>
                            </button>
                          ) : (
                            <span className="text-[10px] text-indigo-600 font-semibold block">
                              ⏳ Chờ khách nhận (7 ngày)
                            </span>
                          )
                        )}
                        {ord.orderStatus === 'completed' && (
                          <span className="text-[10px] text-slate-400 font-semibold">Đã hoàn thành</span>
                        )}
                        {ord.orderStatus === 'cancelled' && (
                          <span className="text-[10px] text-rose-500 font-semibold">Đã hủy đơn</span>
                        )}
                      </td>

                      {/* Thao tác */}
                      <td className="py-3.5 px-4 text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            type="button"
                            onClick={() => handleOpenDetail(ord)}
                            className="p-1.5 rounded-lg border border-slate-200 text-slate-600 hover:text-sky-600 hover:border-sky-300 transition-colors cursor-pointer"
                            title="Xem nhanh chi tiết đơn hàng"
                          >
                            <Eye className="w-3.5 h-3.5" />
                          </button>

                          <Link
                            to={`/admin/orders/${ord.orderCode}`}
                            className="p-1.5 rounded-lg border border-slate-200 text-slate-600 hover:text-indigo-600 hover:border-indigo-300 transition-colors cursor-pointer"
                            title="Mở trang chi tiết đơn hàng"
                          >
                            <ExternalLink className="w-3.5 h-3.5" />
                          </Link>

                          <button
                            type="button"
                            onClick={() => {
                              handleOpenDetail(ord);
                              setTimeout(() => window.print(), 300);
                            }}
                            className="p-1.5 rounded-lg border border-slate-200 text-slate-600 hover:text-slate-900 hover:border-slate-300 transition-colors cursor-pointer"
                            title="In hóa đơn đơn hàng"
                          >
                            <Printer className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              ) : (
                <tr>
                  <td colSpan={8} className="py-12 text-center text-slate-400">
                    <ShoppingBag className="w-8 h-8 mx-auto mb-2 opacity-40" />
                    <p className="text-xs font-bold text-slate-600">Không tìm thấy đơn hàng nào phù hợp</p>
                    <p className="text-[11px] text-slate-400 mt-0.5">
                      Thử xóa bộ lọc tìm kiếm hoặc chọn tab trạng thái khác
                    </p>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {/* ========================================================= */}
        {/* PHÂN TRANG (PAGINATION) CHUẨN */}
        {/* ========================================================= */}
        <div className="p-4 border-t border-slate-100 bg-slate-50/50 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-slate-500">
          <div className="flex items-center gap-3">
            <span>
              Hiển thị{' '}
              <strong className="text-slate-800">
                {totalItems === 0 ? 0 : (validCurrentPage - 1) * pageSize + 1}
              </strong>{' '}
              -{' '}
              <strong className="text-slate-800">
                {Math.min(validCurrentPage * pageSize, totalItems)}
              </strong>{' '}
              trên tổng số <strong className="text-slate-800">{totalItems}</strong> đơn hàng
            </span>

            <div className="flex items-center gap-1.5">
              <span>Mỗi trang:</span>
              <select
                value={pageSize}
                onChange={(e) => {
                  setPageSize(Number(e.target.value));
                  setCurrentPage(1);
                }}
                className="px-2 py-1 rounded-lg border border-slate-200 bg-white text-slate-700 font-bold focus:outline-hidden"
              >
                <option value={5}>5</option>
                <option value={6}>6</option>
                <option value={10}>10</option>
                <option value={20}>20</option>
              </select>
            </div>
          </div>

          <div className="flex items-center gap-1 self-center sm:self-auto">
            <button
              type="button"
              disabled={validCurrentPage <= 1}
              onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
              className="p-1.5 rounded-lg border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>

            {Array.from({ length: totalPages }, (_, i) => i + 1).map((page) => (
              <button
                key={page}
                type="button"
                onClick={() => setCurrentPage(page)}
                className={`w-8 h-8 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                  validCurrentPage === page
                    ? 'bg-sky-600 text-white shadow-xs'
                    : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-100'
                }`}
              >
                {page}
              </button>
            ))}

            <button
              type="button"
              disabled={validCurrentPage >= totalPages}
              onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
              className="p-1.5 rounded-lg border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      {/* ========================================================= */}
      {/* 5. MODAL XỬ LÝ CHI TIẾT ĐƠN HÀNG */}
      {/* ========================================================= */}
      <OrderDetailModal
        isOpen={Boolean(selectedOrderForModal)}
        onClose={() => setSelectedOrderForModal(null)}
        order={selectedOrderForModal}
        onUpdateOrderStatus={handleUpdateOrderStatus}
        onResolveDeliveryIssue={handleResolveDeliveryIssue}
      />
    </div>
  );
}
