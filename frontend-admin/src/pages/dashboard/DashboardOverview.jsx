import React, { useState, useMemo, useEffect } from 'react';
import { Link } from 'react-router-dom';
import adminService from '../../services/adminService';
import CreateGoodsReceiptModal from '../inventory/CreateGoodsReceiptModal';
import {
  TrendingUp,
  ShoppingBag,
  BookOpen,
  Users,
  AlertTriangle,
  ArrowUpRight,
  ArrowDownRight,
  Calendar,
  Clock,
  CheckCircle2,
  XCircle,
  Eye,
  Plus,
  RefreshCw,
  Truck,
  CreditCard,
  ChevronRight,
  FileText,
  Package,
  Layers,
  X,
  Check
} from 'lucide-react';

// ====================================================================
// 1. MOCK DATA CHUẨN ĐỒNG BỘ CSDL MYSQL (orders, order_items, books, users)
// ====================================================================

export const KPI_DATA = {
  revenueToday: 8450000,
  revenueTodayGrowth: 15.4, // +15.4% so với hôm qua
  revenueMonth: 128650000,
  revenueMonthGrowth: 18.2, // +18.2% so với tháng trước
  newOrdersPending: 18,
  totalOrdersMonth: 1420,
  ordersGrowth: 12.3,
  booksSoldMonth: 3850,
  booksSoldGrowth: 24.5,
  newCustomersMonth: 325,
  customersGrowth: 9.8,
};

// Dữ liệu 7 ngày gần nhất (Doanh thu & Số đơn)
export const REVENUE_LAST_7_DAYS = [
  { label: 'Thứ 2 (22/10)', date: '22/10', revenue: 11200000, orders: 125 },
  { label: 'Thứ 3 (23/10)', date: '23/10', revenue: 13500000, orders: 148 },
  { label: 'Thứ 4 (24/10)', date: '24/10', revenue: 10800000, orders: 118 },
  { label: 'Thứ 5 (25/10)', date: '25/10', revenue: 14200000, orders: 160 },
  { label: 'Thứ 6 (26/10)', date: '26/10', revenue: 18500000, orders: 205 },
  { label: 'Thứ 7 (27/10)', date: '27/10', revenue: 22400000, orders: 242 },
  { label: 'Chủ Nhật (28/10)', date: 'Hôm nay', revenue: 16800000, orders: 185 },
];

// Dữ liệu 12 tháng trong năm 2026
export const REVENUE_12_MONTHS = [
  { label: 'T1/2026', date: 'T1', revenue: 78000000, orders: 860 },
  { label: 'T2/2026', date: 'T2', revenue: 65000000, orders: 720 },
  { label: 'T3/2026', date: 'T3', revenue: 89000000, orders: 990 },
  { label: 'T4/2026', date: 'T4', revenue: 95000000, orders: 1050 },
  { label: 'T5/2026', date: 'T5', revenue: 104000000, orders: 1150 },
  { label: 'T6/2026', date: 'T6', revenue: 112000000, orders: 1240 },
  { label: 'T7/2026', date: 'T7', revenue: 118000000, orders: 1310 },
  { label: 'T8/2026', date: 'T8', revenue: 108000000, orders: 1200 },
  { label: 'T9/2026', date: 'T9', revenue: 122000000, orders: 1350 },
  { label: 'T10/2026', date: 'T10', revenue: 128650000, orders: 1420 },
  { label: 'T11/2026 (Dự báo)', date: 'T11', revenue: 135000000, orders: 1500 },
  { label: 'T12/2026 (Dự báo)', date: 'T12', revenue: 150000000, orders: 1680 },
];

// Tỷ trọng doanh thu theo thể loại (categories)
export const CATEGORY_SHARE_DATA = [
  { name: 'Sách Kinh Tế & Quản Trị', slug: 'sach-kinh-te', percent: 35, revenue: 45027500, color: '#0284c7', bg: 'bg-sky-600' },
  { name: 'Sách Văn Học - Tiểu Thuyết', slug: 'sach-van-hoc', percent: 28, revenue: 36022000, color: '#6366f1', bg: 'bg-indigo-500' },
  { name: 'Kỹ Năng Sống & Tâm Lý', slug: 'sach-ky-nang-song-dep', percent: 20, revenue: 25730000, color: '#10b981', bg: 'bg-emerald-500' },
  { name: 'Sách Thiếu Nhi & Truyện Tranh', slug: 'sach-thieu-nhi', percent: 12, revenue: 15438000, color: '#f59e0b', bg: 'bg-amber-500' },
  { name: 'Ngoại Ngữ & Tin Học', slug: 'sach-ngoai-ngu', percent: 5, revenue: 6432500, color: '#ec4899', bg: 'bg-pink-500' },
];

