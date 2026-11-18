import React, { useState, useEffect, useCallback } from 'react';
import { useParams, Link } from 'react-router-dom';
import {
  ArrowLeft,
  MapPin,
  Package,
  CreditCard,
  Truck,
  CheckCircle2,
  Clock,
  Star,
  MessageSquare,
  X,
  Check,
  Printer,
  Loader2,
  AlertCircle,
  AlertTriangle
} from 'lucide-react';

import WriteReviewModal from '../../components/common/WriteReviewModal';
import CancelOrderModal from '../../components/common/CancelOrderModal';
import DeliveryIssueModal from '../../components/common/DeliveryIssueModal';
import orderService from '../../services/orderService';

export default function OrderDetailPage() {
  const { orderCode } = useParams();

  // State cho Modal Viết đánh giá, Hủy đơn & Báo chưa nhận hàng
  const [reviewModalBook, setReviewModalBook] = useState(null);
  const [reviewedBooks, setReviewedBooks] = useState({});
  const [isCancelModalOpen, setIsCancelModalOpen] = useState(false);
  const [isIssueModalOpen, setIsIssueModalOpen] = useState(false);
  const [order, setOrder] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');

  const loadOrderDetail = useCallback(async () => {
    if (!orderCode) return;
    setIsLoading(true);
    setErrorMsg('');
    try {
      const res = await orderService.getOrderDetail(orderCode);
      const data = res?.data || res;
      if (data) {
        const rawStatus = (data.order_status || data.orderStatus || 'pending').toLowerCase();
        const createdAt = data.created_at || data.createdAt || '';
        const updatedAt = data.updated_at || data.updatedAt || createdAt;
        const statusOrder = ['pending', 'confirmed', 'processing', 'shipping', 'completed'];
        const currentIdx = statusOrder.indexOf(rawStatus);

        const timeline =
          rawStatus === 'cancelled'
            ? [
                { step: 1, title: 'Đặt hàng thành công', time: createdAt, done: true },
                { step: 2, title: 'Đã hủy đơn hàng', time: updatedAt, done: true },
              ]
            : [
                { step: 1, title: 'Đặt hàng thành công', time: createdAt, done: currentIdx >= 0 },
                {
                  step: 2,
                  title: 'Đã xác nhận đơn',
                  time: currentIdx >= 1 ? updatedAt : 'Đang chờ',
                  done: currentIdx >= 1,
                },
                {
                  step: 3,
                  title: 'Đang vận chuyển',
                  time: currentIdx >= 3 ? updatedAt : 'Đang chờ',
                  done: currentIdx >= 3,
                },
                {
                  step: 4,
                  title: 'Giao hàng thành công',
                  time: currentIdx >= 4 ? updatedAt : 'Dự kiến',
                  done: currentIdx >= 4,
                },
              ];

        setOrder({
          id: data.id,
          orderCode: data.order_code || data.orderCode || orderCode,
          createdAt,
          updatedAt,
          orderStatus: rawStatus,
          paymentMethod: (data.payment_method || data.paymentMethod || 'cod').toLowerCase(),
          paymentStatus: (data.payment_status || data.paymentStatus || 'unpaid').toLowerCase(),
          recipientName: data.recipient_name || data.recipientName || '',
          recipientPhone: data.recipient_phone || data.recipientPhone || '',
          shippingAddress: data.shipping_address || data.shippingAddress || '',
          customerNotes: data.customer_notes || data.customerNotes || data.notes || '',
          cancelledReason: data.cancelled_reason || data.cancelledReason || '',
          deliveryIssueReported: Boolean(data.delivery_issue_reported ?? data.deliveryIssueReported),
          deliveryIssueReason: data.delivery_issue_reason || data.deliveryIssueReason || '',
          adminDeliveryNote: data.admin_delivery_note || data.adminDeliveryNote || '',
          subtotal: Number(data.subtotal ?? data.total_amount ?? data.totalAmount ?? 0),
          shippingFee: Number(data.shipping_fee ?? data.shippingFee ?? 0),
          discountAmount: Number(data.discount_amount ?? data.discountAmount ?? 0),
          totalAmount: Number(data.total_amount ?? data.totalAmount ?? 0),
          timeline,
          items: (data.items || []).map((it) => {
            const price = Number(it.price || it.unitPrice || 0);
            const quantity = Number(it.quantity || 1);
            const img =
              it.thumbnail_url ||
              it.thumbnailUrl ||
              it.bookImage ||
              it.imageUrl ||
              'https://placehold.co/120x160/eff6ff/2563eb?text=Book';
            return {
              id: it.id || it.book_id || it.bookId,
              bookId: it.book_id || it.bookId || it.id,
              bookTitle: it.book_title || it.bookTitle || 'Sách',
              slug: it.book_slug || it.bookSlug || it.slug || '',
              sku: it.sku || '',
              price,
              quantity,
              totalPrice: Number(it.total_price ?? it.totalPrice ?? price * quantity),
              imageUrl: img,
              thumbnailUrl: img,
            };
          }),
        });
      }
    } catch (err) {
      setErrorMsg(err?.response?.data?.message || err?.message || 'Không thể tải chi tiết đơn hàng.');
    } finally {
      setIsLoading(false);
    }
  }, [orderCode]);

  useEffect(() => {
    loadOrderDetail();
  }, [loadOrderDetail]);

  const handleOpenReview = (item) => {
    setReviewModalBook(item);
  };

  if (isLoading) {
    return (
      <div className="bg-white p-12 rounded-3xl border border-slate-200/80 shadow-sm text-center space-y-3 font-sans">
        <Loader2 className="w-8 h-8 text-sky-600 animate-spin mx-auto" />
        <p className="text-xs font-semibold text-slate-500">Đang tải thông tin đơn hàng...</p>
      </div>
    );
  }

  if (errorMsg || !order) {
    return (
      <div className="bg-white p-12 rounded-3xl border border-slate-200/80 shadow-sm text-center space-y-4 font-sans">
        <AlertCircle className="w-10 h-10 text-rose-500 mx-auto" />
        <p className="text-xs font-semibold text-rose-600">
          {errorMsg || 'Không tìm thấy đơn hàng này.'}
        </p>
        <Link
          to="/account/orders"
          className="inline-flex items-center gap-1.5 text-xs font-bold text-sky-600 hover:underline"
        >
          <ArrowLeft className="w-3.5 h-3.5" /> Quay lại danh sách đơn hàng
        </Link>
      </div>
    );
  }

  return (
    <div className="bg-white p-6 sm:p-8 rounded-3xl border border-slate-200/80 shadow-sm space-y-6 font-sans">
      {/* Header & Back link */}
      <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-slate-100">
        <div className="space-y-1">
          <Link
            to="/account/orders"
            className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-500 hover:text-sky-600 transition-colors mb-1"
          >
            <ArrowLeft className="w-3.5 h-3.5" /> Quay lại danh sách đơn hàng
          </Link>
          <div className="flex items-center gap-3">
            <h1 className="text-xl sm:text-2xl font-black text-slate-900">
              Chi Tiết Đơn Hàng: <span className="font-mono text-sky-600">{order.orderCode}</span>
            </h1>
          </div>
          <p className="text-xs text-slate-400">Ngày đặt hàng: {order.createdAt}</p>
        </div>

        <div className="flex items-center gap-2">
          {order.orderStatus === 'pending' && (
            <button
              onClick={() => setIsCancelModalOpen(true)}
              className="px-3.5 py-2 rounded-xl border border-rose-200 text-rose-600 hover:bg-rose-50 text-xs font-bold transition-colors cursor-pointer"
            >
              Hủy đơn hàng
            </button>
          )}
          <button
            onClick={() => window.print()}
            className="px-3.5 py-2 rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-50 text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer"
          >
            <Printer className="w-4 h-4" />
            <span>In hóa đơn</span>
          </button>
        </div>
      </div>

      {/* TIMELINE TRẠNG THÁI VẬN CHUYỂN (STEPPER) */}
      <div className="p-6 rounded-2xl bg-slate-50 border border-slate-200/60">
        <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wider mb-6">
          Tiến Trình Giao Hàng
        </h3>

        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 relative">
          {order.timeline.map((item, idx) => (
            <div key={item.step} className="flex flex-col items-center text-center relative z-10">
              <div
                className={`w-10 h-10 rounded-full flex items-center justify-center font-bold text-sm shadow-sm transition-all mb-2 ${
                  item.done
                    ? 'bg-sky-600 text-white shadow-sky-600/25 ring-4 ring-sky-100'
                    : 'bg-white border-2 border-slate-200 text-slate-400'
                }`}
              >
                {item.done ? <Check className="w-5 h-5" /> : item.step}
              </div>
              <h4 className="text-xs font-bold text-slate-800">{item.title}</h4>
              <p className="text-[10px] text-slate-400 mt-0.5">{item.time}</p>
            </div>
          ))}
        </div>
      </div>

      {/* KHỐI XÁC NHẬN ĐÃ NHẬN HÀNG HOẶC BÁO CHƯA NHẬN ĐƯỢC HÀNG KHI ĐƠN ĐANG GIAO */}
      {order.orderStatus === 'shipping' && (
        <div className="p-5 rounded-2xl border-2 border-sky-200 bg-sky-50/40 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="space-y-1">
              <h3 className="text-sm font-black text-slate-900 flex items-center gap-2">
                <Truck className="w-4 h-4 text-sky-600" />
                Xác Nhận Tình Trạng Giao Hàng
              </h3>
              <p className="text-xs text-slate-600">
                Vui lòng bấm <strong>"Đã nhận được hàng"</strong> sau khi kiểm tra sách. Nếu bạn không thao tác, đơn hàng sẽ tự động chuyển sang Hoàn thành sau <strong>7 ngày</strong>.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={async () => {
                  if (!window.confirm(`Xác nhận bạn đã nhận được đầy đủ sách của đơn hàng ${order.orderCode}?`)) return;
                  try {
                    await orderService.confirmReceived(order.id || order.orderCode);
                    alert(`Cảm ơn bạn! Đơn hàng ${order.orderCode} đã chuyển sang trạng thái Hoàn thành.`);
                    await loadOrderDetail();
                  } catch (err) {
                    alert('Lỗi xác nhận nhận hàng: ' + (err?.response?.data?.message || err?.message));
                  }
                }}
                className="px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold flex items-center gap-1.5 shadow-sm transition-colors cursor-pointer"
              >
                <CheckCircle2 className="w-4 h-4" />
                <span>Đã nhận được hàng</span>
              </button>

              {!order.deliveryIssueReported && (
                <button
                  type="button"
                  onClick={() => setIsIssueModalOpen(true)}
                  className="px-4 py-2.5 rounded-xl border border-amber-300 bg-amber-50 hover:bg-amber-100 text-amber-800 text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer"
                >
                  <AlertTriangle className="w-4 h-4 text-amber-600" />
                  <span>Chưa nhận được hàng</span>
                </button>
              )}
            </div>
          </div>

          {order.deliveryIssueReported && (
            <div className="p-3.5 rounded-xl bg-amber-100/80 border border-amber-300 text-xs text-amber-900 flex items-start gap-2">
              <AlertTriangle className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
              <div>
                <p className="font-bold">Bạn đã gửi thông báo Chưa nhận được hàng (Tạm dừng tự động hoàn tất 7 ngày)</p>
                <p className="text-[11px] mt-0.5">Nội dung phản hồi: {order.deliveryIssueReason}</p>
              </div>
            </div>
          )}

          {order.adminDeliveryNote && (
            <div className="p-3.5 rounded-xl bg-white border border-sky-200 text-xs text-sky-900">
              <strong>Phản hồi từ BookStore:</strong> {order.adminDeliveryNote}
            </div>
          )}
        </div>
      )}

      {/* THÔNG TIN NHẬN HÀNG VÀ THANH TOÁN */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 text-xs">
        {/* Địa chỉ giao hàng */}
        <div className="p-5 rounded-2xl border border-slate-200/80 space-y-2">
          <h3 className="font-bold text-slate-900 flex items-center gap-1.5 pb-2 border-b border-slate-100">
            <MapPin className="w-4 h-4 text-sky-600" /> Địa Chỉ Nhận Hàng
          </h3>
          <p className="font-bold text-slate-900">
            {order.recipientName} ({order.recipientPhone})
          </p>
          <p className="text-slate-600 leading-relaxed">{order.shippingAddress}</p>
        </div>

        {/* Thanh toán & Vận chuyển */}
        <div className="p-5 rounded-2xl border border-slate-200/80 space-y-2">
          <h3 className="font-bold text-slate-900 flex items-center gap-1.5 pb-2 border-b border-slate-100">
            <CreditCard className="w-4 h-4 text-sky-600" /> Thanh Toán & Vận Chuyển
          </h3>
          <p className="text-slate-600">
            Phương thức thanh toán: <strong className="text-slate-900 uppercase">{order.paymentMethod}</strong>
          </p>
          <p className="text-slate-600">
            Tình trạng:{' '}
            <strong className={order.paymentStatus === 'paid' ? 'text-emerald-600' : 'text-amber-600'}>
              {order.paymentStatus === 'paid' ? 'Đã thanh toán' : 'Chưa thanh toán'}
            </strong>
          </p>
          <p className="text-slate-600">
            Vận chuyển:{' '}
            <strong>
              {order.shippingFee === 0
                ? 'Giao hàng tiêu chuẩn (Miễn phí)'
                : `Giao hàng tiêu chuẩn (${order.shippingFee.toLocaleString('vi-VN')} đ)`}
            </strong>
          </p>
        </div>
      </div>

      {/* DANH SÁCH CÁC SẢN PHẨM TRONG ĐƠN + NÚT VIẾT ĐÁNH GIÁ */}
      <div className="space-y-4">
        <h3 className="text-sm font-bold text-slate-900 pb-2 border-b border-slate-100">
          Danh Sách Cuốn Sách ({order.items.length})
        </h3>

        <div className="divide-y divide-slate-100">
          {order.items.map((item) => (
            <div key={item.id} className="py-4 first:pt-0 flex items-center justify-between gap-4 text-xs">
              <div className="flex items-center gap-3.5 min-w-0">
                <Link to={item.slug ? `/books/${item.slug}` : `/search?q=${encodeURIComponent(item.bookTitle)}`}>
                  <img
                    src={item.imageUrl}
                    alt={item.bookTitle}
                    className="w-14 aspect-[3/4] object-cover rounded-xl bg-slate-100 flex-shrink-0 border border-slate-100"
                  />
                </Link>
                <div className="min-w-0 space-y-1">
                  <Link
                    to={item.slug ? `/books/${item.slug}` : `/search?q=${encodeURIComponent(item.bookTitle)}`}
                    className="font-bold text-slate-800 hover:text-sky-600 truncate block text-sm"
                  >
                    {item.bookTitle}
                  </Link>
                  {item.sku && <p className="text-slate-400">SKU: {item.sku}</p>}
                  <p className="text-slate-600">
                    {item.quantity} x {item.price.toLocaleString('vi-VN')} đ
                  </p>
                </div>
              </div>

              <div className="text-right flex flex-col items-end gap-2">
                <span className="text-sm font-black text-slate-900">
                  {item.totalPrice.toLocaleString('vi-VN')} đ
                </span>

                {/* Nút Viết đánh giá cho sản phẩm đã giao */}
                {order.orderStatus === 'completed' && (
                  reviewedBooks[item.bookId || item.id] ? (
                    <span className="text-[11px] text-emerald-600 font-bold flex items-center gap-1">
                      <Check className="w-3 h-3" /> Đã đánh giá
                    </span>
                  ) : (
                    <button
                      type="button"
                      onClick={() => handleOpenReview(item)}
                      className="px-3 py-1.5 bg-amber-50 hover:bg-amber-100 text-amber-800 rounded-lg text-xs font-bold transition-colors flex items-center gap-1 cursor-pointer border border-amber-200"
                    >
                      <Star className="w-3.5 h-3.5 fill-current text-amber-500" />
                      <span>Viết đánh giá</span>
                    </button>
                  )
                )}
              </div>
            </div>
          ))}
        </div>

        {/* Bảng hạch toán tiền */}
        <div className="pt-4 border-t border-slate-100 space-y-2 text-xs max-w-xs ml-auto">
          <div className="flex justify-between text-slate-500">
            <span>Tiền hàng:</span>
            <span className="font-semibold text-slate-800">
              {order.subtotal.toLocaleString('vi-VN')} đ
            </span>
          </div>
          <div className="flex justify-between text-slate-500">
            <span>Phí giao hàng:</span>
            <span className="text-emerald-600 font-semibold">
              {order.shippingFee === 0 ? 'Miễn phí' : `${order.shippingFee.toLocaleString('vi-VN')} đ`}
            </span>
          </div>
          {order.discountAmount > 0 && (
            <div className="flex justify-between text-emerald-600 font-bold">
              <span>Giảm giá:</span>
              <span>-{order.discountAmount.toLocaleString('vi-VN')} đ</span>
            </div>
          )}
          <div className="flex justify-between items-baseline pt-2 border-t border-slate-100 text-sm font-bold text-slate-900">
            <span>Tổng thanh toán:</span>
            <span className="text-xl font-black text-rose-600">
              {order.totalAmount.toLocaleString('vi-VN')} đ
            </span>
          </div>
        </div>
      </div>

      {/* MODAL VIẾT ĐÁNH GIÁ TÁI SỬ DỤNG */}
      <WriteReviewModal
        isOpen={!!reviewModalBook}
        onClose={() => setReviewModalBook(null)}
        book={reviewModalBook}
        orderCode={order.orderCode}
        onSubmitSuccess={(res) => {
          setReviewedBooks((prev) => ({
            ...prev,
            [res.bookId || reviewModalBook?.bookId || reviewModalBook?.id]: true,
          }));
        }}
      />

      {/* MODAL BÁO CHƯA NHẬN ĐƯỢC HÀNG */}
      <DeliveryIssueModal
        isOpen={isIssueModalOpen}
        onClose={() => setIsIssueModalOpen(false)}
        order={order}
        onSubmitIssue={async (ord, reason) => {
          try {
            await orderService.reportDeliveryIssue(ord.id || ord.orderCode, reason);
            setIsIssueModalOpen(false);
            alert(`Đã gửi phản hồi chưa nhận được hàng cho đơn ${ord.orderCode}!`);
            await loadOrderDetail();
          } catch (err) {
            alert('Không thể gửi phản hồi: ' + (err?.response?.data?.message || err?.message));
          }
        }}
      />

      {/* MODAL HỦY ĐƠN HÀNG */}
      <CancelOrderModal
        isOpen={isCancelModalOpen}
        onClose={() => setIsCancelModalOpen(false)}
        order={order}
        onConfirmCancel={async (code, reason) => {
          try {
            await orderService.cancelOrder(order.id || order.orderCode, reason);
            setIsCancelModalOpen(false);
            alert(`Đơn hàng ${code} đã được hủy thành công!`);
            await loadOrderDetail();
          } catch (err) {
            alert('Không thể hủy đơn hàng: ' + (err?.response?.data?.message || err?.message));
          }
        }}
      />
    </div>
  );
}
