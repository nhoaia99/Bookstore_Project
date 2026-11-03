// Dữ liệu mô phỏng cho Bảng điều khiển Quản trị (Admin Dashboard)
// Khớp chuẩn với bảng trong bookstore_schema.sql (books, categories, authors, publishers, orders, coupons, reviews, users)

export const ADMIN_STATS = {
  totalRevenue: 248650000,
  revenueGrowth: 18.5, // % tăng so với tháng trước
  totalOrders: 1420,
  ordersGrowth: 12.3,
  totalBooks: 485,
  lowStockBooks: 8,
  totalCustomers: 3250,
  customersGrowth: 9.7,
};

export const RECENT_ORDERS = [
  {
    id: 101,
    orderCode: 'ORD-20261028-001',
    customerName: 'Nguyễn Văn An',
    customerPhone: '0912345678',
    customerEmail: 'an.nguyen@gmail.com',
    itemsCount: 3,
    totalAmount: 345000,
    paymentMethod: 'vnpay',
    paymentStatus: 'paid', // 'unpaid' | 'paid' | 'refunded'
    orderStatus: 'pending', // 'pending' | 'confirmed' | 'processing' | 'shipping' | 'completed' | 'cancelled'
    createdAt: '28/10/2026 08:30',
  },
  {
    id: 102,
    orderCode: 'ORD-20261028-002',
    customerName: 'Trần Thị Mai',
    customerPhone: '0987654321',
    customerEmail: 'mai.tran@yahoo.com',
    itemsCount: 1,
    totalAmount: 92000,
    paymentMethod: 'cod',
    paymentStatus: 'unpaid',
    orderStatus: 'confirmed',
    createdAt: '28/10/2026 08:15',
  },
  {
    id: 103,
    orderCode: 'ORD-20261027-089',
    customerName: 'Lê Hoàng Long',
    customerPhone: '0903112233',
    customerEmail: 'long.le@outlook.com',
    itemsCount: 5,
    totalAmount: 680000,
    paymentMethod: 'momo',
    paymentStatus: 'paid',
    orderStatus: 'shipping',
    createdAt: '27/10/2026 21:40',
  },
  {
    id: 104,
    orderCode: 'ORD-20261027-085',
    customerName: 'Phạm Minh Tuấn',
    customerPhone: '0934556677',
    customerEmail: 'tuan.pm@gmail.com',
    itemsCount: 2,
    totalAmount: 215000,
    paymentMethod: 'manual_bank',
    paymentStatus: 'paid',
    orderStatus: 'completed',
    createdAt: '27/10/2026 19:10',
  },
  {
    id: 105,
    orderCode: 'ORD-20261027-074',
    customerName: 'Vũ Bích Ngọc',
    customerPhone: '0978998877',
    customerEmail: 'ngoc.vu@hotmail.com',
    itemsCount: 1,
    totalAmount: 110000,
    paymentMethod: 'cod',
    paymentStatus: 'unpaid',
    orderStatus: 'cancelled',
    createdAt: '27/10/2026 16:05',
  },
];

export const LOW_STOCK_BOOKS = [
  {
    id: 1,
    title: 'Đắc Nhân Tâm (Khổ Lớn Tái Bản)',
    sku: 'BOK-DNT-01',
    stockQuantity: 4,
    safetyThreshold: 15,
    categoryName: 'Sách Kỹ Năng - Sống Đẹp',
    salePrice: 68000,
  },
  {
    id: 2,
    title: 'Mắt Biếc (Bìa Mềm Mới Nhất)',
    sku: 'BOK-MB-02',
    stockQuantity: 2,
    safetyThreshold: 10,
    categoryName: 'Sách Văn Học',
    salePrice: 92000,
  },
  {
    id: 3,
    title: 'Tâm Lý Học Về Tiền',
    sku: 'BOK-TLH-03',
    stockQuantity: 5,
    safetyThreshold: 20,
    categoryName: 'Sách Kinh Tế',
    salePrice: 135000,
  },
  {
    id: 4,
    title: 'Nhà Giả Kim (Kỷ Niệm 25 Năm)',
    sku: 'BOK-NGK-04',
    stockQuantity: 0,
    safetyThreshold: 12,
    categoryName: 'Sách Văn Học',
    salePrice: 79000,
  },
];

export const ADMIN_NOTIFICATIONS = [
  {
    id: 1,
    title: 'Đơn hàng mới #ORD-20261028-001',
    message: 'Khách hàng Nguyễn Văn An vừa thanh toán 345.000đ qua VNPay.',
    type: 'order',
    time: '15 phút trước',
    isRead: false,
  },
  {
    id: 2,
    title: 'Cảnh báo sách sắp hết hàng',
    message: 'Cuốn "Nhà Giả Kim" hiện tồn kho chỉ còn 0 cuốn.',
    type: 'inventory',
    time: '45 phút trước',
    isRead: false,
  },
  {
    id: 3,
    title: 'Đánh giá 5 sao mới',
    message: 'Khách hàng Lê Long gửi đánh giá sách "Đắc Nhân Tâm".',
    type: 'review',
    time: '2 giờ trước',
    isRead: true,
  },
  {
    id: 4,
    title: 'Voucher sắp hết hạn',
    message: 'Mã BOOKSTORE20 còn 3 ngày hiệu lực và đã dùng 85%.',
    type: 'coupon',
    time: '5 giờ trước',
    isRead: true,
  },
];

export const REVENUE_CHART_DATA = [
  { month: 'T5', revenue: 16500000, orders: 180 },
  { month: 'T6', revenue: 19800000, orders: 210 },
  { month: 'T7', revenue: 22400000, orders: 245 },
  { month: 'T8', revenue: 21000000, orders: 230 },
  { month: 'T9', revenue: 25800000, orders: 290 },
  { month: 'T10', revenue: 29500000, orders: 325 },
];