// 5 Đơn hàng mới nhất cần xác nhận (kèm order_items chi tiết)
export const RECENT_ORDERS_TO_CONFIRM = [
  {
    id: 1,
    orderCode: 'ORD-20261028-001',
    customerName: 'Nguyễn Văn An',
    customerPhone: '0912345678',
    customerEmail: 'an.nguyen@gmail.com',
    shippingAddress: '123 Đường Sách, Phường Bến Nghé, Quận 1, TP. Hồ Chí Minh',
    paymentMethod: 'vnpay',
    paymentStatus: 'paid', // 'paid' | 'unpaid'
    orderStatus: 'pending', // 'pending' -> cần duyệt
    totalAmount: 345000,
    shippingFee: 25000,
    discountAmount: 20000,
    couponCode: 'BOOKSTORE20',
    createdAt: '28/10/2026 08:30:15',
    items: [
      {
        bookId: 1,
        title: 'Đắc Nhân Tâm (Khổ Lớn Tái Bản)',
        sku: 'BOK-DNT-01',
        price: 68000,
        quantity: 2,
        total: 136000,
        thumbnail: 'https://images.unsplash.com/photo-1544947950-fa07a98d237f?auto=format&fit=crop&w=150&q=80',
      },
      {
        bookId: 3,
        title: 'Tâm Lý Học Về Tiền',
        sku: 'BOK-TLH-03',
        price: 135000,
        quantity: 1,
        total: 135000,
        thumbnail: 'https://images.unsplash.com/photo-1553729459-efe14ef6055d?auto=format&fit=crop&w=150&q=80',
      },
      {
        bookId: 4,
        title: 'Thám Tử Lừng Danh Conan - Tập 102',
        sku: 'BOK-CNN-102',
        price: 22000,
        quantity: 3,
        total: 66000,
        thumbnail: 'https://images.unsplash.com/photo-1544716278-ca5e3f4abd8c?auto=format&fit=crop&w=150&q=80',
      },
    ],
  },
  {
    id: 2,
    orderCode: 'ORD-20261028-002',
    customerName: 'Trần Thị Mai',
    customerPhone: '0987654321',
    customerEmail: 'mai.tran@yahoo.com',
    shippingAddress: '45 Lê Duẩn, Phường Hải Châu 1, Quận Hải Châu, Đà Nẵng',
    paymentMethod: 'cod',
    paymentStatus: 'unpaid',
    orderStatus: 'pending',
    totalAmount: 92000,
    shippingFee: 0,
    discountAmount: 0,
    couponCode: null,
    createdAt: '28/10/2026 08:15:00',
    items: [
      {
        bookId: 2,
        title: 'Mắt Biếc (Bìa Mềm Mới Nhất)',
        sku: 'BOK-MB-02',
        price: 92000,
        quantity: 1,
        total: 92000,
        thumbnail: 'https://images.unsplash.com/photo-1512820790803-83ca734da794?auto=format&fit=crop&w=150&q=80',
      },
    ],
  },
  {
    id: 3,
    orderCode: 'ORD-20261028-003',
    customerName: 'Lê Hoàng Long',
    customerPhone: '0903112233',
    customerEmail: 'long.le@outlook.com',
    shippingAddress: '78 Phố Huế, Phường Hàng Bài, Quận Hoàn Kiếm, Hà Nội',
    paymentMethod: 'momo',
    paymentStatus: 'paid',
    orderStatus: 'pending',
    totalAmount: 480000,
    shippingFee: 25000,
    discountAmount: 50000,
    couponCode: 'SALE10',
    createdAt: '28/10/2026 07:45:20',
    items: [
      {
        bookId: 1,
        title: 'Đắc Nhân Tâm (Khổ Lớn Tái Bản)',
        sku: 'BOK-DNT-01',
        price: 68000,
        quantity: 4,
        total: 272000,
        thumbnail: 'https://images.unsplash.com/photo-1544947950-fa07a98d237f?auto=format&fit=crop&w=150&q=80',
      },
      {
        bookId: 3,
        title: 'Tâm Lý Học Về Tiền',
        sku: 'BOK-TLH-03',
        price: 135000,
        quantity: 1,
        total: 135000,
        thumbnail: 'https://images.unsplash.com/photo-1553729459-efe14ef6055d?auto=format&fit=crop&w=150&q=80',
      },
    ],
  },
  {
    id: 4,
    orderCode: 'ORD-20261027-095',
    customerName: 'Phạm Minh Tuấn',
    customerPhone: '0934556677',
    customerEmail: 'tuan.pm@gmail.com',
    shippingAddress: '12 Nguyễn Trãi, Phường 2, TP. Cần Thơ',
    paymentMethod: 'manual_bank',
    paymentStatus: 'paid',
    orderStatus: 'pending',
    totalAmount: 215000,
    shippingFee: 25000,
    discountAmount: 0,
    couponCode: null,
    createdAt: '27/10/2026 23:10:00',
    items: [
      {
        bookId: 2,
        title: 'Mắt Biếc (Bìa Mềm Mới Nhất)',
        sku: 'BOK-MB-02',
        price: 92000,
        quantity: 2,
        total: 184000,
        thumbnail: 'https://images.unsplash.com/photo-1512820790803-83ca734da794?auto=format&fit=crop&w=150&q=80',
      },
    ],
  },
  {
    id: 5,
    orderCode: 'ORD-20261027-091',
    customerName: 'Vũ Bích Ngọc',
    customerPhone: '0978998877',
    customerEmail: 'ngoc.vu@hotmail.com',
    shippingAddress: '34 Trần Phú, Phường 3, TP. Đà Lạt, Lâm Đồng',
    paymentMethod: 'cod',
    paymentStatus: 'unpaid',
    orderStatus: 'pending',
    totalAmount: 115000,
    shippingFee: 25000,
    discountAmount: 0,
    couponCode: null,
    createdAt: '27/10/2026 21:55:00',
    items: [
      {
        bookId: 5,
        title: 'Bản Đồ Tư Duy Dành Cho Doanh Nhân',
        sku: 'BOK-BDTD-05',
        price: 115000,
        quantity: 1,
        total: 115000,
        thumbnail: 'https://images.unsplash.com/photo-1456513080510-7bf3a84b82f8?auto=format&fit=crop&w=150&q=80',
      },
    ],
  },
];

// Sách sắp hết hàng (stock_quantity <= 5)
export const LOW_STOCK_ALERT_BOOKS = [
  {
    id: 5,
    title: 'Bản Đồ Tư Duy Dành Cho Doanh Nhân',
    sku: 'BOK-BDTD-05',
    isbn: '9786047721345',
    categoryName: 'Sách Kinh Tế',
    publisherName: 'NXB Tổng Hợp',
    stockQuantity: 0, // Hết hàng
    reorderLevel: 15,
    salePrice: 115000,
    thumbnail: 'https://images.unsplash.com/photo-1456513080510-7bf3a84b82f8?auto=format&fit=crop&w=150&q=80',
  },
  {
    id: 2,
    title: 'Mắt Biếc (Bìa Mềm Mới Nhất)',
    sku: 'BOK-MB-02',
    isbn: '9786041074125',
    categoryName: 'Sách Văn Học',
    publisherName: 'NXB Trẻ',
    stockQuantity: 2,
    reorderLevel: 20,
    salePrice: 92000,
    thumbnail: 'https://images.unsplash.com/photo-1512820790803-83ca734da794?auto=format&fit=crop&w=150&q=80',
  },
  {
    id: 1,
    title: 'Đắc Nhân Tâm (Khổ Lớn Tái Bản)',
    sku: 'BOK-DNT-01',
    isbn: '9786045842881',
    categoryName: 'Sách Kỹ Năng - Sống Đẹp',
    publisherName: 'First News - Trí Việt',
    stockQuantity: 4,
    reorderLevel: 30,
    salePrice: 68000,
    thumbnail: 'https://images.unsplash.com/photo-1544947950-fa07a98d237f?auto=format&fit=crop&w=150&q=80',
  },
  {
    id: 3,
    title: 'Tâm Lý Học Về Tiền',
    sku: 'BOK-TLH-03',
    isbn: '9786045698124',
    categoryName: 'Sách Kinh Tế',
    publisherName: '1980 Books',
    stockQuantity: 5,
    reorderLevel: 25,
    salePrice: 135000,
    thumbnail: 'https://images.unsplash.com/photo-1553729459-efe14ef6055d?auto=format&fit=crop&w=150&q=80',
  },
];

