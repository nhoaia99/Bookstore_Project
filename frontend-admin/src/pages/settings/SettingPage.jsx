import React, { useState } from 'react';
import {
  Settings,
  Save,
  Store,
  Truck,
  CreditCard,
  Mail,
  Shield,
  Check,
  Building,
  Phone,
  MapPin,
  Clock,
  QrCode,
  Key,
  Bell,
  Send,
  AlertCircle,
  ToggleLeft,
  ToggleRight,
  HelpCircle,
  CheckCircle2
} from 'lucide-react';

export default function SettingPage() {
  const [activeTab, setActiveTab] = useState('store'); // 'store' | 'shipping' | 'payment' | 'email'

  // Tab 1: Cửa hàng
  const [storeInfo, setStoreInfo] = useState({
    storeName: 'BookStore Online - Thế Giới Tri Thức',
    slogan: 'Nâng tầm tri thức - Mở rộng tương lai',
    hotline: '1900 6868',
    email: 'support@bookstore.vn',
    address: 'Số 12, Đường Nguyễn Thị Minh Khai, Phường Bến Nghé, Quận 1, TP. Hồ Chí Minh',
    taxCode: '0318920198',
    workingHours: '08:00 - 21:30 (Thứ 2 - Chủ Nhật)',
  });

  // Tab 2: Vận chuyển
  const [shippingConfig, setShippingConfig] = useState({
    freeShipThreshold: 250000,
    standardFee: 25000,
    expressFee: 45000,
    allowExpress: true,
    partners: {
      ghn: true,
      ghtk: true,
      viettelPost: true,
      vnpost: false,
    },
    packingNote: 'Mọi sách đều được bọc màng co nilon bảo vệ và đệm mút bóng khí chống móp méo 4 góc bìa.',
  });

  // Tab 3: Cổng thanh toán & VietQR
  const [paymentConfig, setPaymentConfig] = useState({
    enableCOD: true,
    maxCodAmount: 3000000,
    // VietQR
    bankName: 'MB Bank (Quân Đội)',
    bankCode: 'MB',
    accountNumber: '999988886666',
    accountOwner: 'NGUYEN QUAN TRI',
    // VNPay
    vnpayEnv: 'sandbox', // 'sandbox' | 'production'
    vnpTmnCode: 'BOOKST01',
    vnpHashSecret: 'RAKFJOWIELKSNDLKASDLK23891723',
    // MoMo
    momoEnv: 'sandbox',
    momoPartnerCode: 'MOMO_BOOKSTORE',
    momoAccessKey: 'AK_MOMO_98213',
    momoSecretKey: 'SK_MOMO_8819230192830192',
  });

  // Tab 4: Email SMTP & Thông báo
  const [emailConfig, setEmailConfig] = useState({
    smtpHost: 'smtp.gmail.com',
    smtpPort: '587',
    smtpUser: 'notifications@bookstore.vn',
    smtpPass: '••••••••••••••••',
    senderName: 'BookStore Thông Báo',
    notifyOnOrderCreated: true,
    notifyOnPaymentSuccess: true,
    notifyOnShipping: true,
    notifyOnRefund: true,
  });

  const [isSaved, setIsSaved] = useState(false);
  const [toastMessage, setToastMessage] = useState(null);

  const showToast = (msg) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3000);
  };

  const handleSaveAll = (e) => {
    e.preventDefault();
    setIsSaved(true);
    showToast('Đã lưu cấu hình hệ thống thành công!');
    setTimeout(() => setIsSaved(false), 2500);
  };

  const handleSendTestEmail = () => {
    showToast(`Đang gửi email kiểm tra đến ${emailConfig.smtpUser}... Gửi thành công!`);
  };

  return (
    <div className="space-y-6 font-sans max-w-5xl">
      {/* Toast Alert */}
      {toastMessage && (
        <div className="fixed bottom-6 right-6 z-50 bg-slate-900 text-white text-xs font-bold px-4 py-3 rounded-2xl shadow-2xl flex items-center gap-2 border border-slate-700 animate-in fade-in duration-200">
          <CheckCircle2 className="w-4 h-4 text-emerald-400" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight">
            Cài Đặt Hệ Thống & Cấu Hình Cửa Hàng
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
            Tùy biến tham số nhà sách trực tuyến, vận chuyển, cổng thanh toán VietQR và email thông báo
          </p>
        </div>

        <button
          type="button"
          onClick={handleSaveAll}
          className="px-5 py-2.5 rounded-xl bg-sky-600 hover:bg-sky-700 text-white font-bold text-xs shadow-md shadow-sky-600/20 transition-all flex items-center gap-2 cursor-pointer self-start sm:self-auto"
        >
          <Save className="w-4 h-4" />
          <span>Lưu Toàn Bộ Cài Đặt</span>
        </button>
      </div>

      {/* ========================================================= */}
      {/* THANH TABS ĐIỀU HƯỚNG CÀI ĐẶT */}
      {/* ========================================================= */}
      <div className="flex border-b border-slate-200 bg-white rounded-2xl px-4 shadow-2xs overflow-x-auto text-xs font-bold">
        <button
          type="button"
          onClick={() => setActiveTab('store')}
          className={`py-3.5 px-4 border-b-2 flex items-center gap-2 cursor-pointer transition-all ${
            activeTab === 'store'
              ? 'border-sky-600 text-sky-600'
              : 'border-transparent text-slate-400 hover:text-slate-700'
          }`}
        >
          <Store className="w-4 h-4" />
          <span>1. Cửa Hàng & Thương Hiệu</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('shipping')}
          className={`py-3.5 px-4 border-b-2 flex items-center gap-2 cursor-pointer transition-all ${
            activeTab === 'shipping'
              ? 'border-sky-600 text-sky-600'
              : 'border-transparent text-slate-400 hover:text-slate-700'
          }`}
        >
          <Truck className="w-4 h-4" />
          <span>2. Vận Chuyển & Giao Hàng</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('payment')}
          className={`py-3.5 px-4 border-b-2 flex items-center gap-2 cursor-pointer transition-all ${
            activeTab === 'payment'
              ? 'border-sky-600 text-sky-600'
              : 'border-transparent text-slate-400 hover:text-slate-700'
          }`}
        >
          <CreditCard className="w-4 h-4" />
          <span>3. Cổng Thanh Toán & VietQR</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('email')}
          className={`py-3.5 px-4 border-b-2 flex items-center gap-2 cursor-pointer transition-all ${
            activeTab === 'email'
              ? 'border-sky-600 text-sky-600'
              : 'border-transparent text-slate-400 hover:text-slate-700'
          }`}
        >
          <Mail className="w-4 h-4" />
          <span>4. Email SMTP & Thông Báo</span>
        </button>
      </div>

      {/* ========================================================= */}
      {/* TAB CONTENT CONTAINER */}
      {/* ========================================================= */}
      <form onSubmit={handleSaveAll} className="space-y-6">
        {/* TAB 1: CỬA HÀNG & THƯƠNG HIỆU */}
        {activeTab === 'store' && (
          <div className="p-6 rounded-3xl bg-white border border-slate-200/80 shadow-xs space-y-6 animate-in fade-in">
            <div className="flex items-center gap-2.5 pb-4 border-b border-slate-100">
              <div className="p-2 rounded-xl bg-sky-50 text-sky-600">
                <Store className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-sm font-black text-slate-900">Thông Tin Cửa Hàng & Pháp Nhân</h3>
                <p className="text-xs text-slate-400">Hiển thị trên hóa đơn bán hàng và chân trang website Client</p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
              <div>
                <label className="font-bold text-slate-700 block mb-1">
                  Tên Thương Hiệu Sàn Sách <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  value={storeInfo.storeName}
                  onChange={(e) => setStoreInfo({ ...storeInfo, storeName: e.target.value })}
                  className="w-full p-2.5 rounded-xl border border-slate-200 text-slate-800 outline-none focus:border-sky-500"
                />
              </div>

              <div>
                <label className="font-bold text-slate-700 block mb-1">Slogan Thương Hiệu</label>
                <input
                  type="text"
                  value={storeInfo.slogan}
                  onChange={(e) => setStoreInfo({ ...storeInfo, slogan: e.target.value })}
                  className="w-full p-2.5 rounded-xl border border-slate-200 text-slate-800 outline-none focus:border-sky-500"
                />
              </div>

              <div>
                <label className="font-bold text-slate-700 block mb-1">
                  Hotline Hỗ Trợ Đặt Hàng <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  value={storeInfo.hotline}
                  onChange={(e) => setStoreInfo({ ...storeInfo, hotline: e.target.value })}
                  className="w-full p-2.5 rounded-xl border border-slate-200 text-slate-800 outline-none focus:border-sky-500 font-mono"
                />
              </div>

              <div>
                <label className="font-bold text-slate-700 block mb-1">
                  Email Chăm Sóc Khách Hàng <span className="text-rose-500">*</span>
                </label>
                <input
                  type="email"
                  value={storeInfo.email}
                  onChange={(e) => setStoreInfo({ ...storeInfo, email: e.target.value })}
                  className="w-full p-2.5 rounded-xl border border-slate-200 text-slate-800 outline-none focus:border-sky-500"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="font-bold text-slate-700 block mb-1">
                  Địa Chỉ Kho Tổng & Văn Phòng Điều Hành <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  value={storeInfo.address}
                  onChange={(e) => setStoreInfo({ ...storeInfo, address: e.target.value })}
                  className="w-full p-2.5 rounded-xl border border-slate-200 text-slate-800 outline-none focus:border-sky-500"
                />
              </div>

              <div>
                <label className="font-bold text-slate-700 block mb-1">Mã Số Thuế Doanh Nghiệp</label>
                <input
                  type="text"
                  value={storeInfo.taxCode}
                  onChange={(e) => setStoreInfo({ ...storeInfo, taxCode: e.target.value })}
                  className="w-full p-2.5 rounded-xl border border-slate-200 text-slate-800 outline-none focus:border-sky-500 font-mono"
                />
              </div>

              <div>
                <label className="font-bold text-slate-700 block mb-1">Thời Gian Làm Việc Tiếp Nhận Đơn</label>
                <input
                  type="text"
                  value={storeInfo.workingHours}
                  onChange={(e) => setStoreInfo({ ...storeInfo, workingHours: e.target.value })}
                  className="w-full p-2.5 rounded-xl border border-slate-200 text-slate-800 outline-none focus:border-sky-500"
                />
              </div>
            </div>
          </div>
        )}

        {/* TAB 2: VẬN CHUYỂN & GIAO HÀNG */}
        {activeTab === 'shipping' && (
          <div className="p-6 rounded-3xl bg-white border border-slate-200/80 shadow-xs space-y-6 animate-in fade-in">
            <div className="flex items-center gap-2.5 pb-4 border-b border-slate-100">
              <div className="p-2 rounded-xl bg-indigo-50 text-indigo-600">
                <Truck className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-sm font-black text-slate-900">Cấu Hình Cước Phí Vận Chuyển & Freeship</h3>
                <p className="text-xs text-slate-400">Thiết lập ngưỡng miễn phí giao hàng và tích hợp đối tác vận chuyển</p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
              <div className="p-4 rounded-2xl bg-indigo-50/40 border border-indigo-100">
                <label className="font-bold text-indigo-900 block mb-1">
                  Ngưỡng Đơn Hàng Miễn Phí Vận Chuyển (VNĐ)
                </label>
                <input
                  type="number"
                  value={shippingConfig.freeShipThreshold}
                  onChange={(e) =>
                    setShippingConfig({ ...shippingConfig, freeShipThreshold: Number(e.target.value) })
                  }
                  className="w-full p-2.5 rounded-xl border border-indigo-200 bg-white font-black text-slate-900 outline-none focus:border-indigo-500 text-sm"
                />
                <span className="text-[11px] text-indigo-700 mt-1 block">
                  Đơn hàng có tổng tiền sách ≥ {shippingConfig.freeShipThreshold.toLocaleString('vi-VN')} đ sẽ được miễn phí ship tiêu chuẩn.
                </span>
              </div>

              <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200">
                <label className="font-bold text-slate-700 block mb-1">
                  Cước Phí Vận Chuyển Tiêu Chuẩn (VNĐ)
                </label>
                <input
                  type="number"
                  value={shippingConfig.standardFee}
                  onChange={(e) =>
                    setShippingConfig({ ...shippingConfig, standardFee: Number(e.target.value) })
                  }
                  className="w-full p-2.5 rounded-xl border border-slate-200 bg-white font-black text-slate-900 outline-none focus:border-sky-500 text-sm"
                />
                <span className="text-[11px] text-slate-400 mt-1 block">
                  Áp dụng cho mọi đơn hàng dưới ngưỡng Freeship trên toàn quốc.
                </span>
              </div>
            </div>

            {/* Bật tắt đơn vị vận chuyển */}
            <div className="space-y-3 pt-2">
              <label className="font-bold text-slate-800 text-xs block uppercase tracking-wider">
                Đối Tác Vận Chuyển Được Bật Sẵn:
              </label>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                <label className="p-3 rounded-2xl border border-slate-200 bg-slate-50/60 flex items-center justify-between cursor-pointer">
                  <span className="font-bold text-slate-800">GHN Express</span>
                  <input
                    type="checkbox"
                    checked={shippingConfig.partners.ghn}
                    onChange={(e) =>
                      setShippingConfig({
                        ...shippingConfig,
                        partners: { ...shippingConfig.partners, ghn: e.target.checked },
                      })
                    }
                    className="w-4 h-4 text-sky-600 rounded"
                  />
                </label>

                <label className="p-3 rounded-2xl border border-slate-200 bg-slate-50/60 flex items-center justify-between cursor-pointer">
                  <span className="font-bold text-slate-800">Giao Hàng Tiết Kiệm</span>
                  <input
                    type="checkbox"
                    checked={shippingConfig.partners.ghtk}
                    onChange={(e) =>
                      setShippingConfig({
                        ...shippingConfig,
                        partners: { ...shippingConfig.partners, ghtk: e.target.checked },
                      })
                    }
                    className="w-4 h-4 text-sky-600 rounded"
                  />
                </label>

                <label className="p-3 rounded-2xl border border-slate-200 bg-slate-50/60 flex items-center justify-between cursor-pointer">
                  <span className="font-bold text-slate-800">Viettel Post</span>
                  <input
                    type="checkbox"
                    checked={shippingConfig.partners.viettelPost}
                    onChange={(e) =>
                      setShippingConfig({
                        ...shippingConfig,
                        partners: { ...shippingConfig.partners, viettelPost: e.target.checked },
                      })
                    }
                    className="w-4 h-4 text-sky-600 rounded"
                  />
                </label>

                <label className="p-3 rounded-2xl border border-slate-200 bg-slate-50/60 flex items-center justify-between cursor-pointer">
                  <span className="font-bold text-slate-800">VNPost Bưu Điện</span>
                  <input
                    type="checkbox"
                    checked={shippingConfig.partners.vnpost}
                    onChange={(e) =>
                      setShippingConfig({
                        ...shippingConfig,
                        partners: { ...shippingConfig.partners, vnpost: e.target.checked },
                      })
                    }
                    className="w-4 h-4 text-sky-600 rounded"
                  />
                </label>
              </div>
            </div>

            {/* Hướng dẫn đóng gói */}
            <div>
              <label className="font-bold text-slate-700 block mb-1 text-xs">
                Quy Chuẩn Đóng Gói Sách Bắt Buộc Tại Kho
              </label>
              <textarea
                rows={2}
                value={shippingConfig.packingNote}
                onChange={(e) => setShippingConfig({ ...shippingConfig, packingNote: e.target.value })}
                className="w-full p-2.5 rounded-xl border border-slate-200 text-xs text-slate-800 outline-none focus:border-sky-500"
              />
            </div>
          </div>
        )}

        {/* TAB 3: CỔNG THANH TOÁN & VIETQR */}
        {activeTab === 'payment' && (
          <div className="p-6 rounded-3xl bg-white border border-slate-200/80 shadow-xs space-y-6 animate-in fade-in">
            <div className="flex items-center gap-2.5 pb-4 border-b border-slate-100">
              <div className="p-2 rounded-xl bg-emerald-50 text-emerald-600">
                <CreditCard className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-sm font-black text-slate-900">Cổng Thanh Toán & Ngân Hàng Tự Động</h3>
                <p className="text-xs text-slate-400">Cấu hình VietQR Napas247, VNPay QR, Ví MoMo và COD</p>
              </div>
            </div>

            {/* 1. Ngân Hàng VietQR */}
            <div className="p-4 rounded-2xl bg-emerald-50/40 border border-emerald-200/70 space-y-4">
              <div className="flex items-center gap-2">
                <QrCode className="w-4 h-4 text-emerald-700" />
                <h4 className="text-xs font-black text-emerald-900 uppercase tracking-wider">
                  Tài Khoản Nhận Chuyển Khoản Qua VietQR Tự Động
                </h4>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                <div>
                  <label className="font-bold text-slate-700 block mb-1">Ngân Hàng Tiếp Nhận</label>
                  <input
                    type="text"
                    value={paymentConfig.bankName}
                    onChange={(e) => setPaymentConfig({ ...paymentConfig, bankName: e.target.value })}
                    className="w-full p-2 rounded-xl border border-emerald-200 bg-white font-semibold text-slate-800"
                  />
                </div>

                <div>
                  <label className="font-bold text-slate-700 block mb-1">Số Tài Khoản Nhận</label>
                  <input
                    type="text"
                    value={paymentConfig.accountNumber}
                    onChange={(e) => setPaymentConfig({ ...paymentConfig, accountNumber: e.target.value })}
                    className="w-full p-2 rounded-xl border border-emerald-200 bg-white font-mono font-bold text-slate-900"
                  />
                </div>

                <div>
                  <label className="font-bold text-slate-700 block mb-1">Tên Chủ Tài Khoản (In hoa)</label>
                  <input
                    type="text"
                    value={paymentConfig.accountOwner}
                    onChange={(e) => setPaymentConfig({ ...paymentConfig, accountOwner: e.target.value })}
                    className="w-full p-2 rounded-xl border border-emerald-200 bg-white font-mono font-bold text-slate-900 uppercase"
                  />
                </div>
              </div>
            </div>

            {/* 2. Cấu hình VNPay & MoMo */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
              {/* VNPay */}
              <div className="p-4 rounded-2xl bg-blue-50/40 border border-blue-200/70 space-y-3">
                <div className="flex items-center justify-between">
                  <h4 className="font-black text-blue-900">Cổng VNPay QR / Thẻ ATM</h4>
                  <select
                    value={paymentConfig.vnpayEnv}
                    onChange={(e) => setPaymentConfig({ ...paymentConfig, vnpayEnv: e.target.value })}
                    className="px-2 py-1 rounded-lg border border-blue-200 bg-white text-[11px] font-bold text-blue-700"
                  >
                    <option value="sandbox">Sandbox (Thử nghiệm)</option>
                    <option value="production">Production (Thật)</option>
                  </select>
                </div>
                <div>
                  <label className="font-bold text-slate-600 block mb-1">VNPAY TMN Code</label>
                  <input
                    type="text"
                    value={paymentConfig.vnpTmnCode}
                    onChange={(e) => setPaymentConfig({ ...paymentConfig, vnpTmnCode: e.target.value })}
                    className="w-full p-2 rounded-xl border border-blue-200 bg-white font-mono"
                  />
                </div>
                <div>
                  <label className="font-bold text-slate-600 block mb-1">VNPAY Hash Secret Key</label>
                  <input
                    type="password"
                    value={paymentConfig.vnpHashSecret}
                    onChange={(e) => setPaymentConfig({ ...paymentConfig, vnpHashSecret: e.target.value })}
                    className="w-full p-2 rounded-xl border border-blue-200 bg-white font-mono"
                  />
                </div>
              </div>

              {/* MoMo */}
              <div className="p-4 rounded-2xl bg-pink-50/40 border border-pink-200/70 space-y-3">
                <div className="flex items-center justify-between">
                  <h4 className="font-black text-pink-900">Cổng Ví Điện Tử MoMo</h4>
                  <select
                    value={paymentConfig.momoEnv}
                    onChange={(e) => setPaymentConfig({ ...paymentConfig, momoEnv: e.target.value })}
                    className="px-2 py-1 rounded-lg border border-pink-200 bg-white text-[11px] font-bold text-pink-700"
                  >
                    <option value="sandbox">Sandbox (Thử nghiệm)</option>
                    <option value="production">Production (Thật)</option>
                  </select>
                </div>
                <div>
                  <label className="font-bold text-slate-600 block mb-1">Partner Code</label>
                  <input
                    type="text"
                    value={paymentConfig.momoPartnerCode}
                    onChange={(e) => setPaymentConfig({ ...paymentConfig, momoPartnerCode: e.target.value })}
                    className="w-full p-2 rounded-xl border border-pink-200 bg-white font-mono"
                  />
                </div>
                <div>
                  <label className="font-bold text-slate-600 block mb-1">Secret Key</label>
                  <input
                    type="password"
                    value={paymentConfig.momoSecretKey}
                    onChange={(e) => setPaymentConfig({ ...paymentConfig, momoSecretKey: e.target.value })}
                    className="w-full p-2 rounded-xl border border-pink-200 bg-white font-mono"
                  />
                </div>
              </div>
            </div>

            {/* COD Option */}
            <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 flex items-center justify-between">
              <div>
                <p className="font-bold text-slate-900 text-xs">Cho Phép Thanh Toán Khi Nhận Hàng (COD)</p>
                <p className="text-[11px] text-slate-500">Khách nhận sách và thanh toán tiền mặt cho shipper</p>
              </div>
              <input
                type="checkbox"
                checked={paymentConfig.enableCOD}
                onChange={(e) => setPaymentConfig({ ...paymentConfig, enableCOD: e.target.checked })}
                className="w-4 h-4 text-sky-600 rounded cursor-pointer"
              />
            </div>
          </div>
        )}

        {/* TAB 4: EMAIL SMTP & THÔNG BÁO TỰ ĐỘNG */}
        {activeTab === 'email' && (
          <div className="p-6 rounded-3xl bg-white border border-slate-200/80 shadow-xs space-y-6 animate-in fade-in">
            <div className="flex items-center justify-between pb-4 border-b border-slate-100 flex-wrap gap-3">
              <div className="flex items-center gap-2.5">
                <div className="p-2 rounded-xl bg-amber-50 text-amber-600">
                  <Mail className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-sm font-black text-slate-900">Máy Chủ Gửi Mail (SMTP) & Sự Kiện Tự Động</h3>
                  <p className="text-xs text-slate-400">Gửi hóa đơn, thông báo đơn hàng và mã theo dõi bưu kiện cho khách</p>
                </div>
              </div>

              <button
                type="button"
                onClick={handleSendTestEmail}
                className="px-3.5 py-1.5 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-700 font-bold text-xs inline-flex items-center gap-1.5 transition-colors cursor-pointer"
              >
                <Send className="w-3.5 h-3.5 text-slate-500" />
                <span>Gửi Thử Nghiệm</span>
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 text-xs">
              <div className="sm:col-span-2">
                <label className="font-bold text-slate-700 block mb-1">Máy Chủ SMTP (Host)</label>
                <input
                  type="text"
                  value={emailConfig.smtpHost}
                  onChange={(e) => setEmailConfig({ ...emailConfig, smtpHost: e.target.value })}
                  className="w-full p-2.5 rounded-xl border border-slate-200 font-mono"
                />
              </div>

              <div>
                <label className="font-bold text-slate-700 block mb-1">Cổng SMTP (Port)</label>
                <input
                  type="text"
                  value={emailConfig.smtpPort}
                  onChange={(e) => setEmailConfig({ ...emailConfig, smtpPort: e.target.value })}
                  className="w-full p-2.5 rounded-xl border border-slate-200 font-mono"
                />
              </div>

              <div>
                <label className="font-bold text-slate-700 block mb-1">Tên Người Gửi</label>
                <input
                  type="text"
                  value={emailConfig.senderName}
                  onChange={(e) => setEmailConfig({ ...emailConfig, senderName: e.target.value })}
                  className="w-full p-2.5 rounded-xl border border-slate-200"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="font-bold text-slate-700 block mb-1">Tài Khoản Email SMTP</label>
                <input
                  type="email"
                  value={emailConfig.smtpUser}
                  onChange={(e) => setEmailConfig({ ...emailConfig, smtpUser: e.target.value })}
                  className="w-full p-2.5 rounded-xl border border-slate-200"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="font-bold text-slate-700 block mb-1">Mật Khẩu Ứng Dụng (App Password)</label>
                <input
                  type="password"
                  value={emailConfig.smtpPass}
                  onChange={(e) => setEmailConfig({ ...emailConfig, smtpPass: e.target.value })}
                  className="w-full p-2.5 rounded-xl border border-slate-200 font-mono"
                />
              </div>
            </div>

            {/* Các tùy chọn kích hoạt email */}
            <div className="space-y-3 pt-2">
              <label className="font-bold text-slate-800 text-xs block uppercase tracking-wider">
                Sự Kiện Kích Hoạt Gửi Email Tự Động Cho Khách Hàng:
              </label>

              <div className="space-y-2 text-xs">
                <label className="p-3 rounded-2xl border border-slate-200 bg-slate-50/60 flex items-center justify-between cursor-pointer">
                  <div>
                    <p className="font-bold text-slate-900">Khi khách đặt hàng thành công</p>
                    <p className="text-[11px] text-slate-400">Gửi tóm tắt đơn hàng và hướng dẫn thanh toán nếu là chuyển khoản</p>
                  </div>
                  <input
                    type="checkbox"
                    checked={emailConfig.notifyOnOrderCreated}
                    onChange={(e) =>
                      setEmailConfig({ ...emailConfig, notifyOnOrderCreated: e.target.checked })
                    }
                    className="w-4 h-4 text-sky-600 rounded"
                  />
                </label>

                <label className="p-3 rounded-2xl border border-slate-200 bg-slate-50/60 flex items-center justify-between cursor-pointer">
                  <div>
                    <p className="font-bold text-slate-900">Khi thanh toán trực tuyến được xác nhận khớp lệnh</p>
                    <p className="text-[11px] text-slate-400">Gửi hóa đơn điện tử xác nhận đã trả tiền qua VNPay/MoMo/VietQR</p>
                  </div>
                  <input
                    type="checkbox"
                    checked={emailConfig.notifyOnPaymentSuccess}
                    onChange={(e) =>
                      setEmailConfig({ ...emailConfig, notifyOnPaymentSuccess: e.target.checked })
                    }
                    className="w-4 h-4 text-sky-600 rounded"
                  />
                </label>

                <label className="p-3 rounded-2xl border border-slate-200 bg-slate-50/60 flex items-center justify-between cursor-pointer">
                  <div>
                    <p className="font-bold text-slate-900">Khi bưu tá lấy hàng (Đơn đang giao)</p>
                    <p className="text-[11px] text-slate-400">Gửi mã tracking vận đơn kèm link theo dõi hành trình giao sách</p>
                  </div>
                  <input
                    type="checkbox"
                    checked={emailConfig.notifyOnShipping}
                    onChange={(e) =>
                      setEmailConfig({ ...emailConfig, notifyOnShipping: e.target.checked })
                    }
                    className="w-4 h-4 text-sky-600 rounded"
                  />
                </label>
              </div>
            </div>
          </div>
        )}

        {/* Nút lưu cuối trang */}
        <div className="flex items-center justify-between pt-2">
          {isSaved && (
            <span className="text-xs text-emerald-600 font-bold flex items-center gap-1 animate-in fade-in">
              <Check className="w-4 h-4" /> Đã lưu cấu hình hệ thống thành công!
            </span>
          )}
          <button
            type="submit"
            className="ml-auto px-6 py-2.5 rounded-xl bg-sky-600 hover:bg-sky-700 text-white font-bold text-xs shadow-md shadow-sky-600/25 transition-all flex items-center gap-2 cursor-pointer"
          >
            <Save className="w-4 h-4" />
            <span>Lưu Thay Đổi Cài Đặt</span>
          </button>
        </div>
      </form>
    </div>
  );
}
