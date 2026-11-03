import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Search,
  Package,
  Truck,
  Phone,
  MapPin,
  Calendar,
  CreditCard,
  CheckCircle2,
  Clock,
  XCircle,
  AlertCircle,
  ArrowRight,
  RotateCcw,
  Printer,
  ShoppingBag,
  ExternalLink,
  ShieldCheck,
  ChevronRight
} from 'lucide-react';
import { useCart } from '../../context/CartContext';
import CancelOrderModal from '../../components/common/CancelOrderModal';
import orderService from '../../services/orderService';

export default function OrderTrackingPage() {
  const navigate = useNavigate();
  const { addToCart } = useCart();

  const [orderCode, setOrderCode] = useState('');
  const [phone, setPhone] = useState('');
  const [searchedOrder, setSearchedOrder] = useState(null);
  const [hasSearched, setHasSearched] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  // Modal Hủy đơn
  const [cancelModalOrder, setCancelModalOrder] = useState(null);

  const handleSearch = async (e) => {
    e.preventDefault();
    setErrorMsg('');
    setHasSearched(false);

    if (!orderCode.trim() || !phone.trim()) {
      setErrorMsg('Vui lòng nhập đầy đủ Mã đơn hàng và Số điện thoại.');
      return;
    }

    setIsLoading(true);
    try {
      const res = await orderService.trackOrder(orderCode.trim(), phone.trim());
      const data = res?.data || res;
      const resolvedOrderCode = data?.order_code || data?.orderCode;
      if (data && (resolvedOrderCode || data.id)) {
        const rawStatus = (data.order_status || data.orderStatus || 'PENDING').toLowerCase();
        const STATUS_TEXT_MAP = {
          pending: 'Chờ xác nhận',
          confirmed: 'Đã xác nhận',
          processing: 'Đang đóng gói',
          shipping: 'Đang giao hàng',
          completed: 'Giao hàng thành công',
          cancelled: 'Đã hủy đơn',
        };
        const createdAt = data.created_at || data.createdAt || '';
        const updatedAt = data.updated_at || data.updatedAt || createdAt;
        const statusOrder = ['pending', 'confirmed', 'processing', 'shipping', 'completed'];
        const currentIdx = statusOrder.indexOf(rawStatus);

        const timeline =
          rawStatus === 'cancelled'
            ? [
                {
                  title: 'Đặt hàng thành công',
                  time: createdAt,
                  desc: 'Đơn hàng đã được tiếp nhận trên hệ thống.',
                  done: true,
                },
                {
                  title: 'Đã hủy đơn hàng',
                  time: updatedAt,
                  desc: data.cancelled_reason || data.cancelledReason || 'Đơn hàng đã bị hủy.',
                  done: true,
                },
              ]
            : [
                {
                  title: 'Đặt hàng thành công',
                  time: createdAt,
                  desc: 'Hệ thống đã ghi nhận đơn hàng của bạn.',
                  done: currentIdx >= 0,
                },
                {
                  title: 'Xác nhận & Đóng gói',
                  time: currentIdx >= 1 ? updatedAt : 'Đang chờ',
                  desc: 'Nhà sách kiểm tra tồn kho và đóng gói kiện hàng.',
                  done: currentIdx >= 1,
                },
                {
                  title: 'Đang vận chuyển',
                  time: currentIdx >= 3 ? updatedAt : 'Đang chờ',
                  desc: 'Kiện sách đã bàn giao cho đơn vị vận chuyển.',
                  done: currentIdx >= 3,
                },
                {
                  title: 'Giao hàng thành công',
                  time: currentIdx >= 4 ? updatedAt : 'Dự kiến 2 - 3 ngày',
                  desc: 'Người nhận đã nhận sách và thanh toán.',
                  done: currentIdx >= 4,
                },
              ];

        setSearchedOrder({
          id: data.id,
          orderCode: resolvedOrderCode,
          recipientName: data.recipient_name || data.recipientName || '',
          recipientPhone: data.recipient_phone || data.recipientPhone || '',
          shippingAddress: data.shipping_address || data.shippingAddress || '',
          orderStatus: rawStatus,
          statusText: data.statusText || STATUS_TEXT_MAP[rawStatus] || rawStatus,
          paymentStatus: (data.payment_status || data.paymentStatus || 'UNPAID').toLowerCase(),
          paymentMethod: data.payment_method || data.paymentMethod || 'cod',
          carrier: data.shippingCarrier || 'Giao Hàng Nhanh (GHN)',
          shippingCarrier: data.shippingCarrier || 'Giao Hàng Nhanh (GHN)',
          trackingNumber: data.trackingNumber || `VN${data.id}8866`,
          estimatedDelivery: data.estimatedDelivery || '2 - 3 ngày tới',
          createdAt,
          updatedAt,
          subtotal: Number(data.subtotal ?? data.total_amount ?? data.totalAmount ?? 0),
          shippingFee: Number(data.shipping_fee ?? data.shippingFee ?? 0),
          discountAmount: Number(data.discount_amount ?? data.discountAmount ?? 0),
          totalAmount: Number(data.total_amount ?? data.totalAmount ?? 0),
          notes: data.customer_notes || data.customerNotes || data.notes || '',
          cancelledReason: data.cancelled_reason || data.cancelledReason || '',
          timeline,
          items: (data.items || []).map((it) => {
            const bookImage =
              it.thumbnail_url ||
              it.thumbnailUrl ||
              it.bookImage ||
              'https://placehold.co/120x160/eff6ff/2563eb?text=Book';
            const price = Number(it.price || it.unitPrice || 0);
            const quantity = Number(it.quantity || 1);
            return {
              id: it.id || it.book_id || it.bookId,
              bookId: it.book_id || it.bookId,
              bookTitle: it.book_title || it.bookTitle || 'Sách',
              slug: it.book_slug || it.bookSlug || it.slug || '',
              sku: it.sku || '',
              bookImage,
              imageUrl: bookImage,
              quantity,
              price,
              totalPrice: Number(it.total_price ?? it.totalPrice ?? price * quantity),
            };
          }),
        });
        setHasSearched(true);
      } else {
        setSearchedOrder(null);
        setErrorMsg('Không tìm thấy đơn hàng phù hợp với thông tin đã nhập.');
        setHasSearched(true);
      }
    } catch (err) {
      console.error('Lỗi khi tra cứu đơn hàng:', err);
      setSearchedOrder(null);
      setErrorMsg(err.response?.data?.message || 'Không tìm thấy đơn hàng phù hợp với mã đơn và số điện thoại đã nhập.');
      setHasSearched(true);
    } finally {
      setIsLoading(false);
    }
  };

  const handleReorder = (order) => {
    order.items.forEach((item) => {
      addToCart(
        {
          id: item.bookId || item.id,
          title: item.bookTitle,
          salePrice: item.price,
          images: [item.imageUrl],
          sku: item.sku,
        },
        item.quantity
      );
    });
    navigate('/cart');
  };

  const handleConfirmCancelOrder = async (code, reason) => {
    if (searchedOrder?.id) {
      try {
        await orderService.cancelOrder(searchedOrder.id, reason);
        setSearchedOrder({
          ...searchedOrder,
          orderStatus: 'cancelled',
          statusText: 'Đã hủy đơn',
          cancelledReason: reason,
        });
        alert(`Đã hủy thành công đơn hàng ${code}!`);
      } catch (err) {
        alert('Lỗi khi hủy đơn hàng: ' + (err.response?.data?.message || err.message));
      }
    }
  };

  return (
    <div className="max-w-4xl mx-auto px-4 py-8 font-sans space-y-8">
      {/* 1. BREADCRUMBS */}
      <nav className="flex items-center gap-2 text-xs text-slate-500">
        <Link to="/" className="hover:text-sky-600 transition-colors">
          Trang chủ
        </Link>
        <span>/</span>
        <span className="text-slate-800 font-semibold">Tra cứu đơn hàng</span>
      </nav>

      {/* 2. FORM TRA CỨU ĐƠN HÀNG */}
      <div className="bg-white rounded-3xl border border-slate-200/80 shadow-sm p-6 sm:p-10 space-y-6">
        <div className="text-center max-w-xl mx-auto space-y-2">
          <div className="w-12 h-12 bg-sky-50 text-sky-600 rounded-2xl flex items-center justify-center mx-auto shadow-xs">
            <Truck className="w-6 h-6" />
          </div>
          <h1 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight">
            Tra Cứu Tiến Độ Đơn Hàng
          </h1>
          <p className="text-xs text-slate-500 leading-relaxed">
            Nhập mã đơn hàng và số điện thoại người nhận để theo dõi lộ trình vận chuyển và thông tin chi tiết gói sách của bạn theo thời gian thực.
          </p>
        </div>

        {/* Form Tra Cứu */}
        <form onSubmit={handleSearch} className="max-w-xl mx-auto space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
            <div>
              <label className="block font-bold text-slate-700 mb-1.5">
                Mã đơn hàng *
              </label>
              <div className="relative">
                <Package className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  required
                  value={orderCode}
                  onChange={(e) => setOrderCode(e.target.value.toUpperCase())}
                  placeholder="Ví dụ: DH-20261027-01"
                  className="w-full pl-10 pr-3.5 py-3 border border-slate-200 rounded-xl font-bold font-mono tracking-wider text-slate-800 uppercase outline-none focus:border-sky-500 bg-slate-50 transition-colors"
                />
              </div>
            </div>

            <div>
              <label className="block font-bold text-slate-700 mb-1.5">
                Số điện thoại đặt hàng *
              </label>
              <div className="relative">
                <Phone className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="tel"
                  required
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="Ví dụ: 0901234567"
                  className="w-full pl-10 pr-3.5 py-3 border border-slate-200 rounded-xl font-bold text-slate-800 outline-none focus:border-sky-500 bg-slate-50 transition-colors"
                />
              </div>
            </div>
          </div>

          {errorMsg && (
            <div className="p-3 bg-rose-50 border border-rose-200 text-rose-700 rounded-xl text-xs font-semibold flex items-center gap-2">
              <AlertCircle className="w-4 h-4 flex-shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}

          <button
            type="submit"
            disabled={isLoading}
            className="w-full py-3.5 bg-sky-600 hover:bg-sky-700 text-white font-extrabold text-sm rounded-xl transition-all shadow-md shadow-sky-600/20 flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60 hover:scale-[1.01]"
          >
            {isLoading ? (
              <span className="flex items-center gap-2">
                <span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></span>
                Đang tra cứu dữ liệu...
              </span>
            ) : (
              <>
                <Search className="w-4 h-4" />
                <span>Tra Cứu Ngay</span>
              </>
            )}
          </button>
        </form>
      </div>

      {/* 3. KẾT QUẢ TRA CỨU ĐƠN HÀNG */}
      {hasSearched && searchedOrder && (
        <div className="space-y-6 animate-in fade-in duration-300">
          {/* Card trạng thái đơn */}
          <div className="bg-white rounded-3xl border border-slate-200/80 shadow-sm p-6 sm:p-8 space-y-6">
            {/* Header đơn hàng */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-4 border-b border-slate-100 gap-3">
              <div>
                <span className="text-[11px] text-slate-400 uppercase tracking-wider font-semibold">
                  Mã Đơn Hàng
                </span>
                <h2 className="text-xl font-black text-slate-900 font-mono">
                  {searchedOrder.orderCode}
                </h2>
                <span className="text-xs text-slate-500">
                  Đặt lúc: {searchedOrder.createdAt}
                </span>
              </div>

              {/* Status Badge */}
              <div className="flex items-center gap-3">
                {searchedOrder.orderStatus === 'completed' && (
                  <span className="px-3.5 py-1.5 rounded-full bg-emerald-50 text-emerald-700 text-xs font-bold border border-emerald-200 flex items-center gap-1.5">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                    {searchedOrder.statusText}
                  </span>
                )}
                {searchedOrder.orderStatus === 'shipping' && (
                  <span className="px-3.5 py-1.5 rounded-full bg-sky-50 text-sky-700 text-xs font-bold border border-sky-200 flex items-center gap-1.5">
                    <Truck className="w-4 h-4 text-sky-600 animate-pulse" />
                    {searchedOrder.statusText}
                  </span>
                )}
                {(searchedOrder.orderStatus === 'confirmed' ||
                  searchedOrder.orderStatus === 'processing') && (
                  <span className="px-3.5 py-1.5 rounded-full bg-indigo-50 text-indigo-700 text-xs font-bold border border-indigo-200 flex items-center gap-1.5">
                    <Package className="w-4 h-4 text-indigo-600" />
                    {searchedOrder.statusText}
                  </span>
                )}
                {searchedOrder.orderStatus === 'pending' && (
                  <span className="px-3.5 py-1.5 rounded-full bg-amber-50 text-amber-700 text-xs font-bold border border-amber-200 flex items-center gap-1.5">
                    <Clock className="w-4 h-4 text-amber-600" />
                    {searchedOrder.statusText}
                  </span>
                )}
                {searchedOrder.orderStatus === 'cancelled' && (
                  <span className="px-3.5 py-1.5 rounded-full bg-rose-50 text-rose-700 text-xs font-bold border border-rose-200 flex items-center gap-1.5">
                    <XCircle className="w-4 h-4 text-rose-600" />
                    {searchedOrder.statusText}
                  </span>
                )}
              </div>
            </div>

            {/* Thông tin hủy đơn nếu có */}
            {searchedOrder.orderStatus === 'cancelled' && searchedOrder.cancelledReason && (
              <div className="p-4 bg-rose-50 border border-rose-200 rounded-2xl text-xs text-rose-800 space-y-1">
                <span className="font-bold flex items-center gap-1">
                  <AlertCircle className="w-4 h-4 text-rose-600" /> Lý do hủy đơn:
                </span>
                <p className="pl-5 leading-relaxed">{searchedOrder.cancelledReason}</p>
              </div>
            )}

            {/* VẬN ĐƠN & TIMELINE VẬN CHUYỂN */}
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between text-xs gap-2">
                <span className="font-bold text-slate-800">
                  Lộ Trình Giao Hàng & Đơn Vị Vận Chuyển:
                </span>
                {searchedOrder.carrier && (
                  <span className="text-slate-600">
                    Đơn vị: <strong>{searchedOrder.carrier}</strong> | Mã vận đơn:{' '}
                    <strong className="font-mono text-sky-700">{searchedOrder.trackingNumber}</strong>
                  </span>
                )}
              </div>

              {/* Timeline Các Bước */}
              <div className="relative pl-6 sm:pl-8 space-y-6 before:absolute before:left-2.5 sm:before:left-3 before:top-2 before:bottom-2 before:w-0.5 before:bg-slate-200">
                {searchedOrder.timeline.map((step, idx) => (
                  <div key={idx} className="relative">
                    <div
                      className={`absolute -left-6 sm:-left-8 top-0.5 w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold ${
                        step.done
                          ? 'bg-emerald-600 text-white shadow-sm'
                          : 'bg-slate-200 text-slate-500'
                      }`}
                    >
                      {step.done ? <CheckCircle2 className="w-4 h-4" /> : idx + 1}
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <h4
                          className={`text-xs font-bold ${
                            step.done ? 'text-slate-900' : 'text-slate-400'
                          }`}
                        >
                          {step.title}
                        </h4>
                        <span className="text-[11px] text-slate-400 font-mono">
                          {step.time}
                        </span>
                      </div>
                      {step.desc && (
                        <p className="text-[11px] text-slate-500 mt-0.5 leading-relaxed">
                          {step.desc}
                        </p>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* THÔNG TIN NGƯỜI NHẬN & ĐỊA CHỈ */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 p-4 rounded-2xl bg-slate-50 border border-slate-100 text-xs">
              <div className="space-y-1">
                <span className="text-slate-400 block font-semibold">Thông tin người nhận</span>
                <p className="font-bold text-slate-800">{searchedOrder.recipientName}</p>
                <p className="text-slate-600">SĐT: {searchedOrder.recipientPhone}</p>
              </div>

              <div className="space-y-1">
                <span className="text-slate-400 block font-semibold">Địa chỉ giao hàng</span>
                <p className="text-slate-700 leading-relaxed">
                  {searchedOrder.shippingAddress}
                </p>
              </div>
            </div>

            {/* DANH SÁCH MÓN HÀNG */}
            <div className="space-y-3 pt-2">
              <h3 className="text-xs font-bold text-slate-800 uppercase tracking-wider">
                Sách trong kiện hàng ({searchedOrder.items.length})
              </h3>
              <div className="divide-y divide-slate-100 border border-slate-200/80 rounded-2xl overflow-hidden">
                {searchedOrder.items.map((item) => (
                  <div key={item.id} className="p-4 flex items-center justify-between gap-4">
                    <div className="flex items-center gap-3">
                      <img
                        src={item.bookImage || item.imageUrl}
                        alt={item.bookTitle}
                        className="w-12 h-16 object-cover rounded-xl border border-slate-200"
                      />
                      <div>
                        <Link
                          to={item.slug ? `/books/${item.slug}` : `/search?q=${encodeURIComponent(item.bookTitle)}`}
                          className="text-xs font-bold text-slate-800 hover:text-sky-600 transition-colors line-clamp-1"
                        >
                          {item.bookTitle}
                        </Link>
                        {item.sku && (
                          <p className="text-[11px] text-slate-400">
                            SKU: {item.sku}
                          </p>
                        )}
                        <p className="text-xs text-slate-600 font-semibold mt-1">
                          {item.price.toLocaleString('vi-VN')} đ × {item.quantity}
                        </p>
                      </div>
                    </div>
                    <span className="text-xs font-bold text-slate-900">
                      {item.totalPrice.toLocaleString('vi-VN')} đ
                    </span>
                  </div>
                ))}
              </div>
            </div>

            {/* TỔNG KẾT TIỀN ĐƠN */}
            <div className="p-4 rounded-2xl bg-slate-50 border border-slate-100 space-y-2 text-xs">
              <div className="flex justify-between text-slate-600">
                <span>Tạm tính tiền sách:</span>
                <span>{searchedOrder.subtotal.toLocaleString('vi-VN')} đ</span>
              </div>
              <div className="flex justify-between text-slate-600">
                <span>Phí vận chuyển:</span>
                <span>
                  {searchedOrder.shippingFee === 0
                    ? 'Miễn phí'
                    : `${searchedOrder.shippingFee.toLocaleString('vi-VN')} đ`}
                </span>
              </div>
              {searchedOrder.discountAmount > 0 && (
                <div className="flex justify-between text-emerald-600 font-bold">
                  <span>Giảm giá:</span>
                  <span>-{searchedOrder.discountAmount.toLocaleString('vi-VN')} đ</span>
                </div>
              )}
              <div className="pt-2 border-t border-slate-200 flex justify-between items-baseline">
                <span className="font-bold text-slate-900 text-sm">Tổng cộng thanh toán:</span>
                <span className="text-xl font-black text-rose-600">
                  {searchedOrder.totalAmount.toLocaleString('vi-VN')} đ
                </span>
              </div>
            </div>

            {/* HÀNH ĐỘNG TIỆN ÍCH */}
            <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-slate-100">
              <button
                type="button"
                onClick={() => window.print()}
                className="px-4 py-2 text-xs font-bold text-slate-700 hover:bg-slate-100 rounded-xl transition-colors flex items-center gap-1.5 border border-slate-200 cursor-pointer"
              >
                <Printer className="w-4 h-4" />
                <span>In thông tin đơn</span>
              </button>

              <div className="flex items-center gap-3">
                {/* Nút hủy đơn nếu trạng thái là pending */}
                {searchedOrder.orderStatus === 'pending' && (
                  <button
                    type="button"
                    onClick={() => setCancelModalOrder(searchedOrder)}
                    className="px-4 py-2 text-xs font-bold text-rose-600 hover:bg-rose-50 rounded-xl transition-colors border border-rose-200 cursor-pointer"
                  >
                    Yêu cầu hủy đơn
                  </button>
                )}

                {/* Mua lại đơn */}
                <button
                  type="button"
                  onClick={() => handleReorder(searchedOrder)}
                  className="px-5 py-2.5 bg-sky-600 hover:bg-sky-700 text-white text-xs font-extrabold rounded-xl transition-all shadow-md shadow-sky-600/20 flex items-center gap-1.5 cursor-pointer hover:scale-105"
                >
                  <ShoppingBag className="w-4 h-4" />
                  <span>Mua lại đơn này</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* POPUP HỦY ĐƠN HÀNG */}
      <CancelOrderModal
        isOpen={!!cancelModalOrder}
        onClose={() => setCancelModalOrder(null)}
        order={cancelModalOrder}
        onConfirmCancel={handleConfirmCancelOrder}
      />
    </div>
  );
}