// ====================================================================
// 2. MAIN COMPONENT: DashboardOverview
// ====================================================================

export default function DashboardOverview() {
  // Tab hiển thị doanh thu: '7days' | '12months'
  const [chartView, setChartView] = useState('7days');
  // Chế độ xem KPI: 'month' | 'today'
  const [kpiPeriod, setKpiPeriod] = useState('month');

  // Danh sách đơn hàng cần xử lý
  const [ordersToConfirm, setOrdersToConfirm] = useState(RECENT_ORDERS_TO_CONFIRM);
  // Sách sắp hết hàng
  const [lowStockBooks, setLowStockBooks] = useState(LOW_STOCK_ALERT_BOOKS);

  // Thống kê động từ Backend API (kèm fallback KPI_DATA)
  const [kpiStats, setKpiStats] = useState(KPI_DATA);
  const kpiData = kpiStats;
  const [chartData7Days, setChartData7Days] = useState(REVENUE_LAST_7_DAYS);

  const fetchDashboardData = () => {
    adminService.getDashboardStats().then((data) => {
      if (data) {
        const currentMonthRevenue = Number(data.current_month_revenue ?? data.currentMonthRevenue ?? 0);
        const previousMonthRevenue = Number(data.previous_month_revenue ?? data.previousMonthRevenue ?? 0);
        const revenueGrowthRate = Number(data.revenue_growth_rate ?? data.revenueGrowthRate ?? 0);
        const pendingOrdersCount = Number(data.pending_order_count ?? data.pendingOrderCount ?? data.newPendingOrdersCount ?? 0);
        const totalOrdersMonth = Number(data.total_orders ?? data.totalOrders ?? 0);
        const booksSoldMonth = Number(data.total_books ?? data.totalBooks ?? 0);
        const newCustomersMonth = Number(data.total_users ?? data.totalUsers ?? 0);

        setKpiStats((prev) => ({
          ...prev,
          currentMonthRevenue,
          previousMonthRevenue,
          revenueGrowthRate,
          pendingOrdersCount,
          revenueMonth: currentMonthRevenue,
          revenueMonthGrowth: revenueGrowthRate,
          newOrdersPending: pendingOrdersCount,
          totalOrdersMonth,
          booksSoldMonth,
          newCustomersMonth,
        }));

        const rev7Days = data.daily_revenue_last_7_days || data.dailyRevenueLast7Days || data.sevenDaysRevenue;
        if (rev7Days && rev7Days.length > 0) {
          setChartData7Days(rev7Days.map((item) => ({
            label: item.dayOfWeek || item.label || item.date,
            date: item.date,
            revenue: Number(item.revenue ?? item.totalRevenue ?? 0),
            orders: Number(item.order_count ?? item.orderCount ?? item.ordersCount ?? item.orders ?? 0),
          })));
        }

        const rawLowStock = data.low_stock_books || data.lowStockBooks;
        if (rawLowStock && rawLowStock.length > 0) {
          setLowStockBooks(rawLowStock.map((b) => ({
            id: b.id,
            title: b.title,
            slug: b.slug,
            sku: b.sku || ('SKU-' + b.id),
            thumbnail: b.thumbnail_url || b.thumbnailUrl || b.thumbnail || 'https://placehold.co/80x110/eff6ff/2563eb?text=Book',
            stockQuantity: Number(b.stock_quantity ?? b.stockQuantity ?? 0),
            salePrice: Number(b.sale_price ?? b.salePrice ?? 0),
            categoryName: b.category_name || b.categoryName || 'Sách',
          })));
        }
      }
    }).catch((err) => {
      console.warn('Lỗi khi tải thống kê Dashboard từ Backend:', err);
    });

    adminService.getOrders({ orderStatus: 'pending', size: 6 }).then((res) => {
      const orders = res?.content || res?.data?.content || (Array.isArray(res?.data) ? res.data : Array.isArray(res) ? res : []);
      if (orders) {
        setOrdersToConfirm(orders.slice(0, 6).map((o) => ({
          id: o.id,
          orderCode: o.order_code || o.orderCode || `ORD-${o.id}`,
          customerName: o.recipient_name || o.recipientName || o.customerName || 'Khách Hàng',
          customerPhone: o.recipient_phone || o.recipientPhone || o.customerPhone || '0900000000',
          customerEmail: o.customerEmail || o.email || 'khach@bookstore.vn',
          shippingAddress: o.shipping_address || o.shippingAddress || 'Địa chỉ giao hàng',
          paymentMethod: (o.payment_method || o.paymentMethod || 'cod').toLowerCase(),
          paymentStatus: (o.payment_status || o.paymentStatus || 'unpaid').toLowerCase(),
          orderStatus: (o.order_status || o.orderStatus || 'pending').toLowerCase(),
          totalAmount: Number(o.total_amount ?? o.totalAmount ?? 0),
          shippingFee: Number(o.shipping_fee ?? o.shippingFee ?? 0),
          discountAmount: Number(o.discount_amount ?? o.discountAmount ?? 0),
          totalItems: Number(o.total_items ?? o.totalItems ?? 1),
          couponCode: o.coupon_code || o.couponCode || null,
          createdAt: o.created_at || o.createdAt || new Date().toISOString(),
          items: o.items || o.orderItems || [],
        })));
      }
    }).catch((err) => {
      console.warn('Lỗi khi tải danh sách đơn hàng chờ duyệt:', err);
    });
  };

  useEffect(() => {
    fetchDashboardData();
  }, []);

  // Modal xem nhanh đơn hàng
  const [selectedOrderForModal, setSelectedOrderForModal] = useState(null);
  // Hover tooltip cho biểu đồ tròn
  const [hoveredCategory, setHoveredCategory] = useState(null);

  // Mở modal xem nhanh đơn hàng (kèm lấy chi tiết items từ DB)
  const handleOpenQuickViewOrder = async (ord) => {
    setSelectedOrderForModal(ord);
    try {
      const detail = await adminService.getOrderDetail(ord.id);
      if (detail) {
        const mappedItems = (detail.items || []).map((it) => ({
          id: it.id || it.book_id || it.bookId,
          bookId: it.book_id || it.bookId,
          title: it.book_title || it.bookTitle || it.title || 'Sách',
          thumbnail: it.thumbnail_url || it.thumbnailUrl || it.thumbnail || 'https://placehold.co/80x110/eff6ff/2563eb?text=Book',
          total: Number(it.total_price ?? it.totalPrice ?? it.total ?? (Number(it.price || 0) * Number(it.quantity || 1))),
          price: Number(it.price || 0),
          quantity: Number(it.quantity || 1),
          sku: it.sku || `SKU-${it.book_id || it.bookId || it.id || ''}`,
        }));
        setSelectedOrderForModal((prev) =>
          prev && prev.id === ord.id
            ? {
                ...prev,
                shippingAddress: detail.shipping_address || detail.shippingAddress || prev.shippingAddress,
                shippingFee: Number(detail.shipping_fee ?? detail.shippingFee ?? prev.shippingFee ?? 0),
                discountAmount: Number(detail.discount_amount ?? detail.discountAmount ?? prev.discountAmount ?? 0),
                totalAmount: Number(detail.total_amount ?? detail.totalAmount ?? prev.totalAmount ?? 0),
                items: mappedItems,
              }
            : prev
        );
      }
    } catch (err) {
      console.warn('Không thể tải chi tiết đơn hàng trên Dashboard:', err);
    }
  };

  // Chọn dữ liệu biểu đồ doanh thu theo tab
  const activeChartData = chartView === '7days' ? chartData7Days : REVENUE_12_MONTHS;
  const maxRevenueVal = useMemo(() => {
    return Math.max(...activeChartData.map((d) => d.revenue));
  }, [activeChartData]);

  // Xử lý duyệt nhanh 1 đơn hàng
  const handleQuickConfirmOrder = async (orderOrCode) => {
    const ord = typeof orderOrCode === 'object'
      ? orderOrCode
      : ordersToConfirm.find((o) => o.orderCode === orderOrCode);
    const orderCode = ord?.orderCode || orderOrCode;

    try {
      if (ord?.id) {
        await adminService.updateOrderStatus(ord.id, 'confirmed', 'Xác nhận nhanh từ Dashboard');
      }
      setOrdersToConfirm((prev) =>
        prev.map((o) =>
          o.orderCode === orderCode ? { ...o, orderStatus: 'confirmed' } : o
        )
      );
      alert(`Đã xác nhận thành công đơn hàng: ${orderCode}! Hệ thống đang tạo vận đơn giao nhận.`);
      if (selectedOrderForModal?.orderCode === orderCode) {
        setSelectedOrderForModal(null);
      }
      fetchDashboardData();
    } catch (err) {
      alert('Lỗi khi xác nhận đơn hàng: ' + (err.message || 'Vui lòng thử lại'));
    }
  };

  // Modal tạo phiếu nhập kho WMS
  const [isReceiptModalOpen, setIsReceiptModalOpen] = useState(false);
  const [selectedBookForReceipt, setSelectedBookForReceipt] = useState(null);

  // Xử lý nạp thêm kho sách (Mở Modal tạo Phiếu Nhập Kho chuẩn ERP)
  const handleRestock = (bookOrSku, currentStock) => {
    const book = typeof bookOrSku === 'object'
      ? bookOrSku
      : lowStockBooks.find((b) => b.sku === bookOrSku);
    setSelectedBookForReceipt(book || null);
    setIsReceiptModalOpen(true);
  };

  // Tính toán đường Path SVG cho biểu đồ Donut
  const radius = 64;
  const circumference = 2 * Math.PI * radius; // ~402.12
  let accumulatedOffset = 0;

  return (
    <div className="space-y-6 sm:space-y-8 font-sans">
      {/* ========================================================= */}
      {/* HEADER BẢNG ĐIỀU KHIỂN & QUICK REFRESH */}
      {/* ========================================================= */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight">
              Tổng Quan Hoạt Động
            </h1>
            <span className="bg-sky-100 text-sky-700 text-[10px] font-black px-2 py-0.5 rounded-full uppercase">
              Real-time
            </span>
          </div>
          <p className="text-xs sm:text-sm text-slate-500 mt-1">
            Theo dõi doanh thu, đơn hàng và các chỉ số hoạt động kinh doanh
          </p>
        </div>

        {/* Nút lọc & Làm mới */}
        <div className="flex items-center gap-2 self-start sm:self-auto">
          <div className="flex items-center rounded-xl bg-slate-100 p-1 text-xs font-bold">
            <button
              type="button"
              onClick={() => setKpiPeriod('today')}
              className={`px-3 py-1.5 rounded-lg transition-all cursor-pointer ${
                kpiPeriod === 'today'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-500 hover:text-slate-900'
              }`}
            >
              Hôm nay
            </button>
            <button
              type="button"
              onClick={() => setKpiPeriod('month')}
              className={`px-3 py-1.5 rounded-lg transition-all cursor-pointer ${
                kpiPeriod === 'month'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-500 hover:text-slate-900'
              }`}
            >
              Tháng này
            </button>
          </div>

          <button
            type="button"
            onClick={() => fetchDashboardData()}
            className="p-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-600 transition-colors cursor-pointer shadow-2xs"
            title="Làm mới dữ liệu"
          >
            <RefreshCw className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* ========================================================= */}
      {/* 1. HÀNG THẺ CHỈ SỐ KPI (STAT CARDS) */}
      {/* ========================================================= */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5">
        {/* Card 1: Doanh Thu */}
        <div className="p-5 rounded-2xl bg-white border border-slate-200/90 shadow-xs hover:shadow-md transition-shadow relative overflow-hidden group">
          <div className="absolute top-0 right-0 w-24 h-24 bg-gradient-to-br from-sky-500/10 to-transparent rounded-bl-full pointer-events-none" />
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">
              {kpiPeriod === 'today' ? 'Doanh Thu Hôm Nay' : 'Doanh Thu Tháng Này'}
            </span>
            <div className="p-2.5 rounded-xl bg-sky-50 text-sky-600 group-hover:scale-110 transition-transform">
              <TrendingUp className="w-5 h-5" />
            </div>
          </div>
          <div className="flex items-baseline gap-2">
            <span className="text-2xl font-black text-slate-900">
              {kpiPeriod === 'today'
                ? `${kpiStats.revenueToday.toLocaleString('vi-VN')} đ`
                : `${kpiStats.revenueMonth.toLocaleString('vi-VN')} đ`}
            </span>
          </div>
          <div className="mt-2.5 flex items-center gap-1.5 text-xs text-emerald-600 font-bold">
            <span className="flex items-center">
              <ArrowUpRight className="w-3.5 h-3.5" />
              +{kpiPeriod === 'today' ? kpiStats.revenueTodayGrowth : kpiStats.revenueMonthGrowth}%
            </span>
            <span className="text-slate-400 font-normal">
              so với {kpiPeriod === 'today' ? 'ngày hôm qua' : 'tháng trước'}
            </span>
          </div>
        </div>

        {/* Card 2: Đơn Hàng Mới (Chờ xử lý) */}
        <div className="p-5 rounded-2xl bg-white border border-slate-200/90 shadow-xs hover:shadow-md transition-shadow relative overflow-hidden group">
          <div className="absolute top-0 right-0 w-24 h-24 bg-gradient-to-br from-indigo-500/10 to-transparent rounded-bl-full pointer-events-none" />
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">
              Đơn Mới Chờ Xử Lý
            </span>
            <div className="p-2.5 rounded-xl bg-indigo-50 text-indigo-600 group-hover:scale-110 transition-transform">
              <ShoppingBag className="w-5 h-5" />
            </div>
          </div>
          <div className="flex items-baseline gap-2">
            <span className="text-2xl font-black text-slate-900">
              {kpiStats.newOrdersPending}
            </span>
            <span className="text-xs font-semibold text-amber-600 bg-amber-50 px-2 py-0.5 rounded-full">
              Cần xác nhận
            </span>
          </div>
          <div className="mt-2.5 flex items-center gap-1.5 text-xs text-slate-500">
            <span className="font-bold text-slate-700">
              {kpiStats.totalOrdersMonth.toLocaleString('vi-VN')}
            </span>{' '}
            tổng đơn trong tháng (+{kpiStats.ordersGrowth}%)
          </div>
        </div>

        {/* Card 3: Số Sách Đã Bán Ra */}
        <div className="p-5 rounded-2xl bg-white border border-slate-200/90 shadow-xs hover:shadow-md transition-shadow relative overflow-hidden group">
          <div className="absolute top-0 right-0 w-24 h-24 bg-gradient-to-br from-emerald-500/10 to-transparent rounded-bl-full pointer-events-none" />
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">
              Sách Đã Bán Ra
            </span>
            <div className="p-2.5 rounded-xl bg-emerald-50 text-emerald-600 group-hover:scale-110 transition-transform">
              <BookOpen className="w-5 h-5" />
            </div>
          </div>
          <div className="flex items-baseline gap-2">
            <span className="text-2xl font-black text-slate-900">
              {(kpiData.booksSoldMonth ?? 0).toLocaleString('vi-VN')}
            </span>
            <span className="text-xs font-semibold text-slate-400">cuốn sách</span>
          </div>
          <div className="mt-2.5 flex items-center gap-1.5 text-xs text-emerald-600 font-bold">
            <span className="flex items-center">
              <ArrowUpRight className="w-3.5 h-3.5" />
              +{kpiData.booksSoldGrowth ?? KPI_DATA.booksSoldGrowth}%
            </span>
            <span className="text-slate-400 font-normal">tổng lượt xuất kho</span>
          </div>
        </div>

        {/* Card 4: Khách Hàng Mới */}
        <div className="p-5 rounded-2xl bg-white border border-slate-200/90 shadow-xs hover:shadow-md transition-shadow relative overflow-hidden group">
          <div className="absolute top-0 right-0 w-24 h-24 bg-gradient-to-br from-amber-500/10 to-transparent rounded-bl-full pointer-events-none" />
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">
              Khách Hàng Mới
            </span>
            <div className="p-2.5 rounded-xl bg-amber-50 text-amber-600 group-hover:scale-110 transition-transform">
              <Users className="w-5 h-5" />
            </div>
          </div>
          <div className="flex items-baseline gap-2">
            <span className="text-2xl font-black text-slate-900">
              +{kpiData.newCustomersMonth ?? 0}
            </span>
            <span className="text-xs font-semibold text-slate-400">thành viên</span>
          </div>
          <div className="mt-2.5 flex items-center gap-1.5 text-xs text-emerald-600 font-bold">
            <span className="flex items-center">
              <ArrowUpRight className="w-3.5 h-3.5" />
              +{kpiData.customersGrowth ?? KPI_DATA.customersGrowth}%
            </span>
            <span className="text-slate-400 font-normal">tỷ lệ tạo tài khoản mới</span>
          </div>
        </div>
      </div>

      {/* ========================================================= */}
      {/* 2. KHU VỰC BIỂU ĐỒ (DOANH THU & TỶ TRỌNG THỂ LOẠI) */}
      {/* ========================================================= */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* BIỂU ĐỒ CỘT/ĐƯỜNG (8/12): XU HƯỚNG DOANH THU */}
        <div className="lg:col-span-8 p-5 sm:p-6 rounded-2xl bg-white border border-slate-200/90 shadow-xs flex flex-col justify-between">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-6">
            <div>
              <h3 className="text-sm font-bold text-slate-800">
                Xu Hướng Doanh Thu Bán Sách
              </h3>
              <p className="text-xs text-slate-400 mt-0.5">
                Doanh số thống kê từ các đơn hàng đã thanh toán thành công
              </p>
            </div>

            {/* Chuyển đổi 7 ngày / 12 tháng */}
            <div className="flex items-center rounded-xl bg-slate-100 p-1 text-xs font-bold self-start sm:self-auto">
              <button
                type="button"
                onClick={() => setChartView('7days')}
                className={`px-3 py-1 rounded-lg transition-colors cursor-pointer ${
                  chartView === '7days' ? 'bg-white text-sky-700 shadow-2xs' : 'text-slate-500 hover:text-slate-900'
                }`}
              >
                7 Ngày Gần Nhất
              </button>
              <button
                type="button"
                onClick={() => setChartView('12months')}
                className={`px-3 py-1 rounded-lg transition-colors cursor-pointer ${
                  chartView === '12months' ? 'bg-white text-sky-700 shadow-2xs' : 'text-slate-500 hover:text-slate-900'
                }`}
              >
                12 Tháng Trong Năm
              </button>
            </div>
          </div>

          {/* SVG Bar Chart trực quan */}
          <div className="h-64 flex items-end justify-between gap-2 sm:gap-4 pt-4 pb-2 px-1 border-b border-slate-100">
            {activeChartData.map((item, idx) => {
              const heightPercent = Math.max(15, Math.round((item.revenue / maxRevenueVal) * 100));
              return (
                <div key={idx} className="flex-1 flex flex-col items-center gap-2 group cursor-pointer relative">
                  {/* Tooltip khi hover */}
                  <div className="opacity-0 group-hover:opacity-100 transition-all pointer-events-none absolute -top-12 z-20 bg-slate-900 text-white text-[11px] font-bold py-1 px-2.5 rounded-lg shadow-xl whitespace-nowrap">
                    <p className="text-sky-300">{item.label}</p>
                    <p className="text-white">
                      {(item.revenue).toLocaleString('vi-VN')} đ ({item.orders} đơn)
                    </p>
                  </div>

                  {/* Cột Bar */}
                  <div className="w-full bg-slate-100 rounded-t-xl overflow-hidden flex items-end h-44">
                    <div
                      style={{ height: `${heightPercent}%` }}
                      className="w-full bg-gradient-to-t from-sky-600 via-sky-500 to-indigo-500 group-hover:from-sky-500 group-hover:to-indigo-400 transition-all rounded-t-xl shadow-xs"
                    />
                  </div>

                  <span className="text-[11px] font-bold text-slate-500 group-hover:text-sky-600 truncate max-w-full">
                    {item.date}
                  </span>
                </div>
              );
            })}
          </div>

          <div className="mt-4 flex flex-wrap items-center justify-between text-xs text-slate-400 gap-2">
            <span className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-sky-600" />
              <span>Doanh thu cao nhất: <strong>{maxRevenueVal.toLocaleString('vi-VN')} đ</strong></span>
            </span>
            <Link
              to="/admin/reports"
              className="text-sky-600 font-bold hover:underline inline-flex items-center gap-1"
            >
              <span>Xem báo cáo phân tích sâu</span>
              <ChevronRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>

        {/* BIỂU ĐỒ TRÒN (4/12): TỶ TRỌNG THEO THỂ LOẠI */}
        <div className="lg:col-span-4 p-5 sm:p-6 rounded-2xl bg-white border border-slate-200/90 shadow-xs flex flex-col justify-between">
          <div>
            <div className="pb-3 border-b border-slate-100 mb-4">
              <h3 className="text-sm font-bold text-slate-800">
                Tỷ Trọng Doanh Thu Theo Thể Loại
              </h3>
              <p className="text-xs text-slate-400 mt-0.5">
                Cơ cấu phân bổ doanh thu theo danh mục sách
              </p>
            </div>

            {/* Donut Chart SVG */}
            <div className="relative flex items-center justify-center my-4">
              <svg width="180" height="180" viewBox="0 0 160 160" className="transform -rotate-90">
                {CATEGORY_SHARE_DATA.map((cat, i) => {
                  const strokeLength = (cat.percent / 100) * circumference;
                  const strokeDasharray = `${strokeLength} ${circumference - strokeLength}`;
                  const strokeDashoffset = -accumulatedOffset;
                  accumulatedOffset += strokeLength;

                  return (
                    <circle
                      key={i}
                      cx="80"
                      cy="80"
                      r={radius}
                      fill="transparent"
                      stroke={cat.color}
                      strokeWidth="20"
                      strokeDasharray={strokeDasharray}
                      strokeDashoffset={strokeDashoffset}
                      className="transition-all duration-300 hover:opacity-80 cursor-pointer"
                      onMouseEnter={() => setHoveredCategory(cat)}
                      onMouseLeave={() => setHoveredCategory(null)}
                    />
                  );
                })}
              </svg>

              {/* Tâm của Donut Chart */}
              <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none text-center">
                {hoveredCategory ? (
                  <>
                    <span className="text-lg font-black text-slate-900 leading-none">
                      {hoveredCategory.percent}%
                    </span>
                    <span className="text-[10px] text-slate-500 font-bold mt-0.5 truncate max-w-[90px]">
                      {hoveredCategory.name.split(' ')[0]}
                    </span>
                  </>
                ) : (
                  <>
                    <span className="text-xs font-bold text-slate-400 uppercase tracking-widest">
                      Tổng Cộng
                    </span>
                    <span className="text-base font-black text-slate-900">
                      100%
                    </span>
                  </>
                )}
              </div>
            </div>

            {/* Danh sách Legend chú giải */}
            <div className="space-y-2.5 pt-2">
              {CATEGORY_SHARE_DATA.map((cat, idx) => (
                <div
                  key={idx}
                  onMouseEnter={() => setHoveredCategory(cat)}
                  onMouseLeave={() => setHoveredCategory(null)}
                  className={`flex items-center justify-between text-xs p-1.5 rounded-xl transition-colors cursor-pointer ${
                    hoveredCategory?.slug === cat.slug ? 'bg-slate-100 font-bold' : 'hover:bg-slate-50'
                  }`}
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <span
                      className="w-3 h-3 rounded-full flex-shrink-0"
                      style={{ backgroundColor: cat.color }}
                    />
                    <span className="text-slate-700 truncate">{cat.name}</span>
                  </div>
                  <div className="text-right flex-shrink-0 ml-2 font-bold text-slate-900">
                    <span>{cat.percent}%</span>
                    <span className="text-[10px] text-slate-400 block font-normal">
                      {(cat.revenue / 1000000).toFixed(1)} tr
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="mt-4 pt-3 border-t border-slate-100 text-center">
            <Link
              to="/admin/categories"
              className="text-xs font-bold text-sky-600 hover:underline inline-flex items-center gap-1"
            >
              <span>Quản lý danh mục đa cấp</span>
              <ChevronRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>
      </div>

      {/* ========================================================= */}
      {/* 3. KHU VỰC DANH SÁCH & CẢNH BÁO NHANH */}
      {/* ========================================================= */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* BẢNG 5 ĐƠN HÀNG MỚI NHẤT CẦN XÁC NHẬN (7/12) */}
        <div className="lg:col-span-7 rounded-2xl bg-white border border-slate-200/90 shadow-xs overflow-hidden flex flex-col justify-between">
          <div>
            <div className="p-5 border-b border-slate-100 flex items-center justify-between flex-wrap gap-2">
              <div>
                <div className="flex items-center gap-2">
                  <h3 className="text-sm font-bold text-slate-800">
                    Đơn Hàng Mới Nhất Cần Xác Nhận
                  </h3>
                  <span className="bg-amber-100 text-amber-800 text-[10px] font-black px-2 py-0.5 rounded-full">
                    {ordersToConfirm.filter((o) => o.orderStatus === 'pending').length} đơn chờ
                  </span>
                </div>
                <p className="text-xs text-slate-400 mt-0.5">
                  Xác nhận đơn và tạo phiếu xuất kho đóng gói giao hàng
                </p>
              </div>

              <Link
                to="/admin/orders"
                className="text-xs font-bold text-sky-600 hover:text-sky-700 flex items-center gap-1"
              >
                <span>Xem tất cả</span>
                <ChevronRight className="w-3.5 h-3.5" />
              </Link>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50/70 text-slate-500 font-bold border-b border-slate-100 uppercase text-[10px]">
                  <tr>
                    <th className="py-3 px-4">Mã Đơn</th>
                    <th className="py-3 px-4">Người Mua</th>
                    <th className="py-3 px-4">Tổng Tiền</th>
                    <th className="py-3 px-4">Thanh Toán</th>
                    <th className="py-3 px-4 text-center">Trạng Thái</th>
                    <th className="py-3 px-4 text-right">Thao Tác</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-slate-700">
                  {ordersToConfirm.map((ord) => (
                    <tr key={ord.id} className="hover:bg-slate-50/80 transition-colors">
                      <td className="py-3 px-4 font-mono font-bold text-sky-600">
                        {ord.orderCode}
                      </td>
                      <td className="py-3 px-4">
                        <p className="font-bold text-slate-800 truncate max-w-[120px]">{ord.customerName}</p>
                        <p className="text-[11px] text-slate-400">{ord.customerPhone}</p>
                      </td>
                      <td className="py-3 px-4 font-black text-rose-600">
                        {ord.totalAmount.toLocaleString('vi-VN')} đ
                      </td>
                      <td className="py-3 px-4">
                        <span className="uppercase text-[9px] font-bold px-1.5 py-0.5 rounded bg-slate-100 text-slate-600 block w-max mb-0.5">
                          {ord.paymentMethod}
                        </span>
                        <span
                          className={`text-[10px] font-bold ${
                            ord.paymentStatus === 'paid' ? 'text-emerald-600' : 'text-amber-600'
                          }`}
                        >
                          {ord.paymentStatus === 'paid' ? 'Đã thu tiền' : 'Thu tiền COD'}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-center">
                        {ord.orderStatus === 'pending' ? (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-100 text-amber-700 animate-pulse">
                            <Clock className="w-3 h-3" /> Chờ duyệt
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-sky-100 text-sky-700">
                            <CheckCircle2 className="w-3 h-3" /> Đã duyệt
                          </span>
                        )}
                      </td>
                      <td className="py-3 px-4 text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          {/* Nút Xem nhanh đơn hàng mở modal */}
                          <button
                            type="button"
                            onClick={() => handleOpenQuickViewOrder(ord)}
                            className="p-1.5 rounded-lg border border-slate-200 text-slate-600 hover:text-sky-600 hover:border-sky-300 transition-colors cursor-pointer"
                            title="Xem chi tiết các món trong đơn"
                          >
                            <Eye className="w-3.5 h-3.5" />
                          </button>

                          {/* Nút Duyệt nhanh */}
                          {ord.orderStatus === 'pending' ? (
                            <button
                              type="button"
                              onClick={() => handleQuickConfirmOrder(ord)}
                              className="px-2.5 py-1 rounded-lg bg-sky-600 hover:bg-sky-700 text-white font-bold text-[10px] transition-colors cursor-pointer"
                            >
                              Duyệt
                            </button>
                          ) : (
                            <span className="text-[10px] text-slate-400 font-semibold px-1">
                              Đã xử lý
                            </span>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        {/* BẢNG CẢNH BÁO SÁCH SẮP HẾT HÀNG (stock_quantity <= 5) (5/12) */}
        <div className="lg:col-span-5 rounded-2xl bg-white border border-slate-200/90 shadow-xs overflow-hidden flex flex-col justify-between">
          <div>
            <div className="p-5 border-b border-slate-100 flex items-center justify-between flex-wrap gap-2">
              <div className="flex items-center gap-2">
                <div className="p-1.5 rounded-lg bg-rose-100 text-rose-600">
                  <AlertTriangle className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-slate-800">
                    Cảnh Báo Tồn Kho (≤ 5 cuốn)
                  </h3>
                  <p className="text-xs text-slate-400 mt-0.5">
                    Thủ kho cần nhập thêm hàng để tránh gián đoạn kinh doanh
                  </p>
                </div>
              </div>
            </div>

            <div className="divide-y divide-slate-100">
              {lowStockBooks.map((book) => (
                <div
                  key={book.id}
                  className="p-3.5 sm:p-4 hover:bg-slate-50/70 transition-colors flex items-center justify-between gap-3"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <img
                      src={book.thumbnail}
                      alt={book.title}
                      className="w-10 h-13 object-cover rounded-lg shadow-2xs flex-shrink-0"
                    />
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-slate-800 truncate" title={book.title}>
                        {book.title}
                      </p>
                      <p className="text-[10px] text-slate-400 font-mono">
                        SKU: {book.sku} • {book.categoryName}
                      </p>
                      <p className="text-[11px] font-black text-rose-600 mt-0.5">
                        {(book.salePrice || 0).toLocaleString('vi-VN')} đ
                      </p>
                    </div>
                  </div>

                  {/* Cột Tồn kho & Nút Nhập */}
                  <div className="flex flex-col items-end gap-1.5 flex-shrink-0">
                    <span
                      className={`inline-block px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider ${
                        book.stockQuantity === 0
                          ? 'bg-rose-100 text-rose-700 animate-bounce'
                          : 'bg-amber-100 text-amber-800'
                      }`}
                    >
                      {book.stockQuantity === 0 ? 'Hết hàng' : `Còn ${book.stockQuantity} cuốn`}
                    </span>

                    <button
                      type="button"
                      onClick={() => handleRestock(book, book.stockQuantity)}
                      className="px-2.5 py-1 rounded-lg border border-slate-200 hover:border-sky-500 hover:bg-sky-50 text-sky-700 font-bold text-[10px] transition-colors cursor-pointer"
                    >
                      + Nhập kho
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="p-3 bg-slate-50/50 border-t border-slate-100 flex items-center justify-between text-xs px-4">
            <Link
              to="/admin/inventory/receipts"
              className="font-bold text-sky-600 hover:underline inline-flex items-center gap-1"
            >
              <span>Quản lý nhập kho & sổ biến động</span>
              <ChevronRight className="w-3.5 h-3.5" />
            </Link>
            <Link
              to="/admin/books"
              className="font-semibold text-slate-500 hover:text-slate-800 inline-flex items-center gap-1"
            >
              <span>Xem tất cả sách</span>
            </Link>
          </div>
        </div>
      </div>

      {/* ========================================================= */}
      {/* 4. MODAL XEM NHANH CHI TIẾT ĐƠN HÀNG (QUICK VIEW ORDER) */}
      {/* ========================================================= */}
      {selectedOrderForModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in duration-200">
          <div className="relative w-full max-w-2xl bg-white rounded-3xl shadow-2xl border border-slate-100 overflow-hidden font-sans">
            {/* Header Modal */}
            <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between bg-slate-50/70">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-xl bg-sky-600 text-white flex items-center justify-center">
                  <Package className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-sm font-black text-slate-900 font-mono">
                    Chi Tiết Đơn: {selectedOrderForModal.orderCode}
                  </h3>
                  <p className="text-[11px] text-slate-400">
                    Thời gian đặt: {selectedOrderForModal.createdAt}
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setSelectedOrderForModal(null)}
                className="p-1.5 rounded-full text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Nội dung đơn hàng */}
            <div className="p-6 space-y-5 max-h-[75vh] overflow-y-auto">
              {/* Thông tin người nhận */}
              <div className="p-4 rounded-2xl bg-slate-50 border border-slate-100 space-y-1.5 text-xs">
                <p className="font-bold text-slate-800">
                  Người nhận: {selectedOrderForModal.customerName} ({selectedOrderForModal.customerPhone})
                </p>
                <p className="text-slate-500">
                  Địa chỉ giao hàng: {selectedOrderForModal.shippingAddress}
                </p>
                <div className="flex items-center gap-2 pt-1 font-semibold text-slate-600">
                  <span>Phương thức: <strong className="uppercase">{selectedOrderForModal.paymentMethod}</strong></span>
                  <span>•</span>
                  <span className={selectedOrderForModal.paymentStatus === 'paid' ? 'text-emerald-600' : 'text-amber-600'}>
                    {selectedOrderForModal.paymentStatus === 'paid' ? 'Đã thanh toán qua cổng' : 'Thu tiền tận nơi (COD)'}
                  </span>
                </div>
              </div>

              {/* Danh sách sách đặt mua */}
              <div>
                <h4 className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">
                  Danh Mục Sách Đặt Mua ({selectedOrderForModal.items.length} đầu sách)
                </h4>
                <div className="divide-y divide-slate-100 border border-slate-100 rounded-2xl overflow-hidden">
                  {selectedOrderForModal.items.map((item, i) => (
                    <div key={i} className="p-3 flex items-center justify-between gap-3 bg-white">
                      <div className="flex items-center gap-3">
                        <img
                          src={item.thumbnail}
                          alt={item.title}
                          className="w-10 h-13 object-cover rounded-lg shadow-2xs"
                        />
                        <div>
                          <p className="text-xs font-bold text-slate-800">{item.title}</p>
                          <p className="text-[10px] text-slate-400 font-mono">
                            SKU: {item.sku} • Đơn giá: {item.price.toLocaleString('vi-VN')} đ
                          </p>
                        </div>
                      </div>
                      <div className="text-right">
                        <span className="text-xs font-semibold text-slate-500 block">x{item.quantity}</span>
                        <span className="text-xs font-black text-rose-600">{item.total.toLocaleString('vi-VN')} đ</span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Bảng tính tiền chi tiết */}
              <div className="pt-2 space-y-1.5 text-xs text-slate-600 border-t border-slate-100">
                <div className="flex justify-between">
                  <span>Phí giao hàng:</span>
                  <span className="font-semibold text-slate-800">
                    {selectedOrderForModal.shippingFee.toLocaleString('vi-VN')} đ
                  </span>
                </div>
                {selectedOrderForModal.discountAmount > 0 && (
                  <div className="flex justify-between text-emerald-600 font-semibold">
                    <span>Mã voucher ({selectedOrderForModal.couponCode}):</span>
                    <span>-{selectedOrderForModal.discountAmount.toLocaleString('vi-VN')} đ</span>
                  </div>
                )}
                <div className="flex justify-between text-sm font-black text-slate-900 pt-2 border-t border-slate-100">
                  <span>Tổng tiền thanh toán:</span>
                  <span className="text-base text-rose-600">
                    {selectedOrderForModal.totalAmount.toLocaleString('vi-VN')} đ
                  </span>
                </div>
              </div>
            </div>

            {/* Footer Modal Actions */}
            <div className="px-6 py-3.5 border-t border-slate-100 bg-slate-50/70 flex items-center justify-between">
              <Link
                to={`/admin/orders/${selectedOrderForModal.orderCode}`}
                onClick={() => setSelectedOrderForModal(null)}
                className="text-xs font-bold text-sky-600 hover:underline"
              >
                Mở trang chi tiết đầy đủ &rarr;
              </Link>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setSelectedOrderForModal(null)}
                  className="px-3.5 py-2 rounded-xl border border-slate-200 text-xs font-bold text-slate-600 hover:bg-slate-100 transition-colors cursor-pointer"
                >
                  Đóng
                </button>

                {selectedOrderForModal.orderStatus === 'pending' && (
                  <button
                    type="button"
                    onClick={() => handleQuickConfirmOrder(selectedOrderForModal)}
                    className="px-4 py-2 rounded-xl bg-sky-600 hover:bg-sky-700 text-white text-xs font-bold shadow-xs transition-colors cursor-pointer flex items-center gap-1.5"
                  >
                    <Check className="w-4 h-4" />
                    <span>Xác Nhận Đơn Hàng</span>
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
      {/* Modal Tạo Phiếu Nhập Kho WMS */}
      <CreateGoodsReceiptModal
        isOpen={isReceiptModalOpen}
        onClose={() => setIsReceiptModalOpen(false)}
        onSuccess={() => {
          fetchDashboardData();
        }}
        initialBook={selectedBookForReceipt}
      />
    </div>
  );
}
