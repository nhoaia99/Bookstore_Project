import React, { useState, useMemo, useEffect } from 'react';
import {
  TrendingUp,
  TrendingDown,
  DollarSign,
  ShoppingBag,
  Package,
  Calendar,
  Download,
  Filter,
  BarChart3,
  PieChart,
  ArrowUpRight,
  ArrowDownRight,
  AlertTriangle,
  Award,
  BookOpen,
  CreditCard,
  FileSpreadsheet,
  ChevronRight,
  Sparkles,
  CheckCircle2
} from 'lucide-react';
import adminService from '../../services/adminService';

// Mock dữ liệu báo cáo đa thời kỳ
export const REPORT_PERIODS = {
  '7days': {
    label: '7 Ngày Gần Nhất',
    totalRevenue: 98450000,
    revenueGrowth: 14.8,
    estimatedProfit: 34500000,
    profitMargin: 35.1,
    completedOrders: 540,
    ordersGrowth: 12.2,
    avgOrderValue: 182300,
    cancelledOrders: 28,
    cancelRate: 4.9,
    chartData: [
      { label: 'T2 (22/10)', revenue: 11200000, profit: 3900000, orders: 62 },
      { label: 'T3 (23/10)', revenue: 13500000, profit: 4700000, orders: 74 },
      { label: 'T4 (24/10)', revenue: 10800000, profit: 3800000, orders: 59 },
      { label: 'T5 (25/10)', revenue: 14200000, profit: 5000000, orders: 78 },
      { label: 'T6 (26/10)', revenue: 18500000, profit: 6500000, orders: 102 },
      { label: 'T7 (27/10)', revenue: 22400000, profit: 7800000, orders: 124 },
      { label: 'CN (28/10)', revenue: 16800000, profit: 5900000, orders: 93 },
    ],
  },
  'this_month': {
    label: 'Tháng Này (10/2026)',
    totalRevenue: 342600000,
    revenueGrowth: 18.5,
    estimatedProfit: 120500000,
    profitMargin: 35.2,
    completedOrders: 1890,
    ordersGrowth: 15.4,
    avgOrderValue: 181200,
    cancelledOrders: 92,
    cancelRate: 4.6,
    chartData: [
      { label: 'Tuần 1', revenue: 78000000, profit: 27500000, orders: 430 },
      { label: 'Tuần 2', revenue: 85500000, profit: 30000000, orders: 470 },
      { label: 'Tuần 3', revenue: 92000000, profit: 32500000, orders: 510 },
      { label: 'Tuần 4', revenue: 87100000, profit: 30500000, orders: 480 },
    ],
  },
  'this_quarter': {
    label: 'Quý Này (Q4/2026)',
    totalRevenue: 685000000,
    revenueGrowth: 21.2,
    estimatedProfit: 242000000,
    profitMargin: 35.3,
    completedOrders: 3800,
    ordersGrowth: 19.0,
    avgOrderValue: 180200,
    cancelledOrders: 185,
    cancelRate: 4.6,
    chartData: [
      { label: 'Tháng 10', revenue: 342600000, profit: 120500000, orders: 1890 },
      { label: 'Tháng 11 (Dự kiến)', revenue: 380000000, profit: 133000000, orders: 2100 },
      { label: 'Tháng 12 (Dự kiến)', revenue: 450000000, profit: 158000000, orders: 2500 },
    ],
  },
};

// Cơ cấu doanh thu theo cổng thanh toán
export const PAYMENT_METHODS_SHARE = [
  { name: 'Cổng VNPAY (ATM/QR)', code: 'vnpay', percent: 42, revenue: 143892000, color: '#0284c7' },
  { name: 'Ví Điện Tử MoMo', code: 'momo', percent: 28, revenue: 95928000, color: '#ec4899' },
  { name: 'Tiền Mặt (COD)', code: 'cod', percent: 18, revenue: 61668000, color: '#f59e0b' },
  { name: 'Chuyển Khoản (VietQR)', code: 'manual_bank', percent: 12, revenue: 41112000, color: '#10b981' },
];

