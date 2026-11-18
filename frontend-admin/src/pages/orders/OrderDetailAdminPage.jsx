import React, { useState, useEffect } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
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
  Check,
  ShieldCheck,
  Loader2
} from 'lucide-react';
import adminService from '../../services/adminService';

export default function OrderDetailPage() {
  const { orderCode } = useParams();
  const navigate = useNavigate();

  const [order, setOrder] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [selectedStatus, setSelectedStatus] = useState('pending');
  const [cancelledReason, setCancelledReason] = useState('');
  const [adminResolveNote, setAdminResolveNote] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [toastMsg, setToastMsg] = useState(null);

  const showToast = (msg) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(null), 3000);
  };

  const loadOrder = async () => {
    try {
      setIsLoading(true);
      const res = await adminService.getOrderDetail(orderCode);
      const orderData = res?.data || res;

      if (orderData) {
        const recipientName = orderData.recipient_name || orderData.recipientName || orderData.customerName || 'Khách hàng';
        const orderStatus = (orderData.order_status || orderData.orderStatus || 'pending').toLowerCase();
        const createdAt = orderData.created_at || orderData.createdAt || new Date().toISOString();
        const updatedAt = orderData.updated_at || orderData.updatedAt || createdAt;
        const totalAmount = Number(orderData.total_amount ?? orderData.totalAmount ?? 0);
        const subtotal = Number(orderData.subtotal ?? totalAmount);
        const shippingFee = Number(orderData.shipping_fee ?? orderData.shippingFee ?? 0);
        const discountAmount = Number(orderData.discount_amount ?? orderData.discountAmount ?? 0);
        const cancelledReasonVal = orderData.cancelled_reason || orderData.cancelledReason || '';

        const mapped = {
          id: orderData.id,
          orderCode: orderData.order_code || orderData.orderCode || `ORD-${orderData.id}`,
          customerName: recipientName,
          recipientName: recipientName,
          recipientPhone: orderData.recipient_phone || orderData.recipientPhone || 'Chưa cập nhật',
          customerEmail: orderData.customer_email || orderData.customerEmail || orderData.email || '',
          shippingAddress: orderData.shipping_address || orderData.shippingAddress || 'Chưa cập nhật',
          totalAmount,
          subtotal,
          shippingFee,
          discountAmount,
          couponCode: orderData.coupon_code || orderData.couponCode || null,
          paymentMethod: (orderData.payment_method || orderData.paymentMethod || 'cod').toLowerCase(),
          paymentStatus: (orderData.payment_status || orderData.paymentStatus || 'unpaid').toLowerCase(),
          orderStatus,
          customerNotes: orderData.customer_notes || orderData.customerNotes || '',
          cancelledReason: cancelledReasonVal,
          deliveryIssueReported: Boolean(orderData.delivery_issue_reported ?? orderData.deliveryIssueReported),
          deliveryIssueReason: orderData.delivery_issue_reason || orderData.deliveryIssueReason || '',
          adminDeliveryNote: orderData.admin_delivery_note || orderData.adminDeliveryNote || '',
          shippedAt: orderData.shipped_at || orderData.shippedAt || '',
          itemsCount: orderData.items ? orderData.items.length : 1,
          items: (orderData.items || []).map((it) => {
            const bookId = it.book_id || it.bookId;
            const title = it.book_title || it.bookTitle || it.title || `Sách #${bookId || it.id}`;
            const thumb = it.thumbnail_url || it.thumbnailUrl || it.thumbnail || it.bookImage || it.imageUrl || 'https://images.unsplash.com/photo-1544947950-fa07a98d237f?auto=format&fit=crop&w=150&q=80';
            const price = Number(it.price ?? it.unitPrice ?? 0);
            const quantity = Number(it.quantity ?? 1);
            const totalPrice = Number(it.total_price ?? it.totalPrice ?? it.total ?? (price * quantity));
            return {
              id: it.id || bookId,
              bookId,
              title,
              bookTitle: title,
              sku: it.sku || `SKU-${bookId || it.id}`,
              price,
              quantity,
              total: totalPrice,
              totalPrice,
              thumbnail: thumb,
              imageUrl: thumb,
            };
          }),
          transactions: (orderData.transactions || []).map((tx) => ({
            id: tx.id,
            transactionCode: tx.transaction_code || tx.transactionCode,
            createdAt: tx.created_at || tx.createdAt,
            paidAt: tx.paid_at || tx.paidAt,
            gateway: tx.gateway,
            amount: Number(tx.amount || 0),
            status: tx.status,
            responsePayload: tx.response_payload || tx.responsePayload,
          })),
          createdAt,
          updatedAt,
          statusLogs: orderData.statusLogs || [
            {
              status: orderStatus,
              note: 'Đơn hàng được lưu trên cơ sở dữ liệu',
              createdAt,
            }
          ],
        };
        setOrder(mapped);
        setSelectedStatus(orderStatus);
        setCancelledReason(cancelledReasonVal);
      }
    } catch (err) {
      console.error('Lỗi khi tải chi tiết đơn hàng:', err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadOrder();
  }, [orderCode]);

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
        return <span className="px-3 py-1 rounded-full text-xs font-bold bg-slate-100">{status}</span>;
    }
  };

  const handleSaveStatus = async (e) => {
    e?.preventDefault();
    if (selectedStatus.toLowerCase() === 'cancelled' && !cancelledReason.trim()) {
      setErrorMsg('Vui lòng nhập lý do hủy đơn hàng!');
      return;
    }
    setErrorMsg('');
    try {
      await adminService.updateOrderStatus(order.id, selectedStatus.toLowerCase(), cancelledReason.trim() || null);
      showToast(`Đã cập nhật trạng thái đơn sang: "${selectedStatus.toUpperCase()}"`);
      await loadOrder();
    } catch (err) {
      setErrorMsg(err.response?.data?.message || err.message || 'Lỗi khi cập nhật trạng thái đơn hàng');
    }
  };

  const handleQuickAdvance = async (newStatus) => {
    try {
      await adminService.updateOrderStatus(order.id, newStatus.toLowerCase());
      showToast(`Đã chuyển trạng thái đơn sang: "${newStatus.toUpperCase()}"`);
      await loadOrder();
    } catch (err) {
      alert('Lỗi cập nhật trạng thái: ' + (err.response?.data?.message || err.message));
    }
  };

  const handleResolveIssue = async (action) => {
    try {
      await adminService.resolveDeliveryIssue(order.id, action, adminResolveNote.trim());
      showToast('Đã xử lý khiếu nại giao hàng thành công!');
      await loadOrder();
    } catch (err) {
      alert('Lỗi xử lý khiếu nại: ' + (err.response?.data?.message || err.message));
    }
  };

  // Cập nhật số lượng của mặt hàng trong đơn hàng trực tuyến (Theo yêu cầu đề bài)
  const handleUpdateItemQuantity = (itemId, newQty) => {
    if (order.orderStatus === 'completed' || order.orderStatus === 'cancelled') {
      alert('Không thể chỉnh sửa số lượng mặt hàng khi đơn hàng đã hoàn thành hoặc đã bị hủy!');
      return;
    }

    const qty = parseInt(newQty, 10);
    if (isNaN(qty) || qty <= 0) {
      alert('Số lượng mặt hàng phải lớn hơn hoặc bằng 1!');
      return;
    }

    setOrder((prev) => {
      if (!prev) return null;
      const updatedItems = prev.items.map((it) => {
        if (it.id === itemId) {
          return {
            ...it,
            quantity: qty,
            totalPrice: it.price * qty,
          };
        }
        return it;
      });

      const newSubtotal = updatedItems.reduce((sum, it) => sum + it.totalPrice, 0);
      const newFinal = Math.max(0, newSubtotal + prev.shippingFee - prev.discountAmount);

      return {
        ...prev,
        items: updatedItems,
        subtotal: newSubtotal,
        totalAmount: newFinal,
        updatedAt: new Date().toISOString(),
      };
    });

    showToast(`Đã cập nhật số lượng mặt hàng thành [${qty}] cuốn!`);
  };

  if (isLoading || !order) {
    return (
      <div className="py-24 text-center space-y-3 font-sans">
        <Loader2 className="w-8 h-8 animate-spin text-sky-600 mx-auto" />
        <p className="text-xs font-bold text-slate-500">Đang tải chi tiết đơn hàng từ database...</p>
      </div>
    );
  }

  return (
    <div className="space-y-6 font-sans max-w-6xl pb-10">
      {toastMsg && (
        <div className="fixed bottom-6 right-6 z-50 bg-slate-900 text-white text-xs font-bold px-4 py-3 rounded-2xl shadow-2xl flex items-center gap-2 border border-slate-700">
          <CheckCircle2 className="w-4 h-4 text-emerald-400" />
          <span>{toastMsg}</span>
        </div>
      )}

      {/* Header bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => navigate('/admin/orders')}
            className="p-2.5 rounded-2xl bg-white border border-slate-200 text-slate-600 hover:text-sky-600 hover:bg-slate-50 transition-colors cursor-pointer shadow-2xs"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>
          <div>
            <div className="flex items-center gap-2.5">
              <h1 className="text-xl sm:text-2xl font-black text-slate-900 font-mono tracking-tight">
                {order.orderCode}
              </h1>
              {getStatusBadge(order.orderStatus)}
            </div>
            <p className="text-xs text-slate-400 mt-0.5">
              Thời gian đặt hàng: {order.createdAt}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => window.print()}
          className="px-4 py-2.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 font-bold text-xs shadow-2xs transition-all flex items-center gap-1.5 cursor-pointer self-start sm:self-auto"
        >
          <Printer className="w-4 h-4 text-slate-600" />
          <span>In Hóa Đơn Bán Hàng</span>
        </button>
      </div>

      {/* Main Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* CỘT TRÁI (7/12): SẢN PHẨM, TỔNG TIỀN, GIAO DỊCH */}
        <div className="lg:col-span-7 space-y-6">
          {/* Danh sách sách */}
          <div className="rounded-2xl border border-slate-200/90 overflow-hidden shadow-2xs bg-white">
            <div className="p-4 border-b border-slate-100 bg-slate-50/50 flex items-center justify-between">
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700">
                Chi Tiết Sản Phẩm ({order.items.length} món)
              </h3>
              <span className="text-xs text-slate-400">
                Tổng SL: {order.items.reduce((acc, it) => acc + it.quantity, 0)} cuốn
              </span>
            </div>

            <div className="divide-y divide-slate-100">
              {order.items.map((item) => (
                <div key={item.id} className="p-4 flex items-center justify-between gap-3 hover:bg-slate-50/50 transition-colors">
                  <div className="flex items-center gap-3.5 min-w-0">
                    <img
                      src={item.thumbnail}
                      alt={item.bookTitle}
                      className="w-13 h-18 object-cover rounded-xl border border-slate-200 shadow-2xs flex-shrink-0"
                      onError={(e) => {
                        e.target.src = 'https://images.unsplash.com/photo-1544947950-fa07a98d237f?auto=format&fit=crop&w=200&q=80';
                      }}
                    />
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-slate-900 truncate" title={item.bookTitle}>
                        {item.bookTitle}
                      </p>
                      <p className="text-[11px] text-slate-400 font-mono mt-0.5">
                        SKU: {item.sku}
                      </p>
                      <div className="flex items-center gap-1.5 mt-2">
                        <button
                          type="button"
                          onClick={() => handleUpdateItemQuantity(item.id, item.quantity - 1)}
                          disabled={item.quantity <= 1 || order.orderStatus === 'completed' || order.orderStatus === 'cancelled'}
                          className="w-6 h-6 rounded-md border border-slate-200 bg-white hover:bg-slate-100 disabled:opacity-30 disabled:cursor-not-allowed flex items-center justify-center font-bold text-xs cursor-pointer shadow-2xs"
                          title="Giảm số lượng"
                        >
                          -
                        </button>
                        <span className="w-9 text-center font-bold font-mono text-xs text-slate-900 bg-slate-50 py-0.5 rounded border border-slate-200">
                          {item.quantity}
                        </span>
                        <button
                          type="button"
                          onClick={() => handleUpdateItemQuantity(item.id, item.quantity + 1)}
                          disabled={order.orderStatus === 'completed' || order.orderStatus === 'cancelled'}
                          className="w-6 h-6 rounded-md border border-slate-200 bg-white hover:bg-slate-100 disabled:opacity-30 disabled:cursor-not-allowed flex items-center justify-center font-bold text-xs cursor-pointer shadow-2xs"
                          title="Tăng số lượng"
                        >
                          +
                        </button>
                        <span className="text-[11px] text-slate-400 ml-1.5 font-medium">
                          × {item.price.toLocaleString('vi-VN')} đ
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="text-right flex-shrink-0">
                    <span className="text-xs font-black text-slate-900">
                      {item.totalPrice.toLocaleString('vi-VN')} đ
                    </span>
                    <span className="block text-[10px] text-slate-400 mt-0.5">Thành tiền</span>
                  </div>
                </div>
              ))}
            </div>

            {/* Pricing breakdown */}
            <div className="p-4 bg-slate-50/70 border-t border-slate-100 space-y-2 text-xs">
              <div className="flex justify-between text-slate-600">
                <span>Tạm tính (Subtotal):</span>
                <span className="font-bold">{order.subtotal.toLocaleString('vi-VN')} đ</span>
              </div>
              <div className="flex justify-between text-slate-600">
                <span>Phí vận chuyển:</span>
                <span className="font-bold">+{order.shippingFee.toLocaleString('vi-VN')} đ</span>
              </div>
              {order.discountAmount > 0 && (
                <div className="flex justify-between text-emerald-600 font-bold">
                  <span>Mã giảm giá ({order.couponCode || 'Khuyến mãi'}):</span>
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

          {/* Lịch sử giao dịch */}
          <div className="rounded-2xl border border-slate-200/90 overflow-hidden shadow-2xs bg-white">
            <div className="p-4 border-b border-slate-100 bg-slate-50/50 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <CreditCard className="w-4 h-4 text-sky-600" />
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700">
                  Lịch Sử Giao Dịch Thanh Toán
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
                {order.transactions.map((tx) => (
                  <div key={tx.id} className="p-3.5 space-y-1.5 hover:bg-slate-50/50">
                    <div className="flex items-center justify-between">
                      <span className="font-mono font-bold text-sky-600">{tx.transactionCode}</span>
                      <span className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-emerald-100 text-emerald-800 flex items-center gap-1">
                        <CheckCircle2 className="w-3 h-3" /> Thành công
                      </span>
                    </div>
                    <div className="flex items-center justify-between text-slate-500 text-[11px]">
                      <span>
                        Cổng: <strong className="uppercase text-slate-700">{tx.gateway}</strong> • Số tiền: <strong className="text-slate-900">{tx.amount.toLocaleString('vi-VN')} đ</strong>
                      </span>
                      <span>{tx.createdAt}</span>
                    </div>
                    {tx.responsePayload && (
                      <div className="p-2 rounded-lg bg-slate-100 text-[10px] font-mono text-slate-600">
                        Response: {JSON.stringify(tx.responsePayload)}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            ) : (
              <div className="p-4 text-center text-xs text-slate-400">
                <p className="font-bold text-slate-600">
                  Phương thức: <span className="uppercase text-sky-600">{order.paymentMethod}</span>
                </p>
                <p className="text-[11px] mt-0.5">
                  Thanh toán khi nhận hàng COD hoặc chưa ghi nhận cổng online.
                </p>
              </div>
            )}
          </div>
        </div>

        {/* CỘT PHẢI (5/12): TIẾN ĐỘ & NGƯỜI NHẬN */}
        <div className="lg:col-span-5 space-y-6">
          {/* Order control box */}
          <div className="p-5 rounded-2xl border-2 border-sky-100 bg-sky-50/30 shadow-xs space-y-4">
            <div className="flex items-center gap-2 pb-2 border-b border-sky-100">
              <ShieldCheck className="w-4 h-4 text-sky-600" />
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-800">
                Hộp Điều Khiển Trạng Thái Đơn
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
                disabled={selectedStatus === 'completed'}
                className="w-full py-2.5 rounded-xl bg-sky-600 hover:bg-sky-700 disabled:opacity-40 text-white font-bold text-xs shadow-xs transition-colors cursor-pointer"
              >
                Lưu Thay Đổi
              </button>
            </form>

            <div className="pt-3 border-t border-sky-100/80 space-y-2">
              <p className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                Thao tác nhanh:
              </p>
              <div className="grid grid-cols-2 gap-2 text-xs">
                {order.orderStatus === 'pending' && (
                  <button
                    type="button"
                    onClick={() => handleQuickAdvance('confirmed')}
                    className="p-2 rounded-xl bg-sky-100 hover:bg-sky-200 text-sky-800 font-bold text-[11px] transition-colors cursor-pointer flex items-center justify-center gap-1 col-span-2"
                  >
                    <Check className="w-3.5 h-3.5" />
                    <span>Xác Nhận Đơn Hàng</span>
                  </button>
                )}
                {order.orderStatus === 'confirmed' && (
                  <button
                    type="button"
                    onClick={() => handleQuickAdvance('processing')}
                    className="p-2 rounded-xl bg-purple-100 hover:bg-purple-200 text-purple-800 font-bold text-[11px] transition-colors cursor-pointer flex items-center justify-center gap-1 col-span-2"
                  >
                    <Package className="w-3.5 h-3.5" />
                    <span>Bắt Đầu Đóng Gói</span>
                  </button>
                )}
                {order.orderStatus === 'processing' && (
                  <button
                    type="button"
                    onClick={() => handleQuickAdvance('shipping')}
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
                      onClick={() => handleResolveIssue('CONTINUE_SHIPPING')}
                      className="py-2 px-3 rounded-xl bg-sky-600 hover:bg-sky-700 text-white font-bold text-[11px] transition-colors cursor-pointer"
                    >
                      🚚 Gia Hạn & Tiếp Tục Giao (Reset 7 ngày)
                    </button>
                    <button
                      type="button"
                      onClick={() => handleResolveIssue('CONFIRM_DELIVERED')}
                      className="py-2 px-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-[11px] transition-colors cursor-pointer"
                    >
                      ✅ Đã Đối Soát: Khách Đã Nhận Được Sách
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        if (!window.confirm('Xác nhận đơn hàng thất lạc / giao thất bại? Hệ thống sẽ HỦY ĐƠN, hoàn kho và hoàn tiền (nếu đã thanh toán).')) return;
                        handleResolveIssue('CANCEL_REFUND');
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

          {/* Customer & Address */}
          <div className="p-5 rounded-2xl border border-slate-200/90 shadow-2xs bg-white space-y-3 text-xs">
            <div className="flex items-center gap-2 pb-2 border-b border-slate-100">
              <User className="w-4 h-4 text-sky-600" />
              <h3 className="font-bold uppercase tracking-wider text-slate-800">
                Thông Tin Khách Hàng & Giao Nhận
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
  );
}
