import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  X,
  Printer,
  Package,
  Truck,
  CheckCircle2,
  Clock,
  XCircle,
  AlertCircle,
  CreditCard,
  User,
  Phone,
  Mail,
  MapPin,
  Calendar,
  DollarSign,
  FileText,
  ShieldCheck,
  RotateCcw,
  Check,
  ChevronRight,
  ExternalLink
} from 'lucide-react';

export default function OrderDetailModal({ isOpen, onClose, order, onUpdateOrderStatus, onResolveDeliveryIssue }) {
  const [selectedStatus, setSelectedStatus] = useState('');
  const [cancelledReason, setCancelledReason] = useState('');
  const [adminResolveNote, setAdminResolveNote] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    if (order) {
      setSelectedStatus(order.orderStatus);
      setCancelledReason(order.cancelledReason || '');
      setAdminResolveNote(order.adminDeliveryNote || '');
      setErrorMsg('');
    }
  }, [order, isOpen]);

  if (!isOpen || !order) return null;

  // Lấy badge trạng thái
  const getStatusBadge = (status) => {
    switch (status) {
      case 'completed':
        return (
          <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-bold bg-emerald-100 text-emerald-800">
            <CheckCircle2 className="w-3.5 h-3.5" /> Hoàn thành
          </span>
        );
      case 'shipping':
        return (
          <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-bold bg-indigo-100 text-indigo-800">
            <Truck className="w-3.5 h-3.5" /> Đang giao hàng
          </span>
        );
      case 'processing':
        return (
          <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-bold bg-purple-100 text-purple-800">
            <Package className="w-3.5 h-3.5" /> Đang đóng gói
          </span>
        );
      case 'confirmed':
        return (
          <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-bold bg-sky-100 text-sky-800">
            <Check className="w-3.5 h-3.5" /> Đã xác nhận
          </span>
        );
      case 'pending':
        return (
          <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-bold bg-amber-100 text-amber-800 animate-pulse">
            <Clock className="w-3.5 h-3.5" /> Chờ xác nhận
          </span>
        );
      case 'cancelled':
        return (
          <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-bold bg-rose-100 text-rose-800">
            <XCircle className="w-3.5 h-3.5" /> Đã hủy
          </span>
        );
      default:
        return (
          <span className="px-3 py-1 rounded-full text-xs font-bold bg-slate-100 text-slate-700">
            {status}
          </span>
        );
    }
  };

  // Submit cập nhật trạng thái
  const handleSaveStatus = (e) => {
    e.preventDefault();
    if (selectedStatus === 'cancelled' && !cancelledReason.trim()) {
      setErrorMsg('Vui lòng nhập lý do hủy đơn hàng!');
      return;
    }
    setErrorMsg('');
    setIsSaving(true);
    setTimeout(() => {
      onUpdateOrderStatus(order.orderCode, selectedStatus, cancelledReason.trim());
      setIsSaving(false);
    }, 300);
  };

  // Đổi trạng thái nhanh bằng nút tắt
  const handleQuickChange = (newStatus) => {
    setSelectedStatus(newStatus);
    if (newStatus !== 'cancelled') {
      setIsSaving(true);
      setTimeout(() => {
        onUpdateOrderStatus(order.orderCode, newStatus, null);
        setIsSaving(false);
      }, 300);
    }
  };

  // In hóa đơn
  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-slate-900/60 backdrop-blur-xs animate-in fade-in duration-200">
      <div className="relative w-full max-w-5xl bg-white rounded-3xl shadow-2xl border border-slate-100 overflow-hidden flex flex-col max-h-[92vh] font-sans print:m-0 print:p-0 print:max-w-none print:shadow-none print:rounded-none">
        
        {/* ========================================================= */}
        {/* MODAL HEADER */}
        {/* ========================================================= */}
        <div className="px-6 py-4.5 border-b border-slate-100 flex items-center justify-between bg-slate-50/70 print:bg-white print:border-b-2">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-sky-600 text-white flex items-center justify-center shadow-xs">
              <Package className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-base sm:text-lg font-black text-slate-900 font-mono">
                  {order.orderCode}
                </h2>
                {getStatusBadge(order.orderStatus)}
              </div>
              <p className="text-xs text-slate-400 mt-0.5">
                Thời gian đặt: {order.createdAt}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 print:hidden">
            <Link
              to={`/admin/orders/${order.orderCode}`}
              onClick={onClose}
              className="px-3.5 py-2 rounded-xl border border-sky-200 bg-sky-50 hover:bg-sky-100 text-sky-700 font-bold text-xs shadow-2xs transition-all flex items-center gap-1.5 cursor-pointer"
            >
              <ExternalLink className="w-4 h-4 text-sky-600" />
              <span>Mở Trang Chi Tiết</span>
            </Link>

            <button
              type="button"
              onClick={handlePrint}
              className="px-3.5 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 font-bold text-xs shadow-2xs transition-all flex items-center gap-1.5 cursor-pointer"
            >
              <Printer className="w-4 h-4 text-slate-600" />
              <span>In Hóa Đơn</span>
            </button>

            <button
              type="button"
              onClick={onClose}
              className="p-2 rounded-xl text-slate-400 hover:text-slate-700 hover:bg-slate-200/60 transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* ========================================================= */}
        {/* MODAL BODY (Hai cột) */}
        {/* ========================================================= */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            
            {/* CỘT TRÁI (7/12): DANH SÁCH MÓN HÀNG, TỔNG TIỀN & GIAO DỊCH */}
            <div className="lg:col-span-7 space-y-5">
              {/* 1. Danh sách sản phẩm trong đơn */}
              <div className="rounded-2xl border border-slate-200/90 overflow-hidden shadow-2xs bg-white">
                <div className="p-4 border-b border-slate-100 bg-slate-50/50 flex items-center justify-between">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700">
                    Sản Phẩm Đặt Mua ({order.items.length} đầu sách)
                  </h3>
                  <span className="text-xs text-slate-400">
                    Tổng SL: {order.items.reduce((acc, it) => acc + it.quantity, 0)} cuốn
                  </span>
                </div>

                <div className="divide-y divide-slate-100">
                  {(order.items || []).map((item, idx) => {
                    const itemThumb = item.thumbnail || item.thumbnail_url || item.thumbnailUrl || item.imageUrl || 'https://images.unsplash.com/photo-1544947950-fa07a98d237f?auto=format&fit=crop&w=200&q=80';
                    const itemTitle = item.bookTitle || item.book_title || item.title || 'Sách';
                    const itemPrice = Number(item.price || 0);
                    const itemQty = Number(item.quantity || 1);
                    const itemTotal = Number(item.totalPrice ?? item.total_price ?? item.total ?? (itemPrice * itemQty));

                    return (
                      <div key={item.id || idx} className="p-3.5 sm:p-4 flex items-center justify-between gap-3 hover:bg-slate-50/50 transition-colors">
                        <div className="flex items-center gap-3 min-w-0">
                          <img
                            src={itemThumb}
                            alt={itemTitle}
                            className="w-12 h-16 object-cover rounded-xl border border-slate-200 shadow-2xs flex-shrink-0"
                            onError={(e) => {
                              e.target.src = 'https://images.unsplash.com/photo-1544947950-fa07a98d237f?auto=format&fit=crop&w=200&q=80';
                            }}
                          />
                          <div className="min-w-0">
                            <p className="text-xs font-bold text-slate-900 truncate" title={itemTitle}>
                              {itemTitle}
                            </p>
                            <p className="text-[11px] text-slate-400 font-mono mt-0.5">
                              SKU: {item.sku || `SKU-${item.bookId || item.book_id || item.id || idx + 1}`}
                            </p>
                            <p className="text-xs text-slate-600 mt-0.5">
                              {itemPrice.toLocaleString('vi-VN')} đ × <strong className="text-slate-900">{itemQty}</strong>
                            </p>
                          </div>
                        </div>

                        <div className="text-right flex-shrink-0">
                          <span className="text-xs font-black text-slate-900">
                            {itemTotal.toLocaleString('vi-VN')} đ
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>

                {/* Khối tính tiền (Pricing breakdown) */}
                <div className="p-4 bg-slate-50/70 border-t border-slate-100 space-y-2 text-xs">
                  <div className="flex justify-between text-slate-600">
                    <span>Tạm tính (Subtotal):</span>
                    <span className="font-bold">{order.subtotal.toLocaleString('vi-VN')} đ</span>
                  </div>
                  <div className="flex justify-between text-slate-600">
                    <span>Phí vận chuyển (Shipping):</span>
                    <span className="font-bold">+{order.shippingFee.toLocaleString('vi-VN')} đ</span>
                  </div>
                  {order.discountAmount > 0 && (
                    <div className="flex justify-between text-emerald-600 font-bold">
                      <span>Voucher giảm giá ({order.couponCode || 'Khuyến mãi'}):</span>
                      <span>-{order.discountAmount.toLocaleString('vi-VN')} đ</span>
                    </div>
                  )}
                  <div className="flex justify-between text-sm font-black text-slate-900 pt-2 border-t border-slate-200">
                    <span>Tổng tiền thanh toán:</span>
                    <span className="text-base text-rose-600">
                      {order.totalAmount.toLocaleString('vi-VN')} đ
                    </span>
                  </div>
                </div>
              </div>

              {/* 2. Lịch sử giao dịch thanh toán (payment_transactions) */}
              <div className="rounded-2xl border border-slate-200/90 overflow-hidden shadow-2xs bg-white">
                <div className="p-4 border-b border-slate-100 bg-slate-50/50 flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <CreditCard className="w-4 h-4 text-sky-600" />
                    <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700">
                      Giao Dịch Thanh Toán (payment_transactions)
                    </h3>
                  </div>
                  <span
                    className={`text-[10px] font-black px-2 py-0.5 rounded-full uppercase ${
                      order.paymentStatus === 'paid'
                        ? 'bg-emerald-100 text-emerald-800'
                        : 'bg-amber-100 text-amber-800'
                    }`}
                  >
                    {order.paymentStatus === 'paid' ? 'Đã Thanh Toán' : 'Chưa Thanh Toán'}
                  </span>
                </div>

                {order.transactions && order.transactions.length > 0 ? (
                  <div className="divide-y divide-slate-100 text-xs">
                    {order.transactions.map((tx, idx) => {
                      const txCode = tx.transactionCode || tx.transaction_code;
                      const txCreatedAt = tx.createdAt || tx.created_at;
                      const txPaidAt = tx.paidAt || tx.paid_at;
                      const txAmount = Number(tx.amount || 0);

                      return (
                        <div key={tx.id || idx} className="p-3.5 space-y-1.5 hover:bg-slate-50/50">
                          <div className="flex items-center justify-between">
                            <span className="font-mono font-bold text-sky-600">{txCode}</span>
                            <span className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-emerald-100 text-emerald-800 flex items-center gap-1">
                              <CheckCircle2 className="w-3 h-3" /> {tx.status || 'Thành công'}
                            </span>
                          </div>
                          <div className="flex items-center justify-between text-slate-500 text-[11px]">
                            <span>
                              Cổng: <strong className="uppercase text-slate-700">{tx.gateway}</strong> • Số tiền: <strong className="text-slate-900">{txAmount.toLocaleString('vi-VN')} đ</strong>
                            </span>
                            <span>{txPaidAt || txCreatedAt}</span>
                          </div>
                          {(tx.responsePayload || tx.response_payload) && (
                            <div className="p-2 rounded-lg bg-slate-100 text-[10px] font-mono text-slate-600">
                              Payload: {JSON.stringify(tx.responsePayload || tx.response_payload)}
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  <div className="p-4 text-center text-xs text-slate-400">
                    <p className="font-bold text-slate-600">
                      Phương thức: <span className="uppercase text-sky-600">{order.paymentMethod}</span>
                    </p>
                    <p className="text-[11px] mt-0.5">
                      {order.paymentMethod === 'cod'
                        ? 'Thanh toán tiền mặt khi shipper giao hàng tận nơi (Chưa phát sinh giao dịch online).'
                        : 'Chưa có thông tin log giao dịch trực tuyến.'}
                    </p>
                  </div>
                )}
              </div>
            </div>

            {/* CỘT PHẢI (5/12): THÔNG TIN KHÁCH HÀNG & HỘP ĐIỀU KHIỂN TRẠNG THÁI */}
            <div className="lg:col-span-5 space-y-5">
              
              {/* 1. Hộp điều khiển trạng thái đơn hàng */}
              <div className="p-5 rounded-2xl border-2 border-sky-100 bg-sky-50/30 shadow-xs space-y-4">
                <div className="flex items-center gap-2 pb-2 border-b border-sky-100">
                  <ShieldCheck className="w-4 h-4 text-sky-600" />
                  <h3 className="text-xs font-bold uppercase tracking-wider text-slate-800">
                    Xử Lý Tiến Độ Đơn Hàng
                  </h3>
                </div>

                <form onSubmit={handleSaveStatus} className="space-y-3">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1.5">
                      Chuyển Trạng Thái:
                    </label>
                    <select
                      value={selectedStatus}
                      onChange={(e) => setSelectedStatus(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white text-xs font-bold text-slate-800 focus:border-sky-500 focus:outline-hidden"
                    >
                      <option value="pending">Chờ xác nhận (pending)</option>
                      <option value="confirmed">Đã xác nhận (confirmed)</option>
                      <option value="processing">Đang đóng gói (processing)</option>
                      <option value="shipping">Đang giao hàng (shipping)</option>
                      <option value="completed" disabled>Đã hoàn thành (Khách xác nhận / Tự động 7 ngày)</option>
                      <option value="cancelled">Hủy đơn hàng (cancelled)</option>
                    </select>
                  </div>

                  {/* Lý do hủy nếu chọn 'cancelled' */}
                  {selectedStatus === 'cancelled' && (
                    <div className="space-y-2 animate-in fade-in duration-150">
                      <label className="block text-xs font-bold text-rose-600">
                        Lý do hủy đơn hàng (cancelled_reason) <span className="text-rose-500">*</span>:
                      </label>
                      <input
                        type="text"
                        value={cancelledReason}
                        onChange={(e) => setCancelledReason(e.target.value)}
                        placeholder="Nhập lý do hủy..."
                        className="w-full px-3 py-2 rounded-xl border border-rose-300 text-xs focus:outline-hidden bg-rose-50/50"
                      />

                      {/* Gợi ý lý do nhanh */}
                      <div className="flex flex-wrap gap-1">
                        {[
                          'Khách đổi ý',
                          'Hết hàng trong kho',
                          'Không liên lạc được SĐT',
                          'Sai thông tin địa chỉ',
                        ].map((reason, i) => (
                          <button
                            key={i}
                            type="button"
                            onClick={() => setCancelledReason(reason)}
                            className="px-2 py-0.5 rounded-md text-[10px] bg-slate-100 hover:bg-slate-200 text-slate-600 transition-colors cursor-pointer"
                          >
                            + {reason}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                  {errorMsg && (
                    <p className="text-xs text-rose-600 font-bold flex items-center gap-1">
                      <AlertCircle className="w-3.5 h-3.5" /> {errorMsg}
                    </p>
                  )}

                  <button
                    type="submit"
                    disabled={isSaving || selectedStatus === 'completed'}
                    className="w-full py-2.5 rounded-xl bg-sky-600 hover:bg-sky-700 disabled:opacity-40 text-white font-bold text-xs shadow-xs transition-colors cursor-pointer flex items-center justify-center gap-2"
                  >
                    {isSaving ? <span>Đang cập nhật...</span> : <span>Lưu Thay Đổi Trạng Thái</span>}
                  </button>
                </form>

                {/* Các nút bấm thao tác chuyển trạng thái nhanh */}
                <div className="pt-3 border-t border-sky-100/80 space-y-2">
                  <p className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                    Thao tác nhanh:
                  </p>
                  <div className="grid grid-cols-2 gap-2 text-xs">
                    {order.orderStatus === 'pending' && (
                      <button
                        type="button"
                        onClick={() => handleQuickChange('confirmed')}
                        className="p-2 rounded-xl bg-sky-100 hover:bg-sky-200 text-sky-800 font-bold text-[11px] transition-colors cursor-pointer flex items-center justify-center gap-1 col-span-2"
                      >
                        <Check className="w-3.5 h-3.5" />
                        <span>Xác Nhận Đơn</span>
                      </button>
                    )}

                    {order.orderStatus === 'confirmed' && (
                      <button
                        type="button"
                        onClick={() => handleQuickChange('processing')}
                        className="p-2 rounded-xl bg-purple-100 hover:bg-purple-200 text-purple-800 font-bold text-[11px] transition-colors cursor-pointer flex items-center justify-center gap-1 col-span-2"
                      >
                        <Package className="w-3.5 h-3.5" />
                        <span>Bắt Đầu Đóng Gói</span>
                      </button>
                    )}

                    {order.orderStatus === 'processing' && (
                      <button
                        type="button"
                        onClick={() => handleQuickChange('shipping')}
                        className="p-2 rounded-xl bg-indigo-100 hover:bg-indigo-200 text-indigo-800 font-bold text-[11px] transition-colors cursor-pointer flex items-center justify-center gap-1 col-span-2"
                      >
                        <Truck className="w-3.5 h-3.5" />
                        <span>Bàn Giao Shipper</span>
                      </button>
                    )}
                  </div>

                  {order.orderStatus === 'shipping' && !order.deliveryIssueReported && (
                    <div className="p-3 rounded-xl bg-indigo-50 border border-indigo-200 text-[11px] text-indigo-900 leading-relaxed">
                      <strong>⏳ Đang chờ khách xác nhận:</strong> Đơn hàng đang được vận chuyển. Khi khách bấm <em>"Đã nhận được hàng"</em> (hoặc sau 7 ngày không có khiếu nại), đơn sẽ tự động chuyển sang <strong>Hoàn thành</strong>.
                    </div>
                  )}

                  {order.orderStatus === 'shipping' && order.deliveryIssueReported && (
                    <div className="p-3.5 rounded-2xl bg-amber-50 border-2 border-amber-300 space-y-2.5 text-xs">
                      <div className="flex items-start gap-2 text-amber-900">
                        <AlertCircle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                        <div>
                          <p className="font-black">⚠️ Khách báo CHƯA NHẬN ĐƯỢC HÀNG</p>
                          <p className="text-[11px] text-amber-800 mt-0.5">
                            Lý do: <strong>{order.deliveryIssueReason}</strong>
                          </p>
                        </div>
                      </div>

                      <input
                        type="text"
                        value={adminResolveNote}
                        onChange={(e) => setAdminResolveNote(e.target.value)}
                        placeholder="Nhập ghi chú xử lý / phản hồi cho khách..."
                        className="w-full px-3 py-2 rounded-xl border border-amber-300 bg-white text-xs outline-none"
                      />

                      <div className="grid grid-cols-1 gap-1.5">
                        <button
                          type="button"
                          onClick={() =>
                            onResolveDeliveryIssue?.(order.id, order.orderCode, 'CONTINUE_SHIPPING', adminResolveNote)
                          }
                          className="py-2 px-3 rounded-xl bg-sky-600 hover:bg-sky-700 text-white font-bold text-[11px] transition-colors cursor-pointer"
                        >
                          🚚 Gia Hạn & Tiếp Tục Giao (Reset 7 ngày)
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            onResolveDeliveryIssue?.(order.id, order.orderCode, 'CONFIRM_DELIVERED', adminResolveNote)
                          }
                          className="py-2 px-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-[11px] transition-colors cursor-pointer"
                        >
                          ✅ Đã Đối Soát: Khách Đã Nhận Được Sách
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            if (!window.confirm('Xác nhận đơn hàng thất lạc / giao thất bại? Hệ thống sẽ HỦY ĐƠN, hoàn kho và hoàn tiền (nếu đã thanh toán).')) return;
                            onResolveDeliveryIssue?.(order.id, order.orderCode, 'CANCEL_REFUND', adminResolveNote);
                          }}
                          className="py-2 px-3 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-bold text-[11px] transition-colors cursor-pointer"
                        >
                          ❌ Giao Thất Bại / Thất Lạc (Hủy & Hoàn Tiền/Kho)
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              </div>

              {/* 2. Thông tin khách hàng & Địa chỉ nhận hàng */}
              <div className="p-5 rounded-2xl border border-slate-200/90 shadow-2xs bg-white space-y-3 text-xs">
                <div className="flex items-center gap-2 pb-2 border-b border-slate-100">
                  <User className="w-4 h-4 text-sky-600" />
                  <h3 className="font-bold uppercase tracking-wider text-slate-800">
                    Người Nhận & Địa Chỉ Giao Hàng
                  </h3>
                </div>

                <div className="space-y-2">
                  <p className="font-black text-slate-900 text-sm">{order.recipientName}</p>
                  
                  <div className="flex items-center gap-2 text-slate-600">
                    <Phone className="w-3.5 h-3.5 text-slate-400" />
                    <span>{order.recipientPhone}</span>
                  </div>

                  {order.customerEmail && (
                    <div className="flex items-center gap-2 text-slate-600">
                      <Mail className="w-3.5 h-3.5 text-slate-400" />
                      <span>{order.customerEmail}</span>
                    </div>
                  )}

                  <div className="flex items-start gap-2 text-slate-600 pt-1">
                    <MapPin className="w-3.5 h-3.5 text-rose-500 mt-0.5 flex-shrink-0" />
                    <span className="leading-relaxed">{order.shippingAddress}</span>
                  </div>
                </div>

                {order.customerNotes && (
                  <div className="p-3 rounded-xl bg-amber-50/70 border border-amber-200/60 text-amber-900 text-[11px]">
                    <strong>Ghi chú của khách:</strong> {order.customerNotes}
                  </div>
                )}

                {order.cancelledReason && (
                  <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-[11px]">
                    <strong>Lý do hủy đơn:</strong> {order.cancelledReason}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* ========================================================= */}
        {/* FOOTER MODAL */}
        {/* ========================================================= */}
        <div className="px-6 py-3.5 border-t border-slate-100 bg-slate-50/70 flex items-center justify-between print:hidden">
          <span className="text-xs text-slate-400">
            Cập nhật lần cuối: {order.updatedAt}
          </span>
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-bold text-slate-600 hover:bg-slate-100 transition-colors cursor-pointer"
          >
            Đóng Cửa Sổ
          </button>
        </div>
      </div>
    </div>
  );
}
