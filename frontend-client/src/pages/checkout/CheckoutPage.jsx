import React, { useState, useEffect, useRef } from 'react';
import { useNavigate, useLocation, Link } from 'react-router-dom';
import {
  MapPin,
  CreditCard,
  ShieldCheck,
  Truck,
  ArrowLeft,
  CheckCircle2,
  AlertCircle,
  Building2,
  Clock,
  Sparkles,
  QrCode
} from 'lucide-react';
import { useCart } from '../../context/CartContext';
import { useAuth } from '../../context/AuthContext';
import userAddressService from '../../services/userAddressService';
import orderService from '../../services/orderService';
import { trackUserAction } from '../../services/userTracker';
import couponService from '../../services/couponService';
import VietnamAddressSelect from '../../components/common/VietnamAddressSelect';

/** Giao hỏa tốc 2 giờ chỉ áp dụng nội thành Hà Nội & TP.HCM (backend kiểm tra lại theo địa chỉ) */
const EXPRESS_FEE = 25000;
const isExpressProvince = (province = '') => {
  const p = province
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .replace(/đ/g, 'd')
    .toLowerCase();
  return p.includes('ha noi') || p.includes('ho chi minh') || p.includes('hcm') || p.includes('sai gon');
};

/** Số tiền giảm của mã theo tạm tính (cùng công thức với CartContext) */
const calcCouponDiscount = (coupon, subtotal) => {
  if (!coupon || subtotal < Number(coupon.minOrderValue || 0)) return 0;
  if (coupon.discountType === 'percentage') {
    const value = Math.round((subtotal * Number(coupon.discountValue)) / 100);
    return coupon.maxDiscountAmount ? Math.min(value, Number(coupon.maxDiscountAmount)) : value;
  }
  return Math.min(Number(coupon.discountValue || 0), subtotal);
};

