import React, { useState, useEffect, useRef } from 'react';
import { useParams, Link } from 'react-router-dom';
import {
  CheckCircle2,
  Package,
  Home,
  Copy,
  Check,
  QrCode,
  MapPin,
  CreditCard,
  Truck,
  ArrowRight,
  Clock,
  AlertTriangle,
  XCircle,
  RotateCcw
} from 'lucide-react';
import { useCart } from '../../context/CartContext';
import { useAuth } from '../../context/AuthContext';
import orderService from '../../services/orderService';

export default function OrderSuccessPage() {
  const { orderCode } = useParams();
  const { lastOrder } = useCart();
  const { isAuthenticated, openAuthModal } = useAuth();
  const [copiedField, setCopiedField] = useState('');

  // Lấy dữ liệu đơn hàng vừa hoàn tất
  const order = lastOrder || {
    orderCode: orderCode,
    createdAt: new Date().toLocaleString('vi-VN'),
    recipientName: '',
    recipientPhone: '',
    shippingAddress: '',
    paymentMethod: 'cod',
    totalAmount: 0,
    items: [],
  };

  const [isCancelled, setIsCancelled] = useState(order.orderStatus === 'cancelled');
  const [cancelReason, setCancelReason] = useState(order.cancelledReason || '');
  const [timeLeft, setTimeLeft] = useState(600); // 10 phút đếm ngược (600 giây)
  const timerRef = useRef(null);

  useEffect(() => {
    // Chỉ đếm ngược khi đơn hàng thanh toán qua VietQR và chưa bị hủy
    if (order.paymentMethod === 'manual_bank' && !isCancelled) {
      timerRef.current = setInterval(() => {
        setTimeLeft((prev) => {
          if (prev <= 1) {
            clearInterval(timerRef.current);
            // Tự động hủy đơn hàng khi hết thời gian chờ thanh toán VietQR
            orderService
              .cancelOrder(order.id || order.orderCode, 'Tự động hủy do quá hạn thanh toán VietQR')
              .catch((err) => console.warn('Lỗi tự động hủy đơn VietQR:', err?.message));
            setIsCancelled(true);
            setCancelReason('Đã quá thời gian thanh toán VietQR (10 phút)');
            return 0;
          }
          return prev - 1;
        });
      }, 1000);

      return () => {
        if (timerRef.current) clearInterval(timerRef.current);
      };
    }
  }, [order.paymentMethod, order.id, order.orderCode, isCancelled]);

  // Hủy thủ công khi khách bấm "Hủy thanh toán VietQR"
  const handleManualCancelVietQR = async () => {
    if (window.confirm('Bạn có chắc chắn muốn hủy thanh toán VietQR cho đơn hàng này? Đơn hàng sẽ được tự động hủy.')) {
      try {
        await orderService.cancelOrder(order.id || order.orderCode, 'Khách hàng hủy thanh toán VietQR');
        if (timerRef.current) clearInterval(timerRef.current);
        setIsCancelled(true);
        setCancelReason('Khách hàng yêu cầu hủy thanh toán VietQR');
        alert(`Đã hủy thành công đơn hàng ${order.orderCode}!`);
      } catch (err) {
        alert('Lỗi khi hủy đơn hàng: ' + (err?.response?.data?.message || err?.message));
      }
    }
  };

  const formatTimer = (seconds) => {
    const m = Math.floor(seconds / 60);
    const s = seconds % 60;
    return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
  };

  const handleCopy = (text, fieldName) => {
    navigator.clipboard.writeText(text);
    setCopiedField(fieldName);
    setTimeout(() => setCopiedField(''), 2000);
  };

  if (!isAuthenticated || (!lastOrder && !orderCode)) {
    return (
      <div className="max-w-xl mx-auto px-4 py-16 text-center font-sans">
        <div className="bg-white p-8 rounded-3xl border border-slate-200/80 shadow-sm space-y-4">
          <h2 className="text-xl font-black text-slate-900">Vui Lòng Đăng Nhập</h2>
          <p className="text-xs text-slate-500">
            Bạn cần đăng nhập để xem thông tin xác nhận đơn hàng của mình.
          </p>
          <button
            type="button"
            onClick={() => openAuthModal('login')}
            className="px-6 py-3 bg-sky-600 hover:bg-sky-700 text-white rounded-xl text-xs font-extrabold cursor-pointer"
          >
            Đăng Nhập Ngay
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-3xl mx-auto px-4 py-12 font-sans space-y-8">
      {/* 1. HEADER KẾT QUẢ ĐẶT HÀNG */}
      {isCancelled ? (
        <div className="text-center space-y-3">
          <div className="w-20 h-20 bg-rose-50 text-rose-600 rounded-full flex items-center justify-center mx-auto shadow-sm animate-in zoom-in duration-300">
            <XCircle className="w-12 h-12" />
          </div>
          <span className="inline-block px-3 py-1 bg-rose-100 text-rose-800 text-xs font-black rounded-full uppercase tracking-wider">
            Đơn Hàng Đã Hủy
          </span>
          <h1 className="text-2xl sm:text-4xl font-black text-slate-900">
            Thanh Toán Không Thành Công
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 max-w-lg mx-auto leading-relaxed">
            Đơn hàng của bạn đã được hệ thống tự động hủy do thanh toán VietQR không thành công hoặc đã hết hạn chuyển khoản.
          </p>
        </div>
      ) : (
        <div className="text-center space-y-3">
          <div className="w-20 h-20 bg-emerald-50 text-emerald-600 rounded-full flex items-center justify-center mx-auto shadow-sm animate-in zoom-in duration-300">
            <CheckCircle2 className="w-12 h-12" />
          </div>
          <span className="inline-block px-3 py-1 bg-emerald-100 text-emerald-800 text-xs font-black rounded-full uppercase tracking-wider">
            Đặt Hàng Thành Công
          </span>
          <h1 className="text-2xl sm:text-4xl font-black text-slate-900">
            Cảm Ơn Bạn Đã Mua Sách!
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 max-w-lg mx-auto leading-relaxed">
            Đơn hàng của bạn đã được ghi nhận trên hệ thống BookStore. Vui lòng hoàn tất thanh toán để chúng tôi tiến hành đóng gói và giao sách.
          </p>
        </div>
      )}

      {/* 2. KHỐI THÔNG TIN MÃ ĐƠN HÀNG */}
      <div className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200/80 shadow-sm space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-slate-100">
          <div>
            <span className="text-xs text-slate-400 block font-semibold">Mã đơn hàng:</span>
            <div className="flex items-center gap-2 mt-0.5">
              <span className="text-xl sm:text-2xl font-black text-sky-600 font-mono">
                {order.orderCode}
              </span>
              <button
                type="button"
                onClick={() => handleCopy(order.orderCode, 'orderCode')}
                className="p-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-600 transition-colors cursor-pointer"
                title="Sao chép mã đơn"
              >
                {copiedField === 'orderCode' ? (
                  <Check className="w-4 h-4 text-emerald-600" />
                ) : (
                  <Copy className="w-4 h-4" />
                )}
              </button>
            </div>
          </div>

          <div className="text-right">
            <span className="text-xs text-slate-400 block font-semibold">Trạng thái đơn:</span>
            {isCancelled ? (
              <span className="inline-block mt-1 px-3 py-1 rounded-full bg-rose-50 text-rose-700 font-bold text-xs">
                Đã hủy (Cancelled)
              </span>
            ) : (
              <span className="inline-block mt-1 px-3 py-1 rounded-full bg-amber-50 text-amber-700 font-bold text-xs">
                Chờ thanh toán (Pending)
              </span>
            )}
          </div>
        </div>

        {/* 3. THÔNG BÁO KHI ĐƠN ĐÃ HỦY */}
        {isCancelled && (
          <div className="p-5 sm:p-6 rounded-2xl bg-rose-50 border border-rose-200 text-center space-y-3">
            <div className="flex items-center justify-center gap-2 text-rose-800 font-bold text-sm">
              <AlertTriangle className="w-5 h-5 text-rose-600" />
              <span>Đơn hàng đã được tự động hủy</span>
            </div>
            <p className="text-xs text-rose-600 leading-relaxed max-w-md mx-auto">
              Lý do: {cancelReason || 'Thanh toán VietQR không thành công hoặc đã hết thời gian chờ.'}
            </p>
            <div className="pt-1">
              <Link
                to="/cart"
                className="inline-flex items-center gap-2 px-5 py-2.5 bg-rose-600 hover:bg-rose-700 text-white font-bold text-xs rounded-xl shadow-sm transition-all"
              >
                <RotateCcw className="w-4 h-4" />
                <span>Đặt lại đơn hàng mới</span>
              </Link>
            </div>
          </div>
        )}

        {/* 4. THÔNG TIN CHUYỂN KHOẢN NGÂN HÀNG VIETQR (NẾU CHƯA HỦY) */}
        {!isCancelled && (order.paymentMethod === 'manual_bank' || order.paymentMethod === 'vnpay') && (
          <div className="p-5 sm:p-6 rounded-2xl bg-gradient-to-br from-sky-50 via-indigo-50/50 to-blue-50 border border-sky-200 space-y-4">
            {/* Header VietQR + Đồng hồ đếm ngược */}
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between pb-3 border-b border-sky-100 gap-2">
              <div className="flex items-center gap-2 text-sky-900 font-black text-sm">
                <QrCode className="w-5 h-5 text-sky-600" />
                <span>Thông Tin Chuyển Khoản Ngân Hàng (VietQR)</span>
              </div>

              {order.paymentMethod === 'manual_bank' && (
                <div className="flex items-center gap-2">
                  <div className="flex items-center gap-1.5 px-3 py-1 bg-amber-100/80 border border-amber-300 rounded-lg text-amber-900 font-mono font-bold text-xs">
                    <Clock className="w-3.5 h-3.5 text-amber-700 animate-pulse" />
                    <span>Còn lại: {formatTimer(timeLeft)}</span>
                  </div>
                  <button
                    type="button"
                    onClick={handleManualCancelVietQR}
                    className="px-2.5 py-1 bg-rose-100 hover:bg-rose-200 text-rose-700 text-xs font-bold rounded-lg border border-rose-200 transition-colors cursor-pointer"
                    title="Hủy giao dịch VietQR"
                  >
                    Hủy đơn
                  </button>
                </div>
              )}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-center">
              {/* QR Code mẫu mô phỏng VietQR */}
              <div className="md:col-span-5 flex flex-col items-center text-center space-y-2">
                <div className="w-44 h-44 bg-white p-3 rounded-2xl border border-sky-200 shadow-sm flex flex-col items-center justify-center">
                  <img
                    src={`https://api.qrserver.com/v1/create-qr-code/?size=160x160&data=2|99|0901234567|NHA%20SACH%20BOOKSTORE|0|0|${order.totalAmount}|${order.orderCode}`}
                    alt="VietQR Code"
                    className="w-full h-full object-contain"
                  />
                </div>
                <p className="text-[11px] text-slate-500 font-semibold">
                  Mở ứng dụng Ngân hàng để quét mã QR
                </p>
              </div>

              {/* Chi tiết tài khoản & nút copy */}
              <div className="md:col-span-7 space-y-3 text-xs">
                <div className="p-3 bg-white rounded-xl border border-sky-100 flex items-center justify-between">
                  <div>
                    <span className="text-slate-400 block">Ngân hàng:</span>
                    <strong className="text-slate-900 text-sm">Vietcombank (CN TP.HCM)</strong>
                  </div>
                </div>

                <div className="p-3 bg-white rounded-xl border border-sky-100 flex items-center justify-between">
                  <div>
                    <span className="text-slate-400 block">Số tài khoản:</span>
                    <strong className="text-slate-900 text-sm font-mono tracking-wider">1029384756</strong>
                  </div>
                  <button
                    onClick={() => handleCopy('1029384756', 'accountNumber')}
                    className="p-1.5 rounded-lg bg-sky-50 text-sky-700 hover:bg-sky-100 transition-colors"
                    title="Sao chép STK"
                  >
                    {copiedField === 'accountNumber' ? <Check className="w-4 h-4 text-emerald-600" /> : <Copy className="w-4 h-4" />}
                  </button>
                </div>

                <div className="p-3 bg-white rounded-xl border border-sky-100 flex items-center justify-between">
                  <div>
                    <span className="text-slate-400 block">Chủ tài khoản:</span>
                    <strong className="text-slate-900 text-sm">NHA SACH BOOKSTORE</strong>
                  </div>
                </div>

                <div className="p-3 bg-white rounded-xl border border-sky-100 flex items-center justify-between">
                  <div>
                    <span className="text-slate-400 block">Số tiền cần chuyển:</span>
                    <strong className="text-rose-600 text-base font-black">
                      {order.totalAmount.toLocaleString('vi-VN')} đ
                    </strong>
                  </div>
                  <button
                    onClick={() => handleCopy(String(order.totalAmount), 'amount')}
                    className="p-1.5 rounded-lg bg-sky-50 text-sky-700 hover:bg-sky-100 transition-colors"
                    title="Sao chép số tiền"
                  >
                    {copiedField === 'amount' ? <Check className="w-4 h-4 text-emerald-600" /> : <Copy className="w-4 h-4" />}
                  </button>
                </div>

                <div className="p-3 bg-amber-50 rounded-xl border border-amber-200 flex items-center justify-between">
                  <div>
                    <span className="text-amber-800 block font-bold">Nội dung chuyển khoản (bắt buộc):</span>
                    <strong className="text-amber-900 text-sm font-mono tracking-wider font-black">
                      {order.orderCode}
                    </strong>
                  </div>
                  <button
                    onClick={() => handleCopy(order.orderCode, 'content')}
                    className="p-1.5 rounded-lg bg-amber-100 text-amber-800 hover:bg-amber-200 transition-colors"
                    title="Sao chép nội dung"
                  >
                    {copiedField === 'content' ? <Check className="w-4 h-4 text-emerald-600" /> : <Copy className="w-4 h-4" />}
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* 5. TÓM TẮT ĐỊA CHỈ & HÌNH THỨC GIAO HÀNG */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs pt-2">
          <div className="p-4 rounded-2xl bg-slate-50 border border-slate-100 space-y-1">
            <span className="font-bold text-slate-800 flex items-center gap-1 mb-1">
              <MapPin className="w-3.5 h-3.5 text-sky-600" /> Địa Chỉ Giao Hàng
            </span>
            <p className="font-semibold text-slate-800">
              {order.recipientName || 'Khách hàng'} {order.recipientPhone && `(${order.recipientPhone})`}
            </p>
            <p className="text-slate-500 leading-relaxed">{order.shippingAddress || 'Địa chỉ mặc định'}</p>
          </div>

          <div className="p-4 rounded-2xl bg-slate-50 border border-slate-100 space-y-1">
            <span className="font-bold text-slate-800 flex items-center gap-1 mb-1">
              <CreditCard className="w-3.5 h-3.5 text-sky-600" /> Hình Thức Thanh Toán
            </span>
            <p className="font-semibold text-slate-800 uppercase">
              {order.paymentMethod === 'cod' && 'Thanh toán tiền mặt khi nhận hàng (COD)'}
              {order.paymentMethod === 'manual_bank' && 'Chuyển khoản ngân hàng trực tiếp (VietQR)'}
              {order.paymentMethod === 'vnpay' && 'Thanh toán qua cổng VNPAY'}
              {order.paymentMethod === 'momo' && 'Thanh toán qua ví MoMo'}
            </p>
            <p className="text-slate-500">
              Tổng thanh toán:{' '}
              <strong className="text-rose-600 font-black">
                {order.totalAmount.toLocaleString('vi-VN')} đ
              </strong>
            </p>
          </div>
        </div>

        {/* 6. CÁC NÚT ĐIỀU HƯỚNG TIẾP THEO */}
        <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-4 border-t border-slate-100">
          {!isCancelled && (
            <Link
              to={`/account/orders/${order.orderCode}`}
              className="w-full sm:w-auto px-6 py-3.5 bg-sky-600 hover:bg-sky-700 text-white font-bold rounded-2xl text-xs transition-colors flex items-center justify-center gap-2 shadow-md shadow-sky-600/20"
            >
              <Package className="w-4 h-4" />
              <span>Theo dõi tiến trình đơn hàng</span>
            </Link>
          )}

          <Link
            to="/"
            className="w-full sm:w-auto px-6 py-3.5 bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold rounded-2xl text-xs transition-colors flex items-center justify-center gap-2"
          >
            <Home className="w-4 h-4" />
            <span>Về trang chủ</span>
          </Link>
        </div>
      </div>
    </div>
  );
}