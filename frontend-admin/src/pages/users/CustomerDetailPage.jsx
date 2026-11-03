import React, { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import {
  ArrowLeft,
  User,
  Mail,
  Phone,
  Calendar,
  ShieldCheck,
  UserCheck,
  Lock,
  Unlock,
  MapPin,
  ShoppingBag,
  CreditCard,
  Star,
  Clock,
  CheckCircle2,
  AlertCircle,
  MessageSquare,
  Award,
  ChevronRight,
  Send,
  Plus,
  Trash2,
  ExternalLink,
  Crown,
  Loader2
} from 'lucide-react';
import adminService from '../../services/adminService';

export default function CustomerDetailPage() {
  const { userId } = useParams();
  const navigate = useNavigate();

  const [customer, setCustomer] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('orders'); // 'orders' | 'addresses' | 'reviews' | 'notes'
  const [newNote, setNewNote] = useState('');
  const [toastMessage, setToastMessage] = useState(null);

  const showToast = (msg) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3000);
  };

  const loadCustomerDetail = async () => {
    try {
      setIsLoading(true);
      const res = await adminService.getUserDetail(userId);
      const data = res?.data || res;
      if (data && data.user) {
        const u = data.user;
        const totalSpent = Number(data.total_spent ?? data.totalSpent ?? 0);
        const ordersList = (data.orders || []).map((o) => ({
          id: o.id,
          orderCode: o.order_code || o.orderCode || `ORD-${o.id}`,
          createdAt: o.created_at || o.createdAt || new Date().toISOString(),
          itemsCount: Number(o.total_items ?? o.totalItems ?? 1),
          finalAmount: Number(o.total_amount ?? o.totalAmount ?? 0),
          paymentMethod: (o.payment_method || o.paymentMethod || 'COD').toLowerCase(),
          orderStatus: (o.order_status || o.orderStatus || 'PENDING').toLowerCase(),
        }));
        const completedOrders = ordersList.filter((o) => o.orderStatus === 'completed').length;
        const cancelledOrders = ordersList.filter((o) => o.orderStatus === 'cancelled').length;

        setCustomer({
          id: u.id,
          fullName: u.fullName || u.email,
          email: u.email,
          phone: u.phone || 'Chưa cập nhật',
          role: (u.role || 'customer').toLowerCase(),
          status: (u.status || 'active').toLowerCase(),
          avatar: u.avatar || 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&w=200&q=80',
          createdAt: u.createdAt || new Date().toISOString(),
          membershipTier: totalSpent > 2000000 ? 'Vàng (Gold VIP)' : totalSpent > 500000 ? 'Bạc (Silver VIP)' : 'Đồng (Standard)',
          totalSpent: totalSpent,
          totalOrders: ordersList.length,
          completedOrders: completedOrders,
          cancelledOrders: cancelledOrders,
          averageOrderValue: ordersList.length > 0 ? Math.round(totalSpent / ordersList.length) : 0,
          addresses: [],
          orders: ordersList,
          reviews: [],
          notes: [],
        });
      }
    } catch (err) {
      console.error('Lỗi tải chi tiết người dùng:', err);
      showToast('Không tìm thấy thông tin khách hàng từ database');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadCustomerDetail();
  }, [userId]);

  // Khóa / Mở khóa
  const handleToggleLock = async () => {
    if (!customer) return;
    const nextStatus = customer.status === 'active' ? 'banned' : 'active';
    const actionText = nextStatus === 'banned' ? 'khóa' : 'mở khóa';
    if (window.confirm(`Bạn có chắc muốn ${actionText} tài khoản của ${customer.fullName}?`)) {
      try {
        await adminService.toggleUserStatus(customer.id);
        setCustomer((prev) => ({ ...prev, status: nextStatus }));
        showToast(`Đã ${actionText} thành công tài khoản!`);
      } catch (err) {
        showToast('Lỗi: ' + (err.response?.data?.message || err.message));
      }
    }
  };

  // Thêm ghi chú nội bộ
  const handleAddNote = (e) => {
    e.preventDefault();
    if (!newNote.trim()) return;

    const noteObj = {
      id: Date.now(),
      author: 'Admin Quản Trị',
      content: newNote.trim(),
      createdAt: new Date().toISOString().replace('T', ' ').substring(0, 19),
    };

    setCustomer((prev) => ({
      ...prev,
      notes: [noteObj, ...prev.notes],
    }));

    setNewNote('');
    showToast('Đã lưu thêm ghi chú chăm sóc khách hàng!');
  };

  // Render badge trạng thái đơn hàng
  const getOrderStatusBadge = (status) => {
    switch (status) {
      case 'completed':
        return (
          <span className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-700 bg-emerald-50 px-2.5 py-0.5 rounded-full border border-emerald-200/60">
            <CheckCircle2 className="w-3 h-3 text-emerald-600" /> Hoàn thành
          </span>
        );
      case 'cancelled':
        return (
          <span className="inline-flex items-center gap-1 text-[11px] font-bold text-rose-700 bg-rose-50 px-2.5 py-0.5 rounded-full border border-rose-200/60">
            Đã hủy
          </span>
        );
      case 'shipping':
        return (
          <span className="inline-flex items-center gap-1 text-[11px] font-bold text-indigo-700 bg-indigo-50 px-2.5 py-0.5 rounded-full border border-indigo-200/60">
            Đang giao
          </span>
        );
      case 'pending':
      default:
        return (
          <span className="inline-flex items-center gap-1 text-[11px] font-bold text-amber-700 bg-amber-50 px-2.5 py-0.5 rounded-full border border-amber-200/60">
            Chờ xác nhận
          </span>
        );
    }
  };

  if (isLoading || !customer) {
    return (
      <div className="py-24 text-center space-y-3 font-sans">
        <Loader2 className="w-8 h-8 animate-spin text-sky-600 mx-auto" />
        <p className="text-xs font-bold text-slate-500">Đang tải hồ sơ khách hàng 360 từ database...</p>
      </div>
    );
  }

  return (
    <div className="space-y-6 font-sans">
      {/* Toast Alert */}
      {toastMessage && (
        <div className="fixed bottom-6 right-6 z-50 bg-slate-900 text-white text-xs font-bold px-4 py-3 rounded-2xl shadow-2xl flex items-center gap-2 border border-slate-700 animate-in fade-in duration-200">
          <CheckCircle2 className="w-4 h-4 text-emerald-400" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* Nút Quay Lại */}
      <button
        type="button"
        onClick={() => navigate('/admin/users')}
        className="inline-flex items-center gap-2 text-xs font-bold text-slate-500 hover:text-slate-800 transition-colors cursor-pointer"
      >
        <ArrowLeft className="w-4 h-4" />
        <span>Quay lại danh sách người dùng</span>
      </button>

      {/* ========================================================= */}
      {/* 1. HỒ SƠ 360 & THÔNG TIN CHUNG */}
      {/* ========================================================= */}
      <div className="p-6 rounded-3xl bg-white border border-slate-200/80 shadow-xs flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
        <div className="flex items-center gap-5">
          <div className="relative">
            <img
              src={customer.avatar}
              alt={customer.fullName}
              className="w-20 h-20 rounded-2xl object-cover border-2 border-slate-100 shadow-md"
            />
            {customer.status === 'banned' && (
              <span className="absolute -bottom-1 -right-1 p-1 bg-rose-600 text-white rounded-full">
                <Lock className="w-3.5 h-3.5" />
              </span>
            )}
          </div>

          <div>
            <div className="flex items-center gap-2.5 flex-wrap">
              <h1 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight">
                {customer.fullName}
              </h1>
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider bg-amber-100 text-amber-800 border border-amber-200">
                <Crown className="w-3 h-3 text-amber-600" /> {customer.membershipTier}
              </span>
              {customer.status === 'active' ? (
                <span className="text-[10px] font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full">
                  Hoạt động
                </span>
              ) : (
                <span className="text-[10px] font-bold text-rose-700 bg-rose-50 px-2 py-0.5 rounded-full">
                  Bị khóa
                </span>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-y-1 gap-x-4 text-xs text-slate-500 mt-2">
              <span className="flex items-center gap-1.5">
                <Mail className="w-3.5 h-3.5 text-slate-400" /> {customer.email}
              </span>
              <span className="flex items-center gap-1.5">
                <Phone className="w-3.5 h-3.5 text-slate-400" /> {customer.phone}
              </span>
              <span className="flex items-center gap-1.5">
                <Calendar className="w-3.5 h-3.5 text-slate-400" /> Tham gia: {customer.createdAt}
              </span>
            </div>
          </div>
        </div>

        {/* Nút thao tác nhanh */}
        <div className="flex items-center gap-2.5 w-full md:w-auto">
          <button
            type="button"
            onClick={handleToggleLock}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer flex-1 md:flex-initial justify-center ${
              customer.status === 'active'
                ? 'bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200'
                : 'bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200'
            }`}
          >
            {customer.status === 'active' ? (
              <>
                <Lock className="w-3.5 h-3.5" />
                <span>Khóa Tài Khoản</span>
              </>
            ) : (
              <>
                <Unlock className="w-3.5 h-3.5" />
                <span>Mở Khóa</span>
              </>
            )}
          </button>

          <a
            href={`mailto:${customer.email}`}
            className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer flex-1 md:flex-initial justify-center"
          >
            <Mail className="w-3.5 h-3.5" />
            <span>Gửi Email</span>
          </a>
        </div>
      </div>

      {/* ========================================================= */}
      {/* 2. CHỈ SỐ KHÁCH HÀNG 360 (CLV METRICS) */}
      {/* ========================================================= */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-4">
        <div className="p-4 rounded-2xl bg-white border border-slate-200/80 shadow-2xs">
          <p className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Tổng Chi Tiêu (CLV)</p>
          <p className="text-xl font-black text-emerald-600 mt-1">
            {customer.totalSpent.toLocaleString('vi-VN')} đ
          </p>
          <span className="text-[10px] text-slate-400 mt-1 block">Giá trị trọn đời đóng góp</span>
        </div>

        <div className="p-4 rounded-2xl bg-white border border-slate-200/80 shadow-2xs">
          <p className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Tổng Đơn Hàng</p>
          <p className="text-xl font-black text-slate-900 mt-1">{customer.totalOrders} đơn</p>
          <span className="text-[10px] text-emerald-600 font-semibold mt-1 block">
            {customer.completedOrders} hoàn thành, {customer.cancelledOrders} đã hủy
          </span>
        </div>

        <div className="p-4 rounded-2xl bg-white border border-slate-200/80 shadow-2xs">
          <p className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Giá Trị Trung Bình / Đơn (AOV)</p>
          <p className="text-xl font-black text-sky-600 mt-1">
            {customer.averageOrderValue.toLocaleString('vi-VN')} đ
          </p>
          <span className="text-[10px] text-slate-400 mt-1 block">Mức chi tiêu mỗi lần mua</span>
        </div>

        <div className="p-4 rounded-2xl bg-white border border-slate-200/80 shadow-2xs">
          <p className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Tiến Trình Thăng Hạng</p>
          <p className="text-base font-black text-amber-600 mt-1">Kim Cương (Diamond)</p>
          <div className="w-full h-1.5 bg-slate-100 rounded-full mt-2 overflow-hidden">
            <div className="h-full bg-amber-500 rounded-full" style={{ width: '70%' }} />
          </div>
          <span className="text-[10px] text-slate-400 mt-1 block">Cần mua thêm 1.150.000 đ</span>
        </div>
      </div>

      {/* ========================================================= */}
      {/* 3. TABS CHI TIẾT (ĐƠN HÀNG, ĐỊA CHỈ, ĐÁNH GIÁ, GHI CHÚ) */}
      {/* ========================================================= */}
      <div className="bg-white rounded-3xl border border-slate-200/90 shadow-xs overflow-hidden">
        {/* Navigation Tabs */}
        <div className="flex border-b border-slate-100 px-6 pt-2 overflow-x-auto text-xs font-bold">
          <button
            type="button"
            onClick={() => setActiveTab('orders')}
            className={`py-3.5 px-4 border-b-2 flex items-center gap-2 cursor-pointer transition-all ${
              activeTab === 'orders'
                ? 'border-sky-600 text-sky-600'
                : 'border-transparent text-slate-400 hover:text-slate-700'
            }`}
          >
            <ShoppingBag className="w-4 h-4" />
            <span>Lịch Sử Mua Hàng ({customer.orders.length})</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('addresses')}
            className={`py-3.5 px-4 border-b-2 flex items-center gap-2 cursor-pointer transition-all ${
              activeTab === 'addresses'
                ? 'border-sky-600 text-sky-600'
                : 'border-transparent text-slate-400 hover:text-slate-700'
            }`}
          >
            <MapPin className="w-4 h-4" />
            <span>Sổ Địa Chỉ Giao Hàng ({customer.addresses.length})</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('reviews')}
            className={`py-3.5 px-4 border-b-2 flex items-center gap-2 cursor-pointer transition-all ${
              activeTab === 'reviews'
                ? 'border-sky-600 text-sky-600'
                : 'border-transparent text-slate-400 hover:text-slate-700'
            }`}
          >
            <Star className="w-4 h-4" />
            <span>Đánh Giá Đã Viết ({customer.reviews.length})</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('notes')}
            className={`py-3.5 px-4 border-b-2 flex items-center gap-2 cursor-pointer transition-all ${
              activeTab === 'notes'
                ? 'border-sky-600 text-sky-600'
                : 'border-transparent text-slate-400 hover:text-slate-700'
            }`}
          >
            <MessageSquare className="w-4 h-4" />
            <span>Ghi Chú CSKH ({customer.notes.length})</span>
          </button>
        </div>

        {/* Tab Content */}
        <div className="p-6">
          {/* TAB 1: ĐƠN HÀNG */}
          {activeTab === 'orders' && (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50/70 text-slate-500 font-bold border-b border-slate-100 uppercase tracking-wider text-[10px]">
                  <tr>
                    <th className="py-3 px-4">Mã Đơn Hàng</th>
                    <th className="py-3 px-4">Thời Gian Đặt</th>
                    <th className="py-3 px-4">Số Cuốn Sách</th>
                    <th className="py-3 px-4">Tổng Thanh Toán</th>
                    <th className="py-3 px-4">Phương Thức</th>
                    <th className="py-3 px-4">Trạng Thái</th>
                    <th className="py-3 px-4 text-right">Xem Đơn</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-slate-700">
                  {customer.orders.map((ord) => (
                    <tr key={ord.id} className="hover:bg-slate-50/80 transition-colors">
                      <td className="py-3.5 px-4 font-mono font-bold text-sky-600">
                        {ord.orderCode}
                      </td>
                      <td className="py-3.5 px-4 text-slate-400 font-mono text-[11px]">
                        {ord.createdAt}
                      </td>
                      <td className="py-3.5 px-4 font-bold text-slate-800">
                        {ord.itemsCount} sản phẩm
                      </td>
                      <td className="py-3.5 px-4 font-black text-slate-900">
                        {ord.finalAmount.toLocaleString('vi-VN')} đ
                      </td>
                      <td className="py-3.5 px-4 uppercase font-bold text-[10px] text-slate-600">
                        {ord.paymentMethod}
                      </td>
                      <td className="py-3.5 px-4">
                        {getOrderStatusBadge(ord.orderStatus)}
                      </td>
                      <td className="py-3.5 px-4 text-right">
                        <Link
                          to={`/admin/orders/${ord.orderCode}`}
                          className="px-2.5 py-1 rounded-lg bg-sky-50 text-sky-700 hover:bg-sky-100 font-bold text-[11px] inline-flex items-center gap-1 transition-colors"
                        >
                          <span>Chi tiết</span>
                          <ChevronRight className="w-3 h-3" />
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {/* TAB 2: SỔ ĐỊA CHỈ */}
          {activeTab === 'addresses' && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {customer.addresses.map((addr) => (
                <div
                  key={addr.id}
                  className={`p-4 rounded-2xl border transition-all ${
                    addr.isDefault
                      ? 'border-sky-300 bg-sky-50/20 shadow-2xs'
                      : 'border-slate-200 bg-white'
                  }`}
                >
                  <div className="flex items-center justify-between pb-2 mb-2 border-b border-slate-100">
                    <span className="font-bold text-slate-900 text-sm">{addr.recipientName}</span>
                    {addr.isDefault && (
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider bg-sky-100 text-sky-800">
                        Mặc Định
                      </span>
                    )}
                  </div>
                  <div className="text-xs text-slate-600 space-y-1">
                    <p className="flex items-center gap-1.5 text-slate-700 font-medium">
                      <Phone className="w-3.5 h-3.5 text-slate-400" /> {addr.recipientPhone}
                    </p>
                    <p className="flex items-start gap-1.5 text-slate-500">
                      <MapPin className="w-3.5 h-3.5 text-slate-400 mt-0.5 flex-shrink-0" />
                      <span>
                        {addr.streetAddress}, {addr.ward}, {addr.district}, {addr.province}
                      </span>
                    </p>
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* TAB 3: ĐÁNH GIÁ ĐÃ VIẾT */}
          {activeTab === 'reviews' && (
            <div className="space-y-4">
              {customer.reviews.length > 0 ? (
                customer.reviews.map((rev) => (
                  <div
                    key={rev.id}
                    className="p-4 rounded-2xl border border-slate-200 bg-slate-50/50 space-y-2"
                  >
                    <div className="flex items-center justify-between">
                      <h4 className="font-bold text-slate-900 text-sm">{rev.bookTitle}</h4>
                      <span className="text-[11px] text-slate-400 font-mono">{rev.createdAt}</span>
                    </div>
                    <div className="flex items-center gap-1">
                      {[...Array(5)].map((_, i) => (
                        <Star
                          key={i}
                          className={`w-3.5 h-3.5 ${
                            i < rev.rating ? 'text-amber-400 fill-amber-400' : 'text-slate-200'
                          }`}
                        />
                      ))}
                      <span className="text-xs font-bold text-slate-700 ml-1">
                        {rev.rating}/5 sao
                      </span>
                    </div>
                    <p className="text-xs text-slate-600 italic">"{rev.comment}"</p>
                  </div>
                ))
              ) : (
                <p className="text-center text-slate-400 py-8 text-xs font-bold">
                  Khách hàng này chưa gửi đánh giá nào cho sách.
                </p>
              )}
            </div>
          )}

          {/* TAB 4: GHI CHÚ CSKH NỘI BỘ */}
          {activeTab === 'notes' && (
            <div className="space-y-6">
              {/* Form thêm note mới */}
              <form onSubmit={handleAddNote} className="space-y-3">
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider">
                  Thêm Ghi Chú Chăm Sóc Mới (Nội bộ chỉ nhân viên thấy):
                </label>
                <div className="flex gap-2">
                  <textarea
                    rows={2}
                    value={newNote}
                    onChange={(e) => setNewNote(e.target.value)}
                    placeholder="Nhập ghi chú về sở thích đọc, thói quen nhận hàng hoặc lưu ý đóng gói..."
                    className="flex-1 p-3 rounded-2xl border border-slate-200 text-xs focus:border-sky-500 focus:outline-hidden"
                  />
                  <button
                    type="submit"
                    className="px-5 rounded-2xl bg-sky-600 hover:bg-sky-700 text-white font-bold text-xs shadow-xs transition-colors flex items-center justify-center gap-1.5 cursor-pointer self-stretch"
                  >
                    <Send className="w-4 h-4" />
                    <span>Lưu Note</span>
                  </button>
                </div>
              </form>

              {/* Danh sách note */}
              <div className="space-y-3 pt-2 border-t border-slate-100">
                {customer.notes.map((note) => (
                  <div
                    key={note.id}
                    className="p-3.5 rounded-2xl bg-amber-50/50 border border-amber-200/60 text-xs space-y-1"
                  >
                    <div className="flex items-center justify-between text-[11px]">
                      <span className="font-bold text-amber-900">{note.author}</span>
                      <span className="text-slate-400 font-mono">{note.createdAt}</span>
                    </div>
                    <p className="text-slate-700 font-medium">{note.content}</p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