export default function CheckoutPage() {
  const navigate = useNavigate();
  const { user, isAuthenticated, openAuthModal } = useAuth();
  const {
    cartItems,
    totalCount,
    totalAmount,
    shippingFee,
    discountAmount,
    appliedCoupon,
    saveCompletedOrder,
  } = useCart();

  // ===== CHẾ ĐỘ "MUA NGAY" (mở từ chatbot): chỉ thanh toán đúng các sách được truyền sang, giỏ hàng giữ nguyên =====
  const location = useLocation();
  // Danh sách sách nằm trong location.state (React Router giữ nguyên khi F5), không lưu sang nơi khác
  // để lần sau thanh toán từ giỏ hàng không bị lẫn đơn Mua ngay cũ.
  const [buyNowItems] = useState(() => {
    const fromState = location.state?.buyNowItems;
    return Array.isArray(fromState) && fromState.length > 0 ? fromState : null;
  });
  const isBuyNow = !!buyNowItems;

  // Mã giảm giá riêng cho đơn Mua ngay (mã trong giỏ hàng áp cho giỏ, không áp sang đây)
  const [buyNowCoupon, setBuyNowCoupon] = useState(null);
  const [couponInput, setCouponInput] = useState('');
  const [couponMessage, setCouponMessage] = useState('');

  const orderItems = isBuyNow ? buyNowItems : cartItems;
  const orderCount = isBuyNow ? buyNowItems.reduce((n, it) => n + it.quantity, 0) : totalCount;
  const orderSubtotal = isBuyNow
    ? buyNowItems.reduce((sum, it) => sum + it.salePrice * it.quantity, 0)
    : totalAmount;
  const orderShippingFee = isBuyNow ? (orderSubtotal >= 250000 ? 0 : 30000) : shippingFee;
  const orderCoupon = isBuyNow ? buyNowCoupon : appliedCoupon;
  const orderDiscount = isBuyNow ? calcCouponDiscount(buyNowCoupon, orderSubtotal) : discountAmount;
  const orderGrandTotal = Math.max(0, orderSubtotal + orderShippingFee - orderDiscount);

  const handleApplyBuyNowCoupon = async () => {
    const code = couponInput.trim().toUpperCase();
    if (!code) return;
    setCouponMessage('');
    try {
      const res = await couponService.validateCoupon(code, orderSubtotal);
      if (res?.valid && res.coupon) {
        setBuyNowCoupon(res.coupon);
        setCouponMessage(`Đã áp dụng mã ${res.coupon.code}.`);
      } else {
        setBuyNowCoupon(null);
        setCouponMessage(res?.message || 'Mã giảm giá không hợp lệ.');
      }
    } catch (err) {
      setBuyNowCoupon(null);
      setCouponMessage(err?.response?.data?.message || 'Mã giảm giá không tồn tại hoặc đã hết hạn.');
    }
  };

  // Mode chọn địa chỉ: 'saved' (từ sổ địa chỉ) hoặc 'new' (nhập mới)
  const [addressMode, setAddressMode] = useState('saved');
  const [savedAddresses, setSavedAddresses] = useState([]);
  const [selectedAddressId, setSelectedAddressId] = useState(null);

  // State thông tin giao hàng
  const [formData, setFormData] = useState({
    recipientName: user?.fullName || '',
    recipientPhone: user?.phone || '',
    province: '',
    district: '',
    ward: '',
    streetAddress: '',
    customerNotes: '',
    deliveryMethod: 'standard', // 'standard' (tiêu chuẩn) | 'express' (hỏa tốc)
    paymentMethod: 'cod', // 'cod' | 'vnpay' | 'momo' | 'manual_bank'
  });

  useEffect(() => {
    if (!isAuthenticated) {
      openAuthModal('login');
      navigate('/login');
    }
  }, [isAuthenticated, navigate, openAuthModal]);

  // Ghi nhận hành vi bắt đầu quá trình đặt hàng (CHECKOUT_START)
  const hasTrackedCheckoutRef = useRef(false);
  useEffect(() => {
    if (isAuthenticated && orderItems && orderItems.length > 0 && !hasTrackedCheckoutRef.current) {
      hasTrackedCheckoutRef.current = true;
      trackUserAction('CHECKOUT_START', null, {
        itemCount: orderItems.length,
        totalAmount: orderGrandTotal,
        buyNow: isBuyNow,
        action: 'Bắt đầu quá trình đặt hàng và thanh toán',
        items: orderItems.map((item) => ({
          bookId: item.bookId || item.id,
          title: item.title,
          quantity: item.quantity,
          salePrice: item.salePrice,
        })),
      });
    }
  }, [isAuthenticated, orderItems, orderGrandTotal, isBuyNow]);

  useEffect(() => {
    const fetchAddresses = async () => {
      try {
        const list = await userAddressService.getAddresses();
        if (list && list.length > 0) {
          setSavedAddresses(list);
          const defaultAddr = list.find((a) => a.isDefault) || list[0];
          setSelectedAddressId(defaultAddr.id);
          setFormData((prev) => ({
            ...prev,
            recipientName: defaultAddr.recipientName,
            recipientPhone: defaultAddr.recipientPhone,
            province: defaultAddr.province,
            district: defaultAddr.district,
            ward: defaultAddr.ward,
            streetAddress: defaultAddr.streetAddress,
          }));
        } else {
          setAddressMode('new');
        }
      } catch (err) {
        console.warn('[CheckoutPage] Lỗi lấy sổ địa chỉ:', err.message);
      }
    };
    fetchAddresses();
  }, []);

  const [errors, setErrors] = useState({});
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Phụ thu nếu chọn giao hàng hỏa tốc
  // Chưa chọn tỉnh thì vẫn cho chọn hỏa tốc; đã chọn tỉnh ngoài HN/HCM thì tự về giao tiêu chuẩn
  const expressAvailable = !formData.province || isExpressProvince(formData.province);
  const deliveryMethod = expressAvailable ? formData.deliveryMethod : 'standard';
  const deliveryExtraFee = deliveryMethod === 'express' ? EXPRESS_FEE : 0;
  const finalPaymentTotal = orderGrandTotal + deliveryExtraFee;

  // Chọn từ sổ địa chỉ đã lưu
  const handleSelectSavedAddress = (addr) => {
    setSelectedAddressId(addr.id);
    setFormData((prev) => ({
      ...prev,
      recipientName: addr.recipientName,
      recipientPhone: addr.recipientPhone,
      province: addr.province,
      district: addr.district,
      ward: addr.ward,
      streetAddress: addr.streetAddress,
    }));
  };

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
    if (errors[name]) {
      setErrors((prev) => ({ ...prev, [name]: '' }));
    }
  };

  // Validate form trước khi submit
  const validateForm = () => {
    const errs = {};
    if (!formData.recipientName.trim()) {
      errs.recipientName = 'Họ tên người nhận không được để trống.';
    }

    const phoneRegex = /^(0|\+84)[3|5|7|8|9][0-9]{8}$/;
    if (!formData.recipientPhone.trim()) {
      errs.recipientPhone = 'Số điện thoại không được để trống.';
    } else if (!phoneRegex.test(formData.recipientPhone.trim().replace(/\s/g, ''))) {
      errs.recipientPhone = 'Số điện thoại không đúng định dạng (10 số).';
    }

    // Địa giới mới (từ 01/07/2025) không còn cấp Quận/Huyện nên không bắt buộc district
    if (!formData.province.trim()) errs.province = 'Vui lòng chọn Tỉnh/Thành phố.';
    if (!formData.ward.trim()) errs.ward = 'Vui lòng chọn Phường/Xã.';
    if (!formData.streetAddress.trim()) errs.streetAddress = 'Vui lòng nhập số nhà, tên đường cụ thể.';

    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleConfirmOrder = async (e) => {
    e.preventDefault();
    if (!validateForm()) {
      window.scrollTo({ top: 150, behavior: 'smooth' });
      return;
    }

    setIsSubmitting(true);

    try {
      // Bỏ qua phần trống (quận/huyện chỉ còn ở các địa chỉ cũ đã lưu)
      const fullShippingAddress = [formData.streetAddress, formData.ward, formData.district, formData.province]
        .map((part) => (part || '').trim())
        .filter(Boolean)
        .join(', ');
      const payload = {
        recipientName: formData.recipientName.trim(),
        recipientPhone: formData.recipientPhone.trim(),
        shippingAddress: fullShippingAddress,
        paymentMethod: formData.paymentMethod,
        deliveryMethod,
        customerNotes: formData.customerNotes,
        couponCode: orderCoupon && orderDiscount > 0 ? orderCoupon.code : null,
        items: orderItems.map((item) => ({
          bookId: item.id,
          quantity: item.quantity,
        })),
      };

      const res = await orderService.checkout(payload);
      const createdOrder = res?.data || res;
      const generatedOrderCode = createdOrder?.order_code || createdOrder?.orderCode || 'ORD-' + Date.now();
      const paymentUrl = createdOrder?.payment_url || createdOrder?.paymentUrl;

      saveCompletedOrder({
        orderCode: generatedOrderCode,
        createdAt: new Date().toLocaleString('vi-VN'),
        recipientName: formData.recipientName,
        recipientPhone: formData.recipientPhone,
        shippingAddress: fullShippingAddress,
        customerNotes: formData.customerNotes,
        paymentMethod: formData.paymentMethod,
        deliveryMethod,
        subtotal: orderSubtotal,
        shippingFee: orderShippingFee + deliveryExtraFee,
        discountAmount: orderDiscount,
        totalAmount: finalPaymentTotal,
        items: orderItems,
      }, { keepCart: isBuyNow });


      if (formData.paymentMethod === 'vnpay' && paymentUrl) {
        window.location.href = paymentUrl;
        return;
      }

      setIsSubmitting(false);
      navigate(`/order-success/${generatedOrderCode}`);
    } catch (err) {
      setIsSubmitting(false);
      alert(err?.response?.data?.message || err?.message || 'Đặt hàng thất bại, vui lòng kiểm tra lại!');
    }
  };

  if (!isAuthenticated) {
    return (
      <div className="max-w-xl mx-auto px-4 py-16 text-center font-sans">
        <div className="bg-white p-8 rounded-3xl border border-slate-200/80 shadow-sm space-y-4">
          <h2 className="text-xl font-black text-slate-900">Yêu Cầu Đăng Nhập</h2>
          <p className="text-xs text-slate-500">
            Vui lòng đăng nhập tài khoản để tiến hành đặt hàng và thanh toán.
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

  if (orderItems.length === 0) {
    return (
      <div className="max-w-xl mx-auto px-4 py-16 text-center font-sans">
        <h2 className="text-xl font-bold text-slate-800 mb-4">Không có sản phẩm trong giỏ để thanh toán</h2>
        <Link to="/books" className="px-6 py-3 bg-sky-600 text-white rounded-xl text-xs font-bold">
          Quay lại mua sách
        </Link>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 py-8 font-sans space-y-6">
      {/* Nút quay lại */}
      {isBuyNow ? (
        <button
          type="button"
          onClick={() => navigate(-1)}
          className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-500 hover:text-sky-600 transition-colors cursor-pointer"
        >
          <ArrowLeft className="w-3.5 h-3.5" /> Quay lại
        </button>
      ) : (
        <Link
          to="/cart"
          className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-500 hover:text-sky-600 transition-colors"
        >
          <ArrowLeft className="w-3.5 h-3.5" /> Quay lại giỏ hàng
        </Link>
      )}

      <div className="flex flex-wrap items-center gap-3">
        <h1 className="text-2xl sm:text-3xl font-black text-slate-900">
          Thanh Toán Đơn Hàng
        </h1>
        {isBuyNow && (
          <span className="text-xs font-bold px-3 py-1 rounded-full bg-amber-50 text-amber-700 border border-amber-200">
            Mua ngay · giỏ hàng của bạn được giữ nguyên
          </span>
        )}
      </div>

      <form onSubmit={handleConfirmOrder}>
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* ================= CỘT 1 (4/12): THÔNG TIN NGƯỜI NHẬN ================= */}
          <div className="lg:col-span-4 space-y-6">
            <div className="bg-white p-6 rounded-3xl border border-slate-200/80 shadow-sm space-y-5">
              <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                  <MapPin className="w-4 h-4 text-sky-600" />
                  1. Địa Chỉ Nhận Hàng
                </h3>
              </div>

              {/* Tùy chọn Sổ địa chỉ hoặc Nhập mới */}
              <div className="flex rounded-xl bg-slate-100 p-1 text-xs font-bold">
                <button
                  type="button"
                  onClick={() => setAddressMode('saved')}
                  className={`flex-1 py-1.5 rounded-lg transition-all cursor-pointer ${addressMode === 'saved' ? 'bg-white text-sky-600 shadow-sm' : 'text-slate-500'
                    }`}
                >
                  Sổ địa chỉ đã lưu
                </button>
                <button
                  type="button"
                  onClick={() => setAddressMode('new')}
                  className={`flex-1 py-1.5 rounded-lg transition-all cursor-pointer ${addressMode === 'new' ? 'bg-white text-sky-600 shadow-sm' : 'text-slate-500'
                    }`}
                >
                  Nhập địa chỉ mới
                </button>
              </div>

              {/* Danh sách địa chỉ đã lưu */}
              {addressMode === 'saved' && (
                <div className="space-y-2.5">
                  {savedAddresses.length === 0 ? (
                    <p className="text-slate-400 text-xs italic py-2">Chưa có địa chỉ nào được lưu trong sổ địa chỉ.</p>
                  ) : (
                    savedAddresses.map((addr) => (
                      <div
                        key={addr.id}
                        onClick={() => handleSelectSavedAddress(addr)}
                        className={`p-3.5 rounded-2xl border text-xs cursor-pointer transition-all ${selectedAddressId === addr.id
                            ? 'border-sky-600 bg-sky-50/50 shadow-sm'
                            : 'border-slate-200 hover:border-slate-300'
                          }`}
                      >
                        <div className="flex items-center justify-between mb-1">
                          <span className="font-bold text-slate-800">{addr.recipientName}</span>
                          {addr.isDefault && (
                            <span className="text-[10px] bg-slate-200 text-slate-700 px-1.5 py-0.5 rounded font-semibold">
                              Mặc định
                            </span>
                          )}
                        </div>
                        <p className="text-slate-500">{addr.recipientPhone}</p>
                        <p className="text-slate-600 leading-tight mt-1">
                          {[addr.streetAddress, addr.ward, addr.district, addr.province].filter(Boolean).join(', ')}
                        </p>
                      </div>
                    ))
                  )}
                </div>
              )}

              {/* Form nhập chi tiết (nếu mode new hoặc chỉnh sửa) */}
              <div className="space-y-3 text-xs">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Họ tên người nhận *</label>
                  <input
                    type="text"
                    name="recipientName"
                    value={formData.recipientName}
                    onChange={handleInputChange}
                    className={`w-full px-3 py-2 border rounded-xl outline-none transition-colors ${errors.recipientName ? 'border-rose-500' : 'border-slate-200 focus:border-sky-500'
                      }`}
                  />
                  {errors.recipientName && (
                    <p className="text-rose-600 text-[11px] mt-1">{errors.recipientName}</p>
                  )}
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">Số điện thoại *</label>
                  <input
                    type="tel"
                    name="recipientPhone"
                    value={formData.recipientPhone}
                    onChange={handleInputChange}
                    className={`w-full px-3 py-2 border rounded-xl outline-none transition-colors ${errors.recipientPhone ? 'border-rose-500' : 'border-slate-200 focus:border-sky-500'
                      }`}
                  />
                  {errors.recipientPhone && (
                    <p className="text-rose-600 text-[11px] mt-1">{errors.recipientPhone}</p>
                  )}
                </div>

                {/* Tỉnh/Thành → Phường/Xã theo địa giới mới (không còn cấp Quận/Huyện) */}
                <VietnamAddressSelect
                  province={formData.province}
                  ward={formData.ward}
                  errors={{ province: errors.province, ward: errors.ward }}
                  onChange={({ province, ward }) =>
                    setFormData((prev) => ({
                      ...prev,
                      province,
                      ward,
                      // đổi tỉnh/xã thì bỏ quận/huyện cũ (nếu đang lấy từ địa chỉ đã lưu kiểu cũ)
                      district: province === prev.province && ward === prev.ward ? prev.district : '',
                    }))
                  }
                />

                <div>
                  <label className="block font-bold text-slate-700 mb-1">Số nhà, tên đường cụ thể *</label>
                  <input
                    type="text"
                    name="streetAddress"
                    value={formData.streetAddress}
                    onChange={handleInputChange}
                    placeholder="Ví dụ: 123 Lê Lợi"
                    className={`w-full px-3 py-2 border rounded-xl outline-none transition-colors ${errors.streetAddress ? 'border-rose-500' : 'border-slate-200 focus:border-sky-500'
                      }`}
                  />
                  {errors.streetAddress && (
                    <p className="text-rose-600 text-[11px] mt-1">{errors.streetAddress}</p>
                  )}
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">Ghi chú đơn hàng</label>
                  <textarea
                    rows="2"
                    name="customerNotes"
                    value={formData.customerNotes}
                    onChange={handleInputChange}
                    placeholder="Ví dụ: Giao giờ hành chính, gọi trước khi đến..."
                    className="w-full px-3 py-2 border border-slate-200 rounded-xl outline-none focus:border-sky-500"
                  ></textarea>
                </div>
              </div>
            </div>
          </div>

          {/* ================= CỘT 2 (4/12): GIAO HÀNG & PHƯƠNG THỨC THANH TOÁN ================= */}
          <div className="lg:col-span-4 space-y-6">
            {/* 1. CHỌN HÌNH THỨC VẬN CHUYỂN */}
            <div className="bg-white p-6 rounded-3xl border border-slate-200/80 shadow-sm space-y-3">
              <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2 pb-3 border-b border-slate-100">
                <Truck className="w-4 h-4 text-sky-600" />
                2. Hình Thức Vận Chuyển
              </h3>

              <div className="space-y-2.5 text-xs">
                <label className={`flex items-center justify-between p-3.5 rounded-2xl border cursor-pointer transition-all ${deliveryMethod === 'standard' ? 'border-sky-600 bg-sky-50/50' : 'border-slate-200'
                  }`}>
                  <div className="flex items-center gap-2.5">
                    <input
                      type="radio"
                      name="deliveryMethod"
                      value="standard"
                      checked={deliveryMethod === 'standard'}
                      onChange={handleInputChange}
                      className="accent-sky-600"
                    />
                    <div>
                      <p className="font-bold text-slate-800">Giao Hàng Tiêu Chuẩn</p>
                      <p className="text-[11px] text-slate-500">Dự kiến 2 - 3 ngày làm việc</p>
                    </div>
                  </div>
                  <span className="font-bold text-emerald-600">
                    {orderShippingFee === 0 ? 'Miễn phí' : `${orderShippingFee.toLocaleString('vi-VN')} đ`}
                  </span>
                </label>

                <label className={`flex items-center justify-between p-3.5 rounded-2xl border transition-all ${!expressAvailable
                  ? 'border-slate-200 opacity-50 cursor-not-allowed'
                  : deliveryMethod === 'express'
                    ? 'border-sky-600 bg-sky-50/50 cursor-pointer'
                    : 'border-slate-200 cursor-pointer'
                  }`}>
                  <div className="flex items-center gap-2.5">
                    <input
                      type="radio"
                      name="deliveryMethod"
                      value="express"
                      checked={deliveryMethod === 'express'}
                      onChange={handleInputChange}
                      disabled={!expressAvailable}
                      className="accent-sky-600"
                    />
                    <div>
                      <p className="font-bold text-slate-800">Giao Hỏa Tốc (2 Giờ)</p>
                      <p className="text-[11px] text-slate-500">
                        {expressAvailable
                          ? 'Áp dụng nội thành Hà Nội & TP.HCM'
                          : `Chưa hỗ trợ giao hỏa tốc tới ${formData.province}`}
                      </p>
                    </div>
                  </div>
                  <span className="font-bold text-slate-800">+25.000 đ</span>
                </label>
              </div>
            </div>

            {/* 2. CHỌN PHƯƠNG THỨC THANH TOÁN (ENUM DB) */}
            <div className="bg-white p-6 rounded-3xl border border-slate-200/80 shadow-sm space-y-4">
              <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2 pb-3 border-b border-slate-100">
                <CreditCard className="w-4 h-4 text-sky-600" />
                3. Phương Thức Thanh Toán
              </h3>

              <div className="space-y-3 text-xs">
                {/* COD */}
                <label className={`block p-3.5 rounded-2xl border cursor-pointer transition-all ${formData.paymentMethod === 'cod' ? 'border-sky-600 bg-sky-50/50 shadow-sm' : 'border-slate-200'
                  }`}>
                  <div className="flex items-center gap-3">
                    <input
                      type="radio"
                      name="paymentMethod"
                      value="cod"
                      checked={formData.paymentMethod === 'cod'}
                      onChange={handleInputChange}
                      className="accent-sky-600"
                    />
                    <div>
                      <p className="font-bold text-slate-900">Thanh toán khi nhận hàng (COD)</p>
                      <p className="text-[11px] text-slate-500">Nhận sách và thanh toán tiền mặt trực tiếp</p>
                    </div>
                  </div>
                </label>

                {/* VNPAY */}
                <label className={`block p-3.5 rounded-2xl border cursor-pointer transition-all ${formData.paymentMethod === 'vnpay' ? 'border-sky-600 bg-sky-50/50 shadow-sm' : 'border-slate-200'
                  }`}>
                  <div className="flex items-center gap-3">
                    <input
                      type="radio"
                      name="paymentMethod"
                      value="vnpay"
                      checked={formData.paymentMethod === 'vnpay'}
                      onChange={handleInputChange}
                      className="accent-sky-600"
                    />
                    <div>
                      <p className="font-bold text-slate-900">Cổng VNPAY (QR / ATM / Thẻ Quốc tế)</p>
                      <p className="text-[11px] text-slate-500">Quét mã QR qua app ngân hàng tức thì</p>
                    </div>
                  </div>
                </label>

                {/* MOMO */}
                <label className={`block p-3.5 rounded-2xl border cursor-pointer transition-all ${formData.paymentMethod === 'momo' ? 'border-sky-600 bg-sky-50/50 shadow-sm' : 'border-slate-200'
                  }`}>
                  <div className="flex items-center gap-3">
                    <input
                      type="radio"
                      name="paymentMethod"
                      value="momo"
                      checked={formData.paymentMethod === 'momo'}
                      onChange={handleInputChange}
                      className="accent-sky-600"
                    />
                    <div>
                      <p className="font-bold text-slate-900">Ví Điện Tử MoMo</p>
                      <p className="text-[11px] text-slate-500">Thanh toán bảo mật qua ứng dụng MoMo</p>
                    </div>
                  </div>
                </label>

                {/* CHUYỂN KHOẢN NGÂN HÀNG (manual_bank) */}
                <label className={`block p-3.5 rounded-2xl border cursor-pointer transition-all ${formData.paymentMethod === 'manual_bank' ? 'border-sky-600 bg-sky-50/50 shadow-sm' : 'border-slate-200'
                  }`}>
                  <div className="flex items-center gap-3">
                    <input
                      type="radio"
                      name="paymentMethod"
                      value="manual_bank"
                      checked={formData.paymentMethod === 'manual_bank'}
                      onChange={handleInputChange}
                      className="accent-sky-600"
                    />
                    <div>
                      <p className="font-bold text-slate-900">Chuyển khoản ngân hàng trực tiếp</p>
                      <p className="text-[11px] text-slate-500">Xem STK và VietQR chuyển tiền ngay sau khi đặt</p>
                    </div>
                  </div>

                  {formData.paymentMethod === 'manual_bank' && (
                    <div className="mt-3 p-3 rounded-xl bg-white border border-sky-200 text-[11px] space-y-1 text-slate-700">
                      <p><strong>Ngân hàng:</strong> Vietcombank (CN TP.HCM)</p>
                      <p><strong>Số tài khoản:</strong> 1029384756</p>
                      <p><strong>Chủ tài khoản:</strong> NHA SACH BOOKSTORE</p>
                      <p className="text-sky-600 font-semibold pt-1">
                        * Mã đơn hàng sẽ được hiển thị ở bước tiếp theo để điền vào nội dung chuyển khoản.
                      </p>
                    </div>
                  )}
                </label>
              </div>
            </div>
          </div>

          {/* ================= CỘT 3 (4/12): TÓM TẮT ĐƠN HÀNG & XÁC NHẬN ================= */}
          <div className="lg:col-span-4 space-y-6">
            <div className="bg-white p-6 rounded-3xl border border-slate-200/80 shadow-sm space-y-4">
              <h3 className="text-sm font-bold text-slate-900 pb-3 border-b border-slate-100 flex items-center justify-between">
                <span>Đơn Hàng Của Bạn</span>
                <span className="text-xs text-slate-400 font-normal">({orderCount} cuốn)</span>
              </h3>

              {/* Danh sách sách trong đơn */}
              <div className="max-h-64 overflow-y-auto space-y-3 pr-1 text-xs divide-y divide-slate-100">
                {orderItems.map((item) => (
                  <div key={item.id} className="pt-2 first:pt-0 flex items-center gap-3">
                    <img
                      src={item.imageUrl}
                      alt={item.title}
                      className="w-12 aspect-[3/4] object-cover rounded-lg bg-slate-100 flex-shrink-0"
                    />
                    <div className="flex-1 min-w-0">
                      <p className="font-bold text-slate-800 truncate">{item.title}</p>
                      <p className="text-slate-400">
                        {item.quantity} x {item.salePrice.toLocaleString('vi-VN')} đ
                      </p>
                    </div>
                    <span className="font-black text-slate-900">
                      {(item.salePrice * item.quantity).toLocaleString('vi-VN')} đ
                    </span>
                  </div>
                ))}
              </div>

              {/* Chi tiết tính tiền */}
              <div className="pt-4 border-t border-slate-100 space-y-2 text-xs">
                <div className="flex justify-between text-slate-600">
                  <span>Tạm tính tiền sách:</span>
                  <span className="font-semibold text-slate-800">
                    {orderSubtotal.toLocaleString('vi-VN')} đ
                  </span>
                </div>

                {/* Ô mã giảm giá riêng cho đơn Mua ngay */}
                {isBuyNow && (
                  <div className="space-y-1">
                    <div className="flex gap-2">
                      <input
                        value={couponInput}
                        onChange={(e) => setCouponInput(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') {
                            e.preventDefault();
                            handleApplyBuyNowCoupon();
                          }
                        }}
                        placeholder="Mã giảm giá"
                        aria-label="Mã giảm giá"
                        className="flex-1 min-w-0 px-3 py-2 border border-slate-200 rounded-xl outline-none focus:border-sky-500 uppercase"
                      />
                      <button
                        type="button"
                        onClick={handleApplyBuyNowCoupon}
                        disabled={!couponInput.trim()}
                        className="px-3 py-2 rounded-xl border border-sky-300 text-sky-600 font-bold hover:bg-sky-50 cursor-pointer disabled:opacity-40"
                      >
                        Áp dụng
                      </button>
                    </div>
                    {couponMessage && (
                      <p className={buyNowCoupon ? 'text-emerald-600' : 'text-amber-600'}>{couponMessage}</p>
                    )}
                  </div>
                )}

                {orderDiscount > 0 && (
                  <div className="flex justify-between text-emerald-600 font-bold">
                    <span>Mã giảm giá ({orderCoupon?.code}):</span>
                    <span>-{orderDiscount.toLocaleString('vi-VN')} đ</span>
                  </div>
                )}

                <div className="flex justify-between text-slate-600">
                  <span>Phí giao hàng ({deliveryMethod === 'express' ? 'Hỏa tốc' : 'Tiêu chuẩn'}):</span>
                  <span className="font-semibold text-slate-800">
                    {orderShippingFee + deliveryExtraFee === 0 ? (
                      <span className="text-emerald-600 font-bold">Miễn phí</span>
                    ) : (
                      `${(orderShippingFee + deliveryExtraFee).toLocaleString('vi-VN')} đ`
                    )}
                  </span>
                </div>

                <div className="flex justify-between items-baseline pt-3 border-t border-slate-100 text-sm font-bold text-slate-900">
                  <span>Tổng tiền thanh toán:</span>
                  <span className="text-2xl font-black text-rose-600">
                    {finalPaymentTotal.toLocaleString('vi-VN')} đ
                  </span>
                </div>
              </div>

              {/* Nút bấm xác nhận đặt hàng */}
              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full py-4 bg-sky-600 hover:bg-sky-700 text-white font-extrabold text-sm rounded-2xl transition-all shadow-md shadow-sky-600/25 flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50 hover:scale-[1.02]"
              >
                {isSubmitting ? (
                  <span className="flex items-center gap-2">
                    <span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></span>
                    Đang xử lý đơn hàng...
                  </span>
                ) : (
                  <span>Xác Nhận Đặt Hàng</span>
                )}
              </button>

              <div className="text-[11px] text-slate-400 space-y-1 text-center pt-2">
                <p className="flex items-center justify-center gap-1">
                  <ShieldCheck className="w-3.5 h-3.5 text-emerald-500" />
                  Bảo mật dữ liệu thanh toán 100%
                </p>
                <p className="flex items-center justify-center gap-1">
                  <CheckCircle2 className="w-3.5 h-3.5 text-sky-500" />
                  Cam kết sách chuẩn từ nhà xuất bản
                </p>
              </div>
            </div>
          </div>
        </div>
      </form>
    </div>
  );
}
