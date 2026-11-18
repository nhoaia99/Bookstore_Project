import React, { useState, useMemo, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Package,
  Search,
  ChevronRight,
  Eye,
  RotateCcw,
  Clock,
  Truck,
  CheckCircle2,
  XCircle,
  ShoppingBag,
  Loader2,
  AlertTriangle
} from 'lucide-react';
import { useCart } from '../../context/CartContext';
import CancelOrderModal from '../../components/common/CancelOrderModal';
import DeliveryIssueModal from '../../components/common/DeliveryIssueModal';
import orderService from '../../services/orderService';

export default function OrderHistoryPage() {
  const navigate = useNavigate();
  const { addToCart } = useCart();
  const [activeTab, setActiveTab] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [orders, setOrders] = useState([]);
  const [cancelModalOrder, setCancelModalOrder] = useState(null);
  const [issueModalOrder, setIssueModalOrder] = useState(null);
  const [isLoading, setIsLoading] = useState(true);

  const fetchMyOrders = async () => {
    try {
      setIsLoading(true);
      const res = await orderService.getMyOrders();
      const list = res?.content || res?.data?.content || (Array.isArray(res) ? res : []);
      setOrders(
        list.map((o) => {
          const orderCode = o.order_code || o.orderCode || 'ORD-' + o.id;
          const status = (o.order_status || o.orderStatus || 'pending').toLowerCase();
          const paymentStatus = (o.payment_status || o.paymentStatus || 'unpaid').toLowerCase();
          const paymentMethod = (o.payment_method || o.paymentMethod || 'cod').toLowerCase();
          const totalAmount = Number(o.total_amount ?? o.totalAmount ?? 0);
          const totalItems = Number(o.total_items ?? o.totalItems ?? 1);
          const createdAt = o.created_at || o.createdAt || '';
          const deliveryIssueReported = Boolean(o.delivery_issue_reported ?? o.deliveryIssueReported);
          const deliveryIssueReason = o.delivery_issue_reason || o.deliveryIssueReason || '';
          const adminDeliveryNote = o.admin_delivery_note || o.adminDeliveryNote || '';

          return {
            id: o.id,
            orderCode,
            status,
            orderStatus: status,
            paymentStatus,
            paymentMethod,
            totalAmount,
            totalItems,
            createdAt,
            deliveryIssueReported,
            deliveryIssueReason,
            adminDeliveryNote,
            items:
              o.items && o.items.length > 0
                ? o.items.map((it) => ({
                    id: it.book_id || it.bookId || it.id,
                    bookId: it.book_id || it.bookId || it.id,
                    title: it.book_title || it.bookTitle || it.title || `Sách #${it.book_id || it.bookId || it.id}`,
                    price: Number(it.price || it.unitPrice || 0),
                    quantity: Number(it.quantity || 1),
                    imageUrl:
                      it.thumbnail_url ||
                      it.thumbnailUrl ||
                      it.bookImage ||
                      it.imageUrl ||
                      'https://placehold.co/120x160/eff6ff/2563eb?text=Book',
                  }))
                : [
                    {
                      id: o.id,
                      title: `Đơn hàng #${orderCode} (${totalItems} sản phẩm)`,
                      price: totalAmount,
                      quantity: 1,
                      imageUrl: 'https://placehold.co/120x160/eff6ff/2563eb?text=Book',
                    },
                  ],
          };
        })
      );
    } catch (err) {
      console.warn('[OrderHistoryPage] Lỗi lấy đơn hàng từ API:', err.message);
      setOrders([]);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchMyOrders();
  }, []);

  // Lọc theo Tab và Từ khóa
  const filteredOrders = useMemo(() => {
    return orders.filter((order) => {
      const matchTab = activeTab === 'all' || order.orderStatus === activeTab;
      const matchQuery =
        !searchQuery.trim() ||
        order.orderCode.toLowerCase().includes(searchQuery.toLowerCase().trim()) ||
        (order.items && order.items.some((i) => i.title.toLowerCase().includes(searchQuery.toLowerCase().trim())));
      return matchTab && matchQuery;
    });
  }, [orders, activeTab, searchQuery]);

  const getStatusBadge = (status) => {
    switch (status) {
      case 'completed':
        return (
          <span className="px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700 text-[11px] font-bold flex items-center gap-1">
            <CheckCircle2 className="w-3.5 h-3.5" /> Giao hàng thành công
          </span>
        );
      case 'shipping':
        return (
          <span className="px-2.5 py-1 rounded-full bg-sky-50 text-sky-700 text-[11px] font-bold flex items-center gap-1">
            <Truck className="w-3.5 h-3.5" /> Đang vận chuyển
          </span>
        );
      case 'processing':
        return (
          <span className="px-2.5 py-1 rounded-full bg-indigo-50 text-indigo-700 text-[11px] font-bold flex items-center gap-1">
            <Package className="w-3.5 h-3.5" /> Đang đóng gói
          </span>
        );
      case 'confirmed':
        return (
          <span className="px-2.5 py-1 rounded-full bg-blue-50 text-blue-700 text-[11px] font-bold flex items-center gap-1">
            <CheckCircle2 className="w-3.5 h-3.5" /> Đã xác nhận
          </span>
        );
      case 'pending':
        return (
          <span className="px-2.5 py-1 rounded-full bg-amber-50 text-amber-700 text-[11px] font-bold flex items-center gap-1">
            <Clock className="w-3.5 h-3.5" /> Chờ xử lý
          </span>
        );
      case 'cancelled':
        return (
          <span className="px-2.5 py-1 rounded-full bg-rose-50 text-rose-700 text-[11px] font-bold flex items-center gap-1">
            <XCircle className="w-3.5 h-3.5" /> Đã hủy
          </span>
        );
      default:
        return null;
    }
  };

  const handleReorder = async (order) => {
    try {
      const detail = await orderService.getOrderDetail(order.id || order.orderCode);
      const data = detail?.data || detail;
      const realItems = data?.items || order.items || [];
      realItems.forEach((it) => {
        addToCart(
          {
            id: it.book_id || it.bookId || it.id,
            title: it.book_title || it.bookTitle || it.title || 'Sách',
            salePrice: Number(it.price || it.unitPrice || 0),
            imageUrl:
              it.thumbnail_url ||
              it.thumbnailUrl ||
              it.bookImage ||
              it.imageUrl ||
              'https://placehold.co/120x160/eff6ff/2563eb?text=Book',
            slug: it.book_slug || it.bookSlug || it.slug || '',
          },
          Number(it.quantity || 1)
        );
      });
      navigate('/cart');
    } catch {
      order.items.forEach((item) => {
        addToCart(
          {
            id: item.id,
            title: item.title,
            salePrice: item.price,
            imageUrl: item.imageUrl,
          },
          item.quantity
        );
      });
      navigate('/cart');
    }
  };

  return (
    <div className="bg-white p-6 sm:p-8 rounded-3xl border border-slate-200/80 shadow-sm space-y-6 font-sans">
      {/* Header & Thanh tìm kiếm đơn hàng */}
      <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-slate-100">
        <div>
          <h1 className="text-xl sm:text-2xl font-black text-slate-900">
            Đơn Hàng Của Tôi
          </h1>
          <p className="text-xs text-slate-500">
            Theo dõi tiến trình vận chuyển và lịch sử mua sắm của bạn
          </p>
        </div>

        <div className="relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Tìm theo mã đơn hoặc tên sách..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-9 pr-3 py-2 text-xs border border-slate-200 rounded-xl focus:border-sky-500 outline-none w-64"
          />
        </div>
      </div>

      {/* Tabs lọc theo trạng thái đơn hàng (Khớp enum DB) */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1 text-xs font-bold border-b border-slate-100 scrollbar-none">
        {[
          { key: 'all', label: 'Tất cả đơn' },
          { key: 'pending', label: 'Chờ xử lý' },
          { key: 'confirmed', label: 'Đã xác nhận' },
          { key: 'processing', label: 'Đang đóng gói' },
          { key: 'shipping', label: 'Đang vận chuyển' },
          { key: 'completed', label: 'Đã hoàn thành' },
          { key: 'cancelled', label: 'Đã hủy' },
        ].map((tab) => (
          <button
            key={tab.key}
            type="button"
            onClick={() => setActiveTab(tab.key)}
            className={`px-4 py-2.5 rounded-xl transition-all cursor-pointer whitespace-nowrap ${
              activeTab === tab.key
                ? 'bg-sky-600 text-white shadow-sm'
                : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Danh sách thẻ đơn hàng */}
      {filteredOrders.length > 0 ? (
        <div className="space-y-4">
          {filteredOrders.map((order) => (
            <div
              key={order.id}
              className="p-5 rounded-2xl border border-slate-200/80 hover:border-sky-300 hover:shadow-md transition-all space-y-4"
            >
              {/* Header của thẻ đơn hàng */}
              <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-100 text-xs">
                <div className="flex items-center gap-2">
                  <Package className="w-4 h-4 text-sky-600" />
                  <span className="font-mono font-black text-slate-900">{order.orderCode}</span>
                  <span className="text-slate-300">•</span>
                  <span className="text-slate-400">{order.createdAt}</span>
                </div>
                {getStatusBadge(order.orderStatus)}
              </div>

              {/* Danh sách các cuốn sách trong đơn */}
              <div className="space-y-3">
                {order.items.map((item) => (
                  <div key={item.id} className="flex items-center justify-between gap-4 text-xs">
                    <div className="flex items-center gap-3 min-w-0">
                      <img
                        src={item.imageUrl}
                        alt={item.title}
                        className="w-12 aspect-[3/4] object-cover rounded-lg bg-slate-100 flex-shrink-0"
                      />
                      <div className="min-w-0">
                        <h4 className="font-bold text-slate-800 truncate">{item.title}</h4>
                        <p className="text-slate-400">
                          Số lượng: {item.quantity} x {item.price.toLocaleString('vi-VN')} đ
                        </p>
                      </div>
                    </div>
                    <span className="font-bold text-slate-900 flex-shrink-0">
                      {(item.price * item.quantity).toLocaleString('vi-VN')} đ
                    </span>
                  </div>
                ))}
              </div>

              {/* Thông báo khiếu nại giao hàng hoặc phản hồi từ Shop */}
              {order.orderStatus === 'shipping' && order.deliveryIssueReported && (
                <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-900 flex items-start gap-2">
                  <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                  <div>
                    <p className="font-bold">Đang chờ Shop kiểm tra khiếu nại giao hàng (Đã tạm dừng tự hoàn tất 7 ngày)</p>
                    <p className="text-[11px] text-amber-700 mt-0.5">Lý do đã gửi: {order.deliveryIssueReason}</p>
                  </div>
                </div>
              )}

              {order.adminDeliveryNote && (
                <div className="p-3 rounded-xl bg-sky-50 border border-sky-200 text-xs text-sky-900">
                  <strong>Phản hồi từ BookStore:</strong> {order.adminDeliveryNote}
                </div>
              )}

              {/* Footer của thẻ đơn hàng: Tổng tiền & Nút thao tác */}
              <div className="pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3 text-xs">
                <div>
                  <span className="text-slate-400">Phương thức: </span>
                  <strong className="text-slate-700 uppercase">{order.paymentMethod}</strong>
                  <span className="text-slate-400 ml-2">({order.paymentStatus === 'paid' ? 'Đã thanh toán' : 'Chưa thanh toán'})</span>
                </div>

                <div className="flex flex-wrap items-center gap-2.5">
                  <div className="text-right mr-2">
                    <span className="text-[11px] text-slate-400 block">Tổng tiền:</span>
                    <span className="text-base font-black text-rose-600">
                      {order.totalAmount.toLocaleString('vi-VN')} đ
                    </span>
                  </div>

                  {order.orderStatus === 'pending' && (
                    <button
                      type="button"
                      onClick={() => setCancelModalOrder(order)}
                      className="px-3.5 py-2 rounded-xl border border-rose-200 text-rose-600 hover:bg-rose-50 font-bold transition-colors cursor-pointer"
                    >
                      Hủy đơn
                    </button>
                  )}

                  {order.orderStatus === 'shipping' && (
                    <>
                      <button
                        type="button"
                        onClick={async () => {
                          if (!window.confirm(`Xác nhận bạn đã nhận được đầy đủ sách của đơn hàng ${order.orderCode}?`)) return;
                          try {
                            await orderService.confirmReceived(order.id || order.orderCode);
                            alert(`Cảm ơn bạn! Đơn hàng ${order.orderCode} đã chuyển sang trạng thái Hoàn thành.`);
                            await fetchMyOrders();
                          } catch (err) {
                            alert('Lỗi xác nhận nhận hàng: ' + (err.response?.data?.message || err.message));
                          }
                        }}
                        className="px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold transition-colors flex items-center gap-1.5 shadow-xs cursor-pointer"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        <span>Đã nhận được hàng</span>
                      </button>

                      {!order.deliveryIssueReported && (
                        <button
                          type="button"
                          onClick={() => setIssueModalOrder(order)}
                          className="px-3.5 py-2 rounded-xl border border-amber-300 bg-amber-50 hover:bg-amber-100 text-amber-800 font-bold transition-colors flex items-center gap-1.5 cursor-pointer"
                        >
                          <AlertTriangle className="w-3.5 h-3.5 text-amber-600" />
                          <span>Chưa nhận được hàng</span>
                        </button>
                      )}
                    </>
                  )}

                  <Link
                    to={`/account/orders/${order.orderCode}`}
                    className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold transition-colors flex items-center gap-1.5"
                  >
                    <Eye className="w-3.5 h-3.5" />
                    <span>Chi tiết</span>
                  </Link>

                  <button
                    type="button"
                    onClick={() => handleReorder(order)}
                    className="px-4 py-2 rounded-xl bg-sky-50 hover:bg-sky-600 text-sky-700 hover:text-white font-bold transition-colors flex items-center gap-1.5 cursor-pointer"
                  >
                    <ShoppingBag className="w-3.5 h-3.5" />
                    <span>Mua lại</span>
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="text-center py-12 space-y-3">
          <div className="w-16 h-16 bg-slate-50 text-slate-400 rounded-2xl flex items-center justify-center mx-auto">
            <Package className="w-8 h-8" />
          </div>
          <h3 className="text-sm font-bold text-slate-800">Không tìm thấy đơn hàng nào</h3>
          <p className="text-xs text-slate-400">Bạn chưa có đơn hàng nào trong mục này</p>
        </div>
      )}

      {/* POPUP BÁO CHƯA NHẬN ĐƯỢC HÀNG */}
      <DeliveryIssueModal
        isOpen={!!issueModalOrder}
        onClose={() => setIssueModalOrder(null)}
        order={issueModalOrder}
        onSubmitIssue={async (ord, reason) => {
          try {
            await orderService.reportDeliveryIssue(ord.id || ord.orderCode, reason);
            setIssueModalOrder(null);
            alert(`Đã gửi phản hồi chưa nhận được hàng cho đơn ${ord.orderCode}. Shop sẽ kiểm tra với đơn vị vận chuyển ngay!`);
            await fetchMyOrders();
          } catch (err) {
            alert('Không thể gửi phản hồi: ' + (err.response?.data?.message || err.message));
          }
        }}
      />

      {/* POPUP HỦY ĐƠN HÀNG */}
      <CancelOrderModal
        isOpen={!!cancelModalOrder}
        onClose={() => setCancelModalOrder(null)}
        order={cancelModalOrder}
        onConfirmCancel={async (code, reason) => {
          if (cancelModalOrder?.id) {
            try {
              await orderService.cancelOrder(cancelModalOrder.id, reason);
              alert(`Đã hủy thành công đơn hàng ${code}!`);
              await fetchMyOrders();
            } catch (err) {
              alert('Lỗi khi hủy đơn hàng: ' + (err.response?.data?.message || err.message));
            }
          }
          setCancelModalOrder(null);
        }}
      />
    </div>
  );
}