// Thống kê Top 10 Sách Bán Chạy Nhất (Best Sellers)
export const TOP_SELLING_BOOKS = [
  { id: 1, title: 'Đắc Nhân Tâm (Khổ Lớn Tái Bản)', sku: 'BOK-DNT-01', author: 'Dale Carnegie', category: 'Kỹ Năng Sống', soldCount: 3850, price: 68000, totalRevenue: 261800000, stock: 150 },
  { id: 4, title: 'Thám Tử Lừng Danh Conan - Tập 102', sku: 'BOK-CNN-102', author: 'Gosho Aoyama', category: 'Thiếu Nhi', soldCount: 5200, price: 22000, totalRevenue: 114400000, stock: 300 },
  { id: 6, title: 'Nhà Giả Kim (The Alchemist)', sku: 'BOK-NGK-06', author: 'Paulo Coelho', category: 'Văn Học', soldCount: 4120, price: 69000, totalRevenue: 284280000, stock: 0 },
  { id: 9, title: 'Tôi Thấy Hoa Vàng Trên Cỏ Xanh', sku: 'BOK-HV-09', author: 'Nguyễn Nhật Ánh', category: 'Văn Học', soldCount: 3400, price: 105000, totalRevenue: 357000000, stock: 2 },
  { id: 7, title: 'Atomic Habits - Thay Đổi Tí Hon', sku: 'BOK-ATH-07', author: 'James Clear', category: 'Phát Triển Bản Thân', soldCount: 3100, price: 159000, totalRevenue: 492900000, stock: 120 },
  { id: 2, title: 'Mắt Biếc (Bìa Mềm Mới Nhất)', sku: 'BOK-MB-02', author: 'Nguyễn Nhật Ánh', category: 'Văn Học', soldCount: 2410, price: 92000, totalRevenue: 221720000, stock: 80 },
  { id: 3, title: 'Tâm Lý Học Về Tiền', sku: 'BOK-TLH-03', author: 'Morgan Housel', category: 'Kinh Tế', soldCount: 1950, price: 135000, totalRevenue: 263250000, stock: 5 },
  { id: 8, title: 'Sapiens - Lược Sử Loài Người', sku: 'BOK-SPS-08', author: 'Yuval Noah Harari', category: 'Lịch Sử', soldCount: 1800, price: 228000, totalRevenue: 410400000, stock: 45 },
  { id: 5, title: 'Bản Đồ Tư Duy Dành Cho Doanh Nhân', sku: 'BOK-BDTD-05', author: 'Tony Buzan', category: 'Kinh Tế', soldCount: 890, price: 115000, totalRevenue: 102350000, stock: 0 },
];

// Phân tích lý do hủy đơn từ CSDL (cancelled_reason)
export const CANCELLATION_REASONS = [
  { reason: 'Khách hàng đổi ý / không còn nhu cầu mua', count: 48, percent: 52 },
  { reason: 'Hết hàng trong kho (Tồn kho không đáp ứng)', count: 22, percent: 24 },
  { reason: 'Không liên lạc được số điện thoại người nhận', count: 14, percent: 15 },
  { reason: 'Sai thông tin địa chỉ / phí vận chuyển cao', count: 8, percent: 9 },
];

