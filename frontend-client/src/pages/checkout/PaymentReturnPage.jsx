import React, { useMemo, useEffect } from 'react';
import { useSearchParams, Link, useNavigate } from 'react-router-dom';
import {
  CheckCircle2,
  XCircle,
  AlertTriangle,
  ArrowRight,
  ShoppingBag,
  RotateCcw,
  Printer,
  Copy,
  QrCode,
  ShieldCheck,
  CreditCard,
  Truck,
  HelpCircle
} from 'lucide-react';
import { useCart } from '../../context/CartContext';
import apiClient from '../../services/apiClient';
import orderService from '../../services/orderService';
import { trackUserAction } from '../../services/userTracker';

export default function PaymentReturnPage() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { clearCart } = useCart();

  // Đọc các tham số từ URL callback cổng thanh toán
  const gateway = searchParams.get('gateway') || 'vnpay'; // vnpay | momo | zalopay | manual_bank
  const orderCode = searchParams.get('orderCode') || searchParams.get('vnp_TxnRef') || 'DH-20261027-01';
  const statusParam = searchParams.get('status');
  const responseCode = searchParams.get('vnp_ResponseCode') || searchParams.get('resultCode') || '00';
  const transactionNo = searchParams.get('vnp_TransactionNo') || 'TXN-88492015';
  const amountParam = searchParams.get('vnp_Amount') || searchParams.get('amount') || '163000';

  useEffect(() => {
    if (searchParams.get('vnp_ResponseCode') || searchParams.get('vnp_TxnRef')) {
      apiClient
        .get('/payment/vnpay-return', { params: Object.fromEntries(searchParams.entries()) })
        .then(() => {
          if (isSuccess) {
            trackUserAction('PURCHASE_SUCCESS', null, {
              orderCode,
              gateway,
              amount,
              transactionNo,
              status: 'PAID',
            });
          }
        })
        .catch((err) => {
          console.warn('[PaymentReturnPage] Lỗi xác nhận thanh toán VNPAY:', err?.message);
        });
    }

    // Khi thanh toán không thành công: tự động hủy đơn hàng
    if (!isSuccess && orderCode) {
      orderService
        .cancelOrder(orderCode, 'Tự động hủy do giao dịch thanh toán không thành công')
        .catch((err) => {
          console.warn('[PaymentReturnPage] Đơn đã hủy hoặc không thể hủy:', err?.message);
        });
    }
  }, [searchParams, isSuccess, orderCode]);

  // Xác định trạng thái thành công
  // VNPay: vnp_ResponseCode === '00'; MoMo: resultCode === '0'
  const isSuccess = useMemo(() => {
    if (statusParam === 'failed') return false;
    if (statusParam === 'success') return true;
    return responseCode === '00' || responseCode === '0';
  }, [statusParam, responseCode]);

  const amount = parseInt(amountParam, 10) / (gateway === 'vnpay' && amountParam.length > 6 ? 100 : 1);

  const GATEWAY_NAMES = {
    vnpay: 'Cổng thanh toán VNPAY-QR',
    momo: 'Ví điện tử MoMo',
    zalopay: 'Ví điện tử ZaloPay',
    manual_bank: 'Chuyển khoản ngân hàng (VietQR)',
  };

  // URL sinh mã QR VietQR NAPAS 247 tự động
  const vietQrUrl = `https://img.vietqr.io/image/MB-0901234567-compact2.png?amount=${amount || 163000}&addInfo=${encodeURIComponent(
    orderCode
  )}&accountName=CONG%20TY%20CP%20SACH%20BOOKSTORE`;

  const handleCopyText = (text) => {
    navigator.clipboard.writeText(text);
    alert(`Đã sao chép: ${text}`);
  };

  return (
    <div className="max-w-3xl mx-auto px-4 py-12 font-sans space-y-8">
      {/* 1. THẺ THÔNG BÁO KẾT QUẢ GIAO DỊCH */}
      <div className="bg-white rounded-3xl border border-slate-200/80 shadow-sm p-6 sm:p-10 text-center space-y-6">
        {isSuccess ? (
          <div className="space-y-3">
            <div className="w-16 h-16 bg-emerald-50 text-emerald-600 rounded-full flex items-center justify-center mx-auto shadow-sm shadow-emerald-500/20">
              <CheckCircle2 className="w-10 h-10" />
            </div>
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-50 text-emerald-700 text-xs font-bold border border-emerald-200">
              <ShieldCheck className="w-3.5 h-3.5" /> Giao dịch được xác thực thành công
            </span>
            <h1 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight">
              Thanh Toán Thành Công!
            </h1>
            <p className="text-xs sm:text-sm text-slate-500 max-w-md mx-auto leading-relaxed">
              Cảm ơn bạn đã tin tưởng mua sắm tại BookStore. Đơn hàng của bạn đã được thanh toán thành công qua{' '}
              <strong>{GATEWAY_NAMES[gateway] || 'Cổng thanh toán trực tuyến'}</strong>.
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            <div className="w-16 h-16 bg-rose-50 text-rose-600 rounded-full flex items-center justify-center mx-auto shadow-sm shadow-rose-500/20">
              <XCircle className="w-10 h-10" />
            </div>
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-rose-50 text-rose-700 text-xs font-bold border border-rose-200">
              <AlertTriangle className="w-3.5 h-3.5" /> Giao dịch chưa hoàn tất
            </span>
            <h1 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight">
              Thanh Toán Không Thành Công
            </h1>
            <p className="text-xs sm:text-sm text-slate-500 max-w-md mx-auto leading-relaxed">
              Giao dịch thanh toán không thành công. Đơn hàng của bạn đã được hệ thống <strong>tự động hủy</strong>. Quý khách có thể quay lại giỏ hàng để tiến hành đặt đơn mới.
            </p>
          </div>
        )}

        {/* 2. BẢNG CHI TIẾT GIAO DỊCH (Schema payment_transactions) */}
        <div className="p-5 rounded-2xl bg-slate-50 border border-slate-100 text-xs space-y-3 max-w-xl mx-auto text-left">
          <h3 className="font-bold text-slate-800 pb-2 border-b border-slate-200 flex items-center justify-between">
            <span>Chi Tiết Giao Dịch Điện Tử</span>
            <span className="font-mono text-slate-500 text-[11px]">
              Mã GD: {transactionNo}
            </span>
          </h3>

          <div className="space-y-2">
            <div className="flex justify-between text-slate-600">
              <span>Mã đơn hàng:</span>
              <span className="font-bold text-slate-900 font-mono flex items-center gap-1">
                {orderCode}
                <button
                  type="button"
                  onClick={() => handleCopyText(orderCode)}
                  className="text-slate-400 hover:text-sky-600"
                >
                  <Copy className="w-3.5 h-3.5" />
                </button>
              </span>
            </div>

            <div className="flex justify-between text-slate-600">
              <span>Phương thức thanh toán:</span>
              <span className="font-semibold text-slate-800">
                {GATEWAY_NAMES[gateway] || gateway.toUpperCase()}
              </span>
            </div>

            <div className="flex justify-between text-slate-600">
              <span>Số tiền giao dịch:</span>
              <span className="font-extrabold text-slate-900 text-sm text-rose-600">
                {(amount || 163000).toLocaleString('vi-VN')} đ
              </span>
            </div>

            <div className="flex justify-between text-slate-600">
              <span>Thời gian xử lý:</span>
              <span className="font-medium text-slate-700">
                {new Date().toLocaleString('vi-VN')}
              </span>
            </div>

            <div className="flex justify-between text-slate-600">
              <span>Trạng thái giao dịch:</span>
              <span
                className={`font-bold ${
                  isSuccess ? 'text-emerald-600' : 'text-rose-600'
                }`}
              >
                {isSuccess ? 'Giao dịch thành công (Approved)' : 'Thất bại / Hủy bỏ (Failed)'}
              </span>
            </div>
          </div>
        </div>

        {/* 3. NẾU CHỌN CHUYỂN KHOẢN NGÂN HÀNG (VIETQR) -> HIỂN THỊ MÃ QR TỰ ĐỘNG */}
        {gateway === 'manual_bank' && (
          <div className="max-w-md mx-auto p-5 rounded-2xl bg-sky-50/50 border border-sky-100 text-xs space-y-4">
            <div className="flex items-center gap-2 text-sky-900 font-bold text-sm justify-center">
              <QrCode className="w-5 h-5 text-sky-600" />
              <span>Quét Mã VietQR NAPAS 24/7 Để Hoàn Tất</span>
            </div>
            <p className="text-[11px] text-slate-500">
              Mở ứng dụng ngân hàng bất kỳ, chọn Quét QR. Hệ thống sẽ tự động điền STK, số tiền và nội dung chuyển khoản.
            </p>

            <div className="flex flex-col items-center justify-center p-3 bg-white rounded-xl shadow-xs border border-sky-100">
              <img
                src={vietQrUrl}
                alt="VietQR Chuyển khoản"
                className="w-48 h-auto object-contain rounded-lg"
              />
              <span className="text-[11px] font-bold text-slate-700 mt-2">
                Nội dung CK: <strong className="font-mono text-sky-700">{orderCode}</strong>
              </span>
            </div>
          </div>
        )}

        {/* 4. CỤM NÚT ĐIỀU HƯỚNG */}
        <div className="flex flex-wrap items-center justify-center gap-3 pt-4 border-t border-slate-100">
          {isSuccess ? (
            <>
              <Link
                to={`/account/orders/${orderCode}`}
                className="px-6 py-3 bg-sky-600 hover:bg-sky-700 text-white font-bold text-xs rounded-xl shadow-md shadow-sky-600/25 transition-all flex items-center gap-2 cursor-pointer hover:scale-105"
              >
                <Truck className="w-4 h-4" />
                <span>Theo dõi đơn hàng này</span>
              </Link>
              <Link
                to="/"
                className="px-5 py-3 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs rounded-xl transition-colors flex items-center gap-2 cursor-pointer"
              >
                <ShoppingBag className="w-4 h-4" />
                <span>Tiếp tục mua sách</span>
              </Link>
            </>
          ) : (
            <>
              <Link
                to="/checkout"
                className="px-6 py-3 bg-rose-600 hover:bg-rose-700 text-white font-bold text-xs rounded-xl shadow-md shadow-rose-600/25 transition-all flex items-center gap-2 cursor-pointer hover:scale-105"
              >
                <RotateCcw className="w-4 h-4" />
                <span>Thử thanh toán lại</span>
              </Link>
              <Link
                to="/cart"
                className="px-5 py-3 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs rounded-xl transition-colors flex items-center gap-2 cursor-pointer"
              >
                <span>Quay về giỏ hàng</span>
              </Link>
              <a
                href="tel:19006868"
                className="px-4 py-3 border border-slate-200 hover:bg-slate-50 text-slate-600 font-bold text-xs rounded-xl transition-colors flex items-center gap-1.5 cursor-pointer"
              >
                <HelpCircle className="w-4 h-4" />
                <span>Hotline 1900 6868</span>
              </a>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
