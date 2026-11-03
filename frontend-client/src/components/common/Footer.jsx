import React from 'react';
import { Link } from 'react-router-dom';
import { BookOpen, Mail, Phone, MapPin, ShieldCheck, Truck, RotateCcw, CreditCard } from 'lucide-react';

export default function Footer() {
  return (
    <footer className="bg-slate-900 text-slate-300 font-sans mt-auto">
      {/* 1. POLICY HIGHLIGHTS BAR */}
      <div className="border-b border-slate-800 bg-slate-950/50 py-8">
        <div className="max-w-7xl mx-auto px-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 rounded-xl bg-sky-500/10 text-sky-400 flex items-center justify-center flex-shrink-0">
              <Truck className="w-6 h-6" />
            </div>
            <div>
              <h4 className="text-sm font-bold text-white">Giao Hàng Toàn Quốc</h4>
              <p className="text-xs text-slate-400">Miễn phí cho đơn từ 250.000đ</p>
            </div>
          </div>

          <div className="flex items-center gap-4">
            <div className="w-12 h-12 rounded-xl bg-emerald-500/10 text-emerald-400 flex items-center justify-center flex-shrink-0">
              <ShieldCheck className="w-6 h-6" />
            </div>
            <div>
              <h4 className="text-sm font-bold text-white">100% Sách Chính Hãng</h4>
              <p className="text-xs text-slate-400">Nguồn gốc rõ ràng từ NXB uy tín</p>
            </div>
          </div>

          <div className="flex items-center gap-4">
            <div className="w-12 h-12 rounded-xl bg-amber-500/10 text-amber-400 flex items-center justify-center flex-shrink-0">
              <RotateCcw className="w-6 h-6" />
            </div>
            <div>
              <h4 className="text-sm font-bold text-white">Đổi Trả Dễ Dàng</h4>
              <p className="text-xs text-slate-400">Trong vòng 7 ngày nếu lỗi in ấn</p>
            </div>
          </div>

          <div className="flex items-center gap-4">
            <div className="w-12 h-12 rounded-xl bg-purple-500/10 text-purple-400 flex items-center justify-center flex-shrink-0">
              <CreditCard className="w-6 h-6" />
            </div>
            <div>
              <h4 className="text-sm font-bold text-white">Thanh Toán Linh Hoạt</h4>
              <p className="text-xs text-slate-400">COD, VNPay, MoMo, ZaloPay</p>
            </div>
          </div>
        </div>
      </div>

      {/* 2. MAIN FOOTER CONTENT */}
      <div className="max-w-7xl mx-auto px-4 py-12 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-8">
        {/* Cột 1: Thông tin thương hiệu */}
        <div className="lg:col-span-2">
          <Link to="/" className="flex items-center gap-2.5 mb-4 group">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-sky-500 to-indigo-600 flex items-center justify-center text-white">
              <BookOpen className="w-5 h-5" />
            </div>
            <span className="text-2xl font-black text-white">
              Book<span className="text-sky-400">Store</span>
            </span>
          </Link>
          <p className="text-xs text-slate-400 leading-relaxed mb-4 pr-6">
            BookStore là nền tảng thương mại điện tử chuyên cung cấp hàng chục ngàn đầu sách văn học, kinh tế, tâm lý, kỹ năng và thiếu nhi chính hãng với trải nghiệm mua sắm tiện lợi và giao hàng nhanh chóng.
          </p>

          <div className="space-y-2 text-xs text-slate-400">
            <p className="flex items-center gap-2">
              <MapPin className="w-4 h-4 text-sky-400 flex-shrink-0" />
              <span>123 Đường Sách, Phường Bến Nghé, Quận 1, TP. Hồ Chí Minh</span>
            </p>
            <p className="flex items-center gap-2">
              <Phone className="w-4 h-4 text-sky-400 flex-shrink-0" />
              <span>Hotline CSKH: 1900 6868 (8:00 - 21:00)</span>
            </p>
            <p className="flex items-center gap-2">
              <Mail className="w-4 h-4 text-sky-400 flex-shrink-0" />
              <span>Email hỗ trợ: support@bookstore.vn</span>
            </p>
          </div>
        </div>

        {/* Cột 2: Dịch vụ & Hỗ trợ */}
        <div>
          <h4 className="text-sm font-bold text-white mb-4 uppercase tracking-wider">Khám Phá & Hỗ Trợ</h4>
          <ul className="space-y-2 text-xs">
            <li><Link to="/about" className="hover:text-sky-400 transition-colors">Giới thiệu BookStore</Link></li>
            <li><Link to="/contact" className="hover:text-sky-400 transition-colors">Liên hệ & Góp ý</Link></li>
            <li><Link to="/promotions" className="hover:text-sky-400 transition-colors">Kho voucher & Khuyến mãi</Link></li>
            <li><Link to="/authors" className="hover:text-sky-400 transition-colors">Danh bạ tác giả</Link></li>
            <li><Link to="/publishers" className="hover:text-sky-400 transition-colors">Nhà xuất bản đối tác</Link></li>
            <li><Link to="/tracking" className="hover:text-sky-400 transition-colors">Tra cứu đơn hàng</Link></li>
            <li><Link to="/policy/shipping" className="hover:text-sky-400 transition-colors">Chính sách giao hàng</Link></li>
            <li><Link to="/policy/return" className="hover:text-sky-400 transition-colors">Chính sách đổi trả - hoàn tiền</Link></li>
          </ul>
        </div>

        {/* Cột 3: Danh mục nổi bật */}
        <div>
          <h4 className="text-sm font-bold text-white mb-4 uppercase tracking-wider">Danh Mục Sách</h4>
          <ul className="space-y-2 text-xs">
            <li><Link to="/category/sach-kinh-te" className="hover:text-sky-400 transition-colors">Sách Kinh Tế</Link></li>
            <li><Link to="/category/sach-van-hoc" className="hover:text-sky-400 transition-colors">Sách Văn Học</Link></li>
            <li><Link to="/category/sach-ky-nang-song-dep" className="hover:text-sky-400 transition-colors">Kỹ Năng - Sống Đẹp</Link></li>
            <li><Link to="/category/sach-thieu-nhi" className="hover:text-sky-400 transition-colors">Sách Thiếu Nhi</Link></li>
            <li><Link to="/category/sach-ngoai-ngu-tin-hoc" className="hover:text-sky-400 transition-colors">Sách Ngoại Ngữ & CNTT</Link></li>
          </ul>
        </div>

        {/* Cột 4: Đăng ký nhận tin & Thanh toán */}
        <div>
          <h4 className="text-sm font-bold text-white mb-4 uppercase tracking-wider">Đăng Ký Nhận Tin</h4>
          <p className="text-xs text-slate-400 mb-3">
            Nhận thông báo sách mới ra mắt và mã giảm giá độc quyền.
          </p>
          <form onSubmit={(e) => { e.preventDefault(); alert('Cảm ơn bạn đã đăng ký nhận tin!'); }} className="space-y-2 mb-4">
            <input
              type="email"
              placeholder="Nhập email của bạn..."
              required
              className="w-full px-3 py-2 text-xs bg-slate-800 text-white rounded-lg border border-slate-700 focus:outline-none focus:border-sky-500"
            />
            <button
              type="submit"
              className="w-full bg-sky-600 hover:bg-sky-700 text-white text-xs font-bold py-2 rounded-lg transition-colors"
            >
              Đăng Ký Ngay
            </button>
          </form>

          <h5 className="text-[11px] font-bold text-slate-400 uppercase mb-2">Phương thức thanh toán</h5>
          <div className="flex items-center gap-2">
            <span className="px-2 py-1 bg-slate-800 rounded text-[10px] font-bold text-slate-300 border border-slate-700">COD</span>
            <span className="px-2 py-1 bg-slate-800 rounded text-[10px] font-bold text-rose-400 border border-slate-700">MoMo</span>
            <span className="px-2 py-1 bg-slate-800 rounded text-[10px] font-bold text-sky-400 border border-slate-700">VNPay</span>
            <span className="px-2 py-1 bg-slate-800 rounded text-[10px] font-bold text-blue-400 border border-slate-700">ZaloPay</span>
          </div>
        </div>
      </div>

      {/* 3. COPYRIGHT */}
      <div className="border-t border-slate-800 py-4 text-center text-xs text-slate-500">
        <p>© 2026 BookStore Inc. Tất cả quyền được bảo lưu. Dự án môn Lập trình Web Java & React.</p>
      </div>
    </footer>
  );
}