export default function ReportPage() {
  const [selectedPeriod, setSelectedPeriod] = useState('this_month'); // '7days' | 'this_month' | 'this_quarter'
  const [chartMetric, setChartMetric] = useState('revenue'); // 'revenue' | 'profit'
  const [toastMsg, setToastMsg] = useState(null);
  const [reportPeriods, setReportPeriods] = useState(REPORT_PERIODS);
  const [topBooks, setTopBooks] = useState(TOP_SELLING_BOOKS);

  useEffect(() => {
    adminService.getDashboardStats().then((data) => {
      if (!data) return;

      const topBooksRaw = data.top_selling_books || data.topSellingBooks || [];
      if (topBooksRaw.length > 0) {
        setTopBooks(topBooksRaw.map((b, idx) => {
          const soldCount = Number(b.sold_count ?? b.soldCount ?? 0);
          const price = Number(b.sale_price ?? b.salePrice ?? b.price ?? 0);
          return {
            id: b.book_id || b.bookId || b.id || idx + 1,
            title: b.title,
            sku: b.sku || ('SKU-' + (b.id || b.book_id || b.bookId || idx + 1)),
            author: b.author_name || b.authorName || 'Nhiều tác giả',
            category: b.category_name || b.categoryName || 'Sách tổng hợp',
            soldCount,
            price,
            totalRevenue: Number(b.total_revenue ?? b.totalRevenue ?? soldCount * price),
            stock: Number(b.stock_quantity ?? b.stockQuantity ?? 10),
          };
        }));
      }

      setReportPeriods((prev) => {
        const next = { ...prev };
        const currentMonthRev = data.current_month_revenue ?? data.currentMonthRevenue;
        if (currentMonthRev != null) {
          const rev = Number(currentMonthRev);
          const profit = Math.round(rev * 0.35);
          next.this_month = {
            ...next.this_month,
            totalRevenue: rev,
            estimatedProfit: profit,
            revenueGrowth: Number(data.revenue_growth_rate ?? data.revenueGrowthRate ?? next.this_month.revenueGrowth),
            completedOrders: Number(data.total_orders ?? data.totalOrders ?? next.this_month.completedOrders),
          };
        }
        const dailyRev7 = data.daily_revenue_last_7_days || data.dailyRevenueLast7Days;
        if (dailyRev7 && dailyRev7.length > 0) {
          next['7days'] = {
            ...next['7days'],
            chartData: dailyRev7.map((d) => ({
              label: d.dayOfWeek || d.date,
              revenue: Number(d.revenue || 0),
              profit: Math.round(Number(d.revenue || 0) * 0.35),
              orders: Number(d.order_count ?? d.orderCount ?? d.orders ?? 0),
            })),
          };
        }
        return next;
      });
    });
  }, []);

  const currentReport = reportPeriods[selectedPeriod] || reportPeriods['this_month'];

  const maxVal = useMemo(() => {
    return Math.max(...currentReport.chartData.map((d) => (chartMetric === 'revenue' ? d.revenue : d.profit)));
  }, [currentReport, chartMetric]);

  const showToast = (msg) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(null), 3000);
  };

  // Xuất file Excel / CSV báo cáo
  const handleExportReport = () => {
    const headers = ['Hạng', 'Tên Sách', 'Mã SKU', 'Tác Giả', 'Thể Loại', 'Giá Bán', 'Đã Bán', 'Tổng Doanh Số (VNĐ)', 'Tồn Kho'];
    const rows = topBooks.map((b, i) => [
      i + 1,
      `"${b.title}"`,
      `"${b.sku}"`,
      `"${b.author}"`,
      `"${b.category}"`,
      b.price,
      b.soldCount,
      b.totalRevenue,
      b.stock,
    ]);

    const csvContent = '\uFEFF' + [headers.join(','), ...rows.map((e) => e.join(','))].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.setAttribute('href', url);
    link.setAttribute('download', `bao_cao_doanh_thu_bookstore_${selectedPeriod}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    showToast('Đã tải xuống bảng báo cáo doanh thu thành công!');
  };

  // Tính toán Donut Chart SVG cho Payment Methods
  const radius = 60;
  const circumference = 2 * Math.PI * radius;
  let accumulatedOffset = 0;

  return (
    <div className="space-y-6 font-sans">
      {/* Toast Alert */}
      {toastMsg && (
        <div className="fixed bottom-6 right-6 z-50 bg-slate-900 text-white text-xs font-bold px-4 py-3 rounded-2xl shadow-2xl flex items-center gap-2 border border-slate-700 animate-in fade-in duration-200">
          <CheckCircle2 className="w-4 h-4 text-emerald-400" />
          <span>{toastMsg}</span>
        </div>
      )}

      {/* ========================================================= */}
      {/* 1. HEADER & BỘ LỌC THỜI KỲ BÁO CÁO */}
      {/* ========================================================= */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight">
            Trung Tâm Báo Cáo & Phân Tích Doanh Thu
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
            Báo cáo phân tích doanh thu và hiệu quả kinh doanh
          </p>
        </div>

        <div className="flex items-center gap-2.5 self-start sm:self-auto flex-wrap">
          {/* Chọn kỳ báo cáo */}
          <div className="flex items-center bg-slate-100 p-1 rounded-xl text-xs font-bold">
            <button
              type="button"
              onClick={() => setSelectedPeriod('7days')}
              className={`px-3 py-1.5 rounded-lg transition-all cursor-pointer ${
                selectedPeriod === '7days' ? 'bg-white text-sky-700 shadow-xs' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              7 Ngày
            </button>
            <button
              type="button"
              onClick={() => setSelectedPeriod('this_month')}
              className={`px-3 py-1.5 rounded-lg transition-all cursor-pointer ${
                selectedPeriod === 'this_month' ? 'bg-white text-sky-700 shadow-xs' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Tháng Này
            </button>
            <button
              type="button"
              onClick={() => setSelectedPeriod('this_quarter')}
              className={`px-3 py-1.5 rounded-lg transition-all cursor-pointer ${
                selectedPeriod === 'this_quarter' ? 'bg-white text-sky-700 shadow-xs' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Quý Này
            </button>
          </div>

          <button
            type="button"
            onClick={handleExportReport}
            className="px-3.5 py-2 rounded-xl bg-sky-600 hover:bg-sky-700 text-white font-bold text-xs shadow-sm shadow-sky-600/20 transition-all flex items-center gap-1.5 cursor-pointer"
          >
            <Download className="w-4 h-4" />
            <span>Xuất Báo Cáo (CSV)</span>
          </button>
        </div>
      </div>

      {/* ========================================================= */}
      {/* 2. HÀNG THẺ KPI TÀI CHÍNH (4 CARDS) */}
      {/* ========================================================= */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5">
        {/* Doanh thu */}
        <div className="p-5 rounded-2xl bg-white border border-slate-200/90 shadow-2xs hover:shadow-md transition-all">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">
              Tổng Doanh Thu
            </span>
            <div className="p-2.5 rounded-xl bg-sky-50 text-sky-600">
              <DollarSign className="w-5 h-5" />
            </div>
          </div>
          <p className="text-2xl font-black text-slate-900">
            {currentReport.totalRevenue.toLocaleString('vi-VN')} đ
          </p>
          <div className="mt-2.5 flex items-center gap-1.5 text-xs text-emerald-600 font-bold">
            <ArrowUpRight className="w-3.5 h-3.5" />
            <span>+{currentReport.revenueGrowth}%</span>
            <span className="text-slate-400 font-normal">so với cùng kỳ</span>
          </div>
        </div>

        {/* Lợi nhuận gộp ước tính */}
        <div className="p-5 rounded-2xl bg-white border border-slate-200/90 shadow-2xs hover:shadow-md transition-all">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">
              Lợi Nhuận Gộp Ước Tính
            </span>
            <div className="p-2.5 rounded-xl bg-emerald-50 text-emerald-600">
              <TrendingUp className="w-5 h-5" />
            </div>
          </div>
          <p className="text-2xl font-black text-emerald-600">
            {currentReport.estimatedProfit.toLocaleString('vi-VN')} đ
          </p>
          <div className="mt-2.5 flex items-center gap-1.5 text-xs text-slate-500">
            <span className="font-bold text-emerald-700">Tỷ suất lãi gộp: ~{currentReport.profitMargin}%</span>
            <span className="text-slate-400 font-normal">(Doanh thu - Giá vốn)</span>
          </div>
        </div>

        {/* Đơn hàng thành công */}
        <div className="p-5 rounded-2xl bg-white border border-slate-200/90 shadow-2xs hover:shadow-md transition-all">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">
              Đơn Hoàn Thành
            </span>
            <div className="p-2.5 rounded-xl bg-indigo-50 text-indigo-600">
              <ShoppingBag className="w-5 h-5" />
            </div>
          </div>
          <p className="text-2xl font-black text-slate-900">
            {currentReport.completedOrders.toLocaleString('vi-VN')}
          </p>
          <div className="mt-2.5 flex items-center gap-1.5 text-xs text-emerald-600 font-bold">
            <ArrowUpRight className="w-3.5 h-3.5" />
            <span>+{currentReport.ordersGrowth}%</span>
            <span className="text-slate-400 font-normal">đơn giao thành công</span>
          </div>
        </div>

        {/* Giá trị trung bình đơn hàng (AOV) */}
        <div className="p-5 rounded-2xl bg-white border border-slate-200/90 shadow-2xs hover:shadow-md transition-all">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">
              Giá Trị TB / Đơn (AOV)
            </span>
            <div className="p-2.5 rounded-xl bg-amber-50 text-amber-600">
              <Sparkles className="w-5 h-5" />
            </div>
          </div>
          <p className="text-2xl font-black text-slate-900">
            {currentReport.avgOrderValue.toLocaleString('vi-VN')} đ
          </p>
          <div className="mt-2.5 flex items-center gap-1.5 text-xs text-slate-400">
            <span>Tỷ lệ hủy đơn thấp:</span>
            <strong className="text-emerald-600 font-bold">{currentReport.cancelRate}%</strong>
          </div>
        </div>
      </div>

      {/* ========================================================= */}
      {/* 3. BIỂU ĐỒ DOANH THU & TỶ TRỌNG CỔNG THANH TOÁN */}
      {/* ========================================================= */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Biểu đồ Cột SVG (8/12) */}
        <div className="lg:col-span-8 p-6 rounded-2xl bg-white border border-slate-200/90 shadow-2xs flex flex-col justify-between">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-6">
            <div>
              <h3 className="text-sm font-bold text-slate-800">
                Xu Hướng {chartMetric === 'revenue' ? 'Doanh Thu' : 'Lợi Nhuận Gộp'} ({currentReport.label})
              </h3>
              <p className="text-xs text-slate-400 mt-0.5">
                Thống kê thực thu từ các đơn hàng có trạng thái "completed"
              </p>
            </div>

            {/* Chuyển đổi chỉ số xem */}
            <div className="flex items-center rounded-xl bg-slate-100 p-1 text-xs font-bold">
              <button
                type="button"
                onClick={() => setChartMetric('revenue')}
                className={`px-3 py-1 rounded-lg transition-all cursor-pointer ${
                  chartMetric === 'revenue' ? 'bg-white text-sky-700 shadow-2xs' : 'text-slate-500 hover:text-slate-900'
                }`}
              >
                Doanh Thu
              </button>
              <button
                type="button"
                onClick={() => setChartMetric('profit')}
                className={`px-3 py-1 rounded-lg transition-all cursor-pointer ${
                  chartMetric === 'profit' ? 'bg-white text-emerald-700 shadow-2xs' : 'text-slate-500 hover:text-slate-900'
                }`}
              >
                Lợi Nhuận Gộp
              </button>
            </div>
          </div>

          {/* SVG Bar Chart */}
          <div className="h-64 flex items-end justify-between gap-3 pt-6 pb-2 px-2 border-b border-slate-100">
            {currentReport.chartData.map((item, idx) => {
              const currentVal = chartMetric === 'revenue' ? item.revenue : item.profit;
              const heightPercent = Math.max(15, Math.round((currentVal / maxVal) * 100));

              return (
                <div key={idx} className="flex-1 flex flex-col items-center gap-2 group cursor-pointer relative">
                  {/* Tooltip khi hover */}
                  <div className="opacity-0 group-hover:opacity-100 transition-all pointer-events-none absolute -top-12 z-20 bg-slate-900 text-white text-[11px] font-bold py-1 px-2.5 rounded-lg shadow-xl whitespace-nowrap">
                    <p className="text-sky-300">{item.label}</p>
                    <p className="text-white">
                      {currentVal.toLocaleString('vi-VN')} đ ({item.orders} đơn)
                    </p>
                  </div>

                  <div className="w-full bg-slate-100 rounded-t-xl overflow-hidden flex items-end h-44">
                    <div
                      style={{ height: `${heightPercent}%` }}
                      className={`w-full transition-all rounded-t-xl ${
                        chartMetric === 'revenue'
                          ? 'bg-gradient-to-t from-sky-600 via-sky-500 to-indigo-500 group-hover:from-sky-500 group-hover:to-indigo-400'
                          : 'bg-gradient-to-t from-emerald-600 via-emerald-500 to-teal-400 group-hover:from-emerald-500 group-hover:to-teal-300'
                      }`}
                    />
                  </div>

                  <span className="text-[11px] font-bold text-slate-500 group-hover:text-sky-600 truncate max-w-full">
                    {item.label}
                  </span>
                </div>
              );
            })}
          </div>

          <div className="mt-4 flex items-center justify-between text-xs text-slate-400">
            <span>Kỳ báo cáo: {currentReport.label}</span>
            <span className="text-emerald-600 font-bold">Biên độ tăng trưởng ổn định qua các tuần</span>
          </div>
        </div>

        {/* Biểu đồ tròn Cổng thanh toán (4/12) */}
        <div className="lg:col-span-4 p-6 rounded-2xl bg-white border border-slate-200/90 shadow-2xs flex flex-col justify-between">
          <div>
            <div className="pb-3 border-b border-slate-100 mb-4">
              <h3 className="text-sm font-bold text-slate-800">
                Cơ Cấu Phương Thức Thanh Toán
              </h3>
              <p className="text-xs text-slate-400 mt-0.5">
                Tỷ trọng dòng tiền theo phương thức thanh toán
              </p>
            </div>

            {/* Donut SVG */}
            <div className="relative flex items-center justify-center my-4">
              <svg width="180" height="180" viewBox="0 0 160 160" className="transform -rotate-90">
                {PAYMENT_METHODS_SHARE.map((method, i) => {
                  const strokeLength = (method.percent / 100) * circumference;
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
                      stroke={method.color}
                      strokeWidth="20"
                      strokeDasharray={strokeDasharray}
                      strokeDashoffset={strokeDashoffset}
                      className="transition-all hover:opacity-80 cursor-pointer"
                    />
                  );
                })}
              </svg>

              <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none text-center">
                <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">Online</span>
                <span className="text-lg font-black text-sky-600">82%</span>
              </div>
            </div>

            {/* Legend */}
            <div className="space-y-2.5 pt-2">
              {PAYMENT_METHODS_SHARE.map((item, idx) => (
                <div key={idx} className="flex items-center justify-between text-xs p-1.5 rounded-xl hover:bg-slate-50">
                  <div className="flex items-center gap-2">
                    <span className="w-3 h-3 rounded-full flex-shrink-0" style={{ backgroundColor: item.color }} />
                    <span className="text-slate-700 font-medium">{item.name}</span>
                  </div>
                  <div className="text-right font-bold text-slate-900">
                    <span>{item.percent}%</span>
                    <span className="text-[10px] text-slate-400 block font-normal">
                      {(item.revenue / 1000000).toFixed(1)} tr
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="mt-4 pt-3 border-t border-slate-100 text-center">
            <span className="text-xs text-slate-400">
              Xu hướng thanh toán không dùng tiền mặt (Online) chiếm áp đảo 82%
            </span>
          </div>
        </div>
      </div>

      {/* ========================================================= */}
      {/* 4. TOP 10 SÁCH BÁN CHẠY NHẤT (BEST SELLERS) */}
      {/* ========================================================= */}
      <div className="rounded-2xl bg-white border border-slate-200/90 shadow-2xs overflow-hidden">
        <div className="p-5 border-b border-slate-100 flex items-center justify-between flex-wrap gap-2">
          <div className="flex items-center gap-2">
            <div className="p-2 rounded-xl bg-amber-100 text-amber-700">
              <Award className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-slate-800">
                Top Sách Bán Chạy Nhất (Best Sellers)
              </h3>
              <p className="text-xs text-slate-400 mt-0.5">
                Thống kê số lượng xuất kho và đóng góp doanh số cao nhất
              </p>
            </div>
          </div>

          <span className="text-xs font-bold text-slate-400">
            Xếp hạng theo tổng sản lượng đã bán
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50/70 text-slate-500 font-bold border-b border-slate-100 uppercase tracking-wider text-[10px]">
              <tr>
                <th className="py-3 px-4 w-12 text-center">Hạng</th>
                <th className="py-3 px-4 min-w-[240px]">Tựa Sách & SKU</th>
                <th className="py-3 px-4">Tác Giả</th>
                <th className="py-3 px-4">Thể Loại</th>
                <th className="py-3 px-4 text-center">Số Lượng Đã Bán</th>
                <th className="py-3 px-4">Tổng Doanh Số</th>
                <th className="py-3 px-4 text-center">Tồn Kho Hiện Tại</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-slate-700">
              {topBooks.map((b, idx) => (
                <tr key={b.id} className="hover:bg-slate-50/80 transition-colors">
                  <td className="py-3.5 px-4 text-center font-black">
                    {idx === 0 ? (
                      <span className="w-6 h-6 rounded-full bg-amber-400 text-white flex items-center justify-center mx-auto text-xs shadow-xs">
                        1
                      </span>
                    ) : idx === 1 ? (
                      <span className="w-6 h-6 rounded-full bg-slate-300 text-slate-700 flex items-center justify-center mx-auto text-xs">
                        2
                      </span>
                    ) : idx === 2 ? (
                      <span className="w-6 h-6 rounded-full bg-amber-700 text-white flex items-center justify-center mx-auto text-xs">
                        3
                      </span>
                    ) : (
                      <span className="text-slate-400 font-mono">{idx + 1}</span>
                    )}
                  </td>
                  <td className="py-3.5 px-4 font-bold text-slate-900">
                    <p>{b.title}</p>
                    <p className="text-[10px] text-slate-400 font-mono font-normal">SKU: {b.sku}</p>
                  </td>
                  <td className="py-3.5 px-4 font-medium text-slate-600">{b.author}</td>
                  <td className="py-3.5 px-4">
                    <span className="px-2 py-0.5 rounded-md bg-slate-100 text-slate-700 text-[10px] font-bold">
                      {b.category}
                    </span>
                  </td>
                  <td className="py-3.5 px-4 text-center font-black text-sky-700 text-sm">
                    {b.soldCount.toLocaleString('vi-VN')} cuốn
                  </td>
                  <td className="py-3.5 px-4 font-black text-rose-600">
                    {b.totalRevenue.toLocaleString('vi-VN')} đ
                  </td>
                  <td className="py-3.5 px-4 text-center">
                    {b.stock === 0 ? (
                      <span className="text-[10px] font-black text-rose-700 bg-rose-100 px-2 py-0.5 rounded-full">
                        Hết hàng
                      </span>
                    ) : b.stock <= 5 ? (
                      <span className="text-[10px] font-black text-amber-800 bg-amber-100 px-2 py-0.5 rounded-full">
                        Còn {b.stock} cuốn
                      </span>
                    ) : (
                      <span className="text-[10px] font-bold text-emerald-800 bg-emerald-100 px-2 py-0.5 rounded-full">
                        {b.stock} cuốn
                      </span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* ========================================================= */}
      {/* 5. PHÂN TÍCH LÝ DO HỦY ĐƠN HÀNG (CANCELLED_REASON) */}
      {/* ========================================================= */}
      <div className="p-6 rounded-2xl bg-white border border-slate-200/90 shadow-2xs">
        <div className="flex items-center justify-between pb-3 border-b border-slate-100 mb-4">
          <div className="flex items-center gap-2">
            <div className="p-1.5 rounded-xl bg-rose-100 text-rose-600">
              <AlertTriangle className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-slate-800">
                Phân Tích Đơn Hàng Bị Hủy & Thất Thoát (cancelled_reason)
              </h3>
              <p className="text-xs text-slate-400 mt-0.5">
                Tổng hợp nguyên nhân khách hủy đơn nhằm tối ưu hóa quy trình đóng gói và tư vấn CSKH
              </p>
            </div>
          </div>

          <span className="text-xs font-bold text-rose-600 bg-rose-50 px-3 py-1 rounded-full">
            Tỷ lệ hủy: {currentReport.cancelRate}% ({currentReport.cancelledOrders} đơn)
          </span>
        </div>

        <div className="space-y-3.5">
          {CANCELLATION_REASONS.map((item, idx) => (
            <div key={idx} className="space-y-1.5">
              <div className="flex justify-between text-xs">
                <span className="font-bold text-slate-700">{item.reason}</span>
                <span className="text-slate-500 font-mono font-bold">
                  {item.count} đơn ({item.percent}%)
                </span>
              </div>
              <div className="w-full bg-slate-100 rounded-full h-2.5 overflow-hidden">
                <div
                  style={{ width: `${item.percent}%` }}
                  className={`h-full rounded-full ${
                    idx === 0 ? 'bg-amber-500' : idx === 1 ? 'bg-rose-500' : 'bg-slate-400'
                  }`}
                />
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
