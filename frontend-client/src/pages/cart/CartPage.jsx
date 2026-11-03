import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Trash2,
  ArrowRight,
  ShoppingBag,
  ShieldCheck,
  Ticket,
  Truck,
  Sparkles,
  Check,
  AlertCircle,
  X
} from 'lucide-react';
import { useCart } from '../../context/CartContext';
import { useAuth } from '../../context/AuthContext';
import couponService from '../../services/couponService';
import CouponSelectorModal from '../../components/common/CouponSelectorModal';

export default function CartPage() {
  const navigate = useNavigate();
  const { isAuthenticated, openAuthModal } = useAuth();
  const [isCouponModalOpen, setIsCouponModalOpen] = useState(false);
  const [availableCoupons, setAvailableCoupons] = useState([]);
  const {
    cartItems,
    totalCount,
    totalAmount,
    shippingFee,
    discountAmount,
    grandTotal,
    appliedCoupon,
    updateQuantity,
    removeFromCart,
    clearCart,
    applyCoupon,
    removeCoupon,
  } = useCart();

  const [inputCode, setInputCode] = useState('');
  const [couponError, setCouponError] = useState('');
  const [couponSuccess, setCouponSuccess] = useState('');

  useEffect(() => {
    const fetchCoupons = async () => {
      try {
        const data = await couponService.getActiveCoupons();
        setAvailableCoupons(data);
      } catch (err) {
        console.warn('[CartPage] Lỗi lấy voucher:', err.message);
      }
    };
    fetchCoupons();
  }, []);

  // Ngưỡng miễn phí vận chuyển 250.000đ
  const freeShippingThreshold = 250000;
  const amountNeededForFreeShip = Math.max(0, freeShippingThreshold - totalAmount);
  const freeShipProgress = Math.min(100, Math.round((totalAmount / freeShippingThreshold) * 100));

  const handleApplyCoupon = async (e) => {
    e.preventDefault();
    setCouponError('');
    setCouponSuccess('');

    if (!inputCode.trim()) {
      setCouponError('Vui lòng nhập mã giảm giá.');
      return;
    }

    const result = await applyCoupon(inputCode);
    if (result.success) {
      setCouponSuccess(result.message);
      setInputCode('');
    } else {
      setCouponError(result.message);
    }
  };

  const handleQuickApply = async (code) => {
    setCouponError('');
    setCouponSuccess('');
    const result = await applyCoupon(code);
    if (result.success) {
      setCouponSuccess(result.message);
    } else {
      setCouponError(result.message);
    }
  };

  // Chặn xem giỏ hàng khi chưa đăng nhập
  if (!isAuthenticated) {
    return (
      <div className="max-w-xl mx-auto px-4 py-16 text-center font-sans">
        <div className="bg-white p-8 sm:p-10 rounded-3xl border border-slate-200/80 shadow-sm space-y-5">
          <div className="w-20 h-20 bg-sky-50 text-sky-600 rounded-2xl flex items-center justify-center mx-auto shadow-xs">
            <ShoppingBag className="w-10 h-10" />
          </div>
          <h2 className="text-2xl font-black text-slate-900">
            Vui Lòng Đăng Nhập Để Sử Dụng Giỏ Hàng
          </h2>
          <p className="text-xs sm:text-sm text-slate-500 max-w-md mx-auto leading-relaxed">
            Giỏ hàng được đồng bộ trực tiếp với tài khoản thành viên để bảo vệ đơn hàng và áp dụng mã khuyến mãi chính xác.
          </p>
          <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-2">
            <button
              type="button"
              onClick={() => openAuthModal('login')}
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-7 py-3.5 bg-sky-600 hover:bg-sky-700 text-white font-extrabold rounded-xl text-xs transition-all shadow-md shadow-sky-600/25 cursor-pointer"
            >
              <span>Đăng Nhập Ngay</span>
              <ArrowRight className="w-4 h-4" />
            </button>
            <Link
              to="/books"
              className="w-full sm:w-auto px-6 py-3.5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold rounded-xl text-xs transition-colors"
            >
              Xem danh sách sách
            </Link>
          </div>
        </div>
      </div>
    );
  }

  // Nếu giỏ hàng trống
  if (cartItems.length === 0) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-16 text-center font-sans">
        <div className="w-24 h-24 bg-sky-50 text-sky-600 rounded-full flex items-center justify-center mx-auto mb-6 shadow-sm">
          <ShoppingBag className="w-12 h-12" />
        </div>
        <h2 className="text-2xl sm:text-3xl font-black text-slate-800 mb-2">
          Giỏ hàng của bạn đang trống!
        </h2>
        <p className="text-sm text-slate-500 mb-8 max-w-md mx-auto">
          Chưa có tựa sách nào trong giỏ hàng. Hãy dạo quanh hiệu sách để chọn những cuốn sách hay bạn nhé!
        </p>
        <Link
          to="/books"
          className="inline-flex items-center gap-2 px-8 py-3.5 bg-sky-600 hover:bg-sky-700 text-white font-extrabold rounded-xl text-sm transition-all shadow-md shadow-sky-600/25 hover:scale-105"
        >
          <span>Khám phá sách ngay</span>
          <ArrowRight className="w-4 h-4" />
        </Link>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 py-8 font-sans space-y-8">
      {/* 1. TIÊU ĐỀ & THANH TIẾN ĐỘ MIỄN PHÍ SHIP */}
      <div>
        <h1 className="text-2xl sm:text-3xl font-black text-slate-900 mb-2">
          Giỏ Hàng Của Bạn <span className="text-sm font-normal text-slate-500">({totalCount} sản phẩm)</span>
        </h1>

        {/* Thanh thông báo freeship */}
        <div className="p-4 rounded-2xl bg-white border border-slate-200/80 shadow-sm space-y-2">
          <div className="flex items-center justify-between text-xs">
            <span className="flex items-center gap-1.5 font-bold text-slate-800">
              <Truck className="w-4 h-4 text-sky-600" />
              {amountNeededForFreeShip > 0 ? (
                <>
                  Mua thêm{' '}
                  <strong className="text-rose-600">
                    {amountNeededForFreeShip.toLocaleString('vi-VN')} đ
                  </strong>{' '}
                  để được <span className="text-emerald-600 font-bold">MIỄN PHÍ VẬN CHUYỂN</span>!
                </>
              ) : (
                <span className="text-emerald-600 font-bold flex items-center gap-1">
                  <Check className="w-4 h-4" /> Chúc mừng! Đơn hàng của bạn đã đủ điều kiện MIỄN PHÍ VẬN CHUYỂN toàn quốc.
                </span>
              )}
            </span>
            <span className="font-bold text-sky-600">{freeShipProgress}%</span>
          </div>

          <div className="w-full h-2.5 bg-slate-100 rounded-full overflow-hidden">
            <div
              className={`h-full transition-all duration-500 rounded-full ${
                freeShipProgress >= 100 ? 'bg-emerald-500' : 'bg-sky-500'
              }`}
              style={{ width: `${freeShipProgress}%` }}
            ></div>
          </div>
        </div>
      </div>

      {/* BANNER ĐĂNG NHẬP NHANH CHO KHÁCH (NẾU CHƯA ĐĂNG NHẬP) */}
      {!isAuthenticated && (
        <div className="mb-6 p-4 rounded-2xl bg-gradient-to-r from-sky-50 via-indigo-50 to-blue-50 border border-sky-100 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 shadow-xs">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-sky-600 text-white flex items-center justify-center flex-shrink-0 shadow-sm shadow-sky-500/20">
              <Sparkles className="w-5 h-5 text-amber-300" />
            </div>
            <div>
              <p className="text-xs font-bold text-slate-800">
                Đăng nhập để nhận thêm ưu đãi độc quyền & đồng bộ giỏ hàng!
              </p>
              <p className="text-[11px] text-slate-500">
                Tích lũy điểm thưởng thành viên khi thanh toán đơn hàng này.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => openAuthModal('login')}
            className="px-4 py-2 bg-sky-600 hover:bg-sky-700 text-white text-xs font-bold rounded-xl transition-all shadow-sm cursor-pointer whitespace-nowrap hover:scale-105"
          >
            Đăng Nhập Ngay
          </button>
        </div>
      )}

      {/* 2. KHU VỰC CHÍNH: DANH SÁCH MÓN HÀNG + TỔNG KẾT THANH TOÁN */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* ================= CỘT TRÁI (8/12): DANH SÁCH SẢN PHẨM ================= */}
        <div className="lg:col-span-8 space-y-4">
          <div className="bg-white rounded-3xl border border-slate-200/80 shadow-sm p-4 sm:p-6 divide-y divide-slate-100">
            {cartItems.map((item) => (
              <div key={item.id} className="py-4 first:pt-0 last:pb-0 flex items-center gap-4">
                {/* Ảnh bìa */}
                <Link to={`/books/${item.slug || ''}`} className="flex-shrink-0">
                  <img
                    src={item.imageUrl}
                    alt={item.title}
                    className="w-20 sm:w-24 aspect-[3/4] object-cover rounded-xl bg-slate-100 border border-slate-100"
                  />
                </Link>

                {/* Thông tin tựa sách & giá snapshot */}
                <div className="flex-1 min-w-0 space-y-1">
                  <span className="text-[10px] text-slate-400 uppercase tracking-wider block font-semibold">
                    SKU: {item.sku || 'BOK-GEN'}
                  </span>
                  <Link
                    to={`/books/${item.slug || ''}`}
                    className="text-sm font-bold text-slate-800 hover:text-sky-600 line-clamp-2 transition-colors"
                  >
                    {item.title}
                  </Link>

                  <div className="flex items-baseline gap-2 pt-1">
                    <span className="text-sm sm:text-base font-black text-rose-600">
                      {item.salePrice.toLocaleString('vi-VN')} đ
                    </span>
                    {item.originalPrice > item.salePrice && (
                      <span className="text-xs text-slate-400 line-through">
                        {item.originalPrice.toLocaleString('vi-VN')} đ
                      </span>
                    )}
                  </div>

                  {/* Bộ nút tăng giảm số lượng real-time */}
                  <div className="flex items-center gap-4 pt-2">
                    <div className="flex items-center border border-slate-200 rounded-xl overflow-hidden bg-slate-50 text-xs">
                      <button
                        type="button"
                        onClick={() => updateQuantity(item.id, item.quantity - 1)}
                        className="px-3 py-1.5 text-slate-600 hover:bg-slate-200 font-bold transition-colors cursor-pointer"
                        title="Giảm số lượng"
                      >
                        -
                      </button>
                      <span className="px-3.5 py-1.5 font-bold text-slate-900 min-w-[32px] text-center bg-white">
                        {item.quantity}
                      </span>
                      <button
                        type="button"
                        disabled={item.stockQuantity > 0 && item.quantity >= item.stockQuantity}
                        onClick={() => updateQuantity(item.id, item.quantity + 1)}
                        className="px-3 py-1.5 text-slate-600 hover:bg-slate-200 disabled:opacity-40 disabled:cursor-not-allowed font-bold transition-colors cursor-pointer"
                        title="Tăng số lượng"
                      >
                        +
                      </button>
                    </div>

                    <button
                      type="button"
                      onClick={() => removeFromCart(item.id)}
                      className="text-xs text-slate-400 hover:text-rose-600 flex items-center gap-1 transition-colors cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span className="hidden sm:inline">Xóa</span>
                    </button>
                  </div>
                </div>

                {/* Thành tiền của từng món */}
                <div className="text-right pl-2">
                  <span className="text-xs text-slate-400 block hidden sm:block">Thành tiền</span>
                  <span className="text-sm sm:text-base font-black text-slate-900">
                    {(item.salePrice * item.quantity).toLocaleString('vi-VN')} đ
                  </span>
                </div>
              </div>
            ))}
          </div>

          {/* Nút tiếp tục mua & Xóa hết giỏ */}
          <div className="flex items-center justify-between px-2 pt-2">
            <Link
              to="/books"
              className="text-xs font-bold text-sky-600 hover:underline flex items-center gap-1"
            >
              &larr; Tiếp tục chọn thêm sách khác
            </Link>
            <button
              type="button"
              onClick={clearCart}
              className="text-xs text-slate-400 hover:text-rose-600 transition-colors cursor-pointer font-medium"
            >
              Xóa sạch giỏ hàng
            </button>
          </div>
        </div>

        {/* ================= CỘT PHẢI (4/12): MÃ GIẢM GIÁ & TỔNG THANH TOÁN ================= */}
        <div className="lg:col-span-4 space-y-6">
          {/* 1. HỘP NHẬP VÀ DANH SÁCH MÃ GIẢM GIÁ (COUPONS) */}
          <div className="bg-white rounded-3xl border border-slate-200/80 shadow-sm p-6 space-y-4">
            <div className="flex items-center justify-between pb-1">
              <h3 className="text-xs font-extrabold text-slate-800 uppercase tracking-wider flex items-center gap-1.5">
                <Ticket className="w-4 h-4 text-sky-600" />
                Mã Khuyến Mãi (Voucher)
              </h3>
              <button
                type="button"
                onClick={() => setIsCouponModalOpen(true)}
                className="text-xs text-sky-600 font-bold hover:underline cursor-pointer flex items-center gap-0.5"
              >
                <span>Kho voucher ({availableCoupons.length})</span> &rarr;
              </button>
            </div>

            {/* Form nhập mã */}
            <form onSubmit={handleApplyCoupon} className="flex gap-2">
              <input
                type="text"
                placeholder="Nhập mã (ví dụ: SALE10)"
                value={inputCode}
                onChange={(e) => setInputCode(e.target.value)}
                className="flex-1 px-3 py-2.5 text-xs uppercase border border-slate-200 rounded-xl focus:border-sky-500 outline-none font-semibold text-slate-800"
              />
              <button
                type="submit"
                className="px-4 py-2.5 bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-xs font-bold transition-colors cursor-pointer shadow-sm"
              >
                Áp dụng
              </button>
            </form>

            {/* Thông báo lỗi / thành công khi nhập coupon */}
            {couponError && (
              <p className="text-xs text-rose-600 font-semibold flex items-center gap-1">
                <AlertCircle className="w-3.5 h-3.5 flex-shrink-0" />
                {couponError}
              </p>
            )}
            {couponSuccess && (
              <p className="text-xs text-emerald-600 font-semibold flex items-center gap-1">
                <Check className="w-3.5 h-3.5 flex-shrink-0" />
                {couponSuccess}
              </p>
            )}

            {/* Thẻ mã đang được áp dụng */}
            {appliedCoupon && (
              <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 flex items-center justify-between text-xs">
                <div>
                  <span className="font-bold text-emerald-800 block">
                    Đã áp dụng: {appliedCoupon.code}
                  </span>
                  <span className="text-[11px] text-emerald-600">
                    {appliedCoupon.description}
                  </span>
                </div>
                <button
                  onClick={removeCoupon}
                  className="p-1 text-slate-400 hover:text-rose-600 rounded-full hover:bg-white transition-colors cursor-pointer"
                  title="Hủy mã"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            )}

            {/* Danh sách voucher có sẵn trong hệ thống để bấm chọn nhanh */}
            <div className="pt-2 border-t border-slate-100">
              <span className="text-[11px] text-slate-400 block mb-2 font-medium">
                Voucher có thể dùng ngay:
              </span>
              <div className="space-y-2">
                {availableCoupons.map((cp) => (
                  <div
                    key={cp.id}
                    className="p-2.5 rounded-xl border border-dashed border-sky-200 bg-sky-50/50 flex items-center justify-between gap-2"
                  >
                    <div>
                      <span className="text-xs font-black text-sky-700 block">{cp.code}</span>
                      <span className="text-[10px] text-slate-500">{cp.description}</span>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleQuickApply(cp.code)}
                      className="px-2.5 py-1 bg-white hover:bg-sky-600 hover:text-white border border-sky-300 rounded-lg text-[11px] font-bold text-sky-700 transition-colors cursor-pointer"
                    >
                      Dùng
                    </button>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* 2. TÓM TẮT ĐƠN HÀNG & NÚT TIẾN HÀNH ĐẶT HÀNG */}
          <div className="bg-white rounded-3xl border border-slate-200/80 shadow-sm p-6 space-y-4">
            <h3 className="text-sm font-bold text-slate-900 pb-3 border-b border-slate-100">
              Chi Tiết Thanh Toán
            </h3>

            <div className="space-y-2.5 text-xs">
              <div className="flex justify-between text-slate-600">
                <span>Tạm tính tiền sách:</span>
                <span className="font-semibold text-slate-800">
                  {totalAmount.toLocaleString('vi-VN')} đ
                </span>
              </div>

              {discountAmount > 0 && (
                <div className="flex justify-between text-emerald-600 font-bold">
                  <span>Giảm giá từ voucher:</span>
                  <span>-{discountAmount.toLocaleString('vi-VN')} đ</span>
                </div>
              )}

              <div className="flex justify-between text-slate-600">
                <span>Phí vận chuyển:</span>
                <span className="font-semibold text-slate-800">
                  {shippingFee === 0 ? (
                    <span className="text-emerald-600 font-bold">Miễn phí</span>
                  ) : (
                    `${shippingFee.toLocaleString('vi-VN')} đ`
                  )}
                </span>
              </div>
            </div>

            <div className="pt-3 border-t border-slate-100 flex justify-between items-baseline">
              <span className="text-sm font-bold text-slate-900">Tổng thanh toán:</span>
              <span className="text-2xl font-black text-rose-600">
                {grandTotal.toLocaleString('vi-VN')} đ
              </span>
            </div>

            {/* Nút tiến hành sang Checkout */}
            <button
              type="button"
              onClick={() => {
                if (!isAuthenticated) {
                  openAuthModal('login');
                  return;
                }
                navigate('/checkout');
              }}
              className="w-full py-4 bg-sky-600 hover:bg-sky-700 text-white font-extrabold text-sm rounded-2xl transition-all shadow-md shadow-sky-600/25 flex items-center justify-center gap-2 cursor-pointer hover:scale-[1.02]"
            >
              <span>Tiến hành thanh toán</span>
              <ArrowRight className="w-4 h-4" />
            </button>

            {/* Cam kết tin cậy */}
            <div className="pt-2 text-[11px] text-slate-400 space-y-1.5 text-center">
              <p className="flex items-center justify-center gap-1">
                <ShieldCheck className="w-3.5 h-3.5 text-emerald-500" /> Thanh toán 100% an toàn & bảo mật
              </p>
              <p className="flex items-center justify-center gap-1">
                <Sparkles className="w-3.5 h-3.5 text-amber-500" /> Tích điểm thành viên cho mỗi đơn mua
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* MODAL CHỌN VOUCHER TỰ ĐỘNG */}
      <CouponSelectorModal
        isOpen={isCouponModalOpen}
        onClose={() => setIsCouponModalOpen(false)}
        orderAmount={totalAmount}
        appliedCoupon={appliedCoupon}
        onSelectCoupon={(cp) => applyCoupon(cp.code)}
        onRemoveCoupon={removeCoupon}
      />
    </div>
  );
}
