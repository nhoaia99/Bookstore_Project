import React from 'react';
import { Link } from 'react-router-dom';
import {
  Search,
  Truck,
  Package,
  HelpCircle,
  Clock,
  CheckCircle2,
  AlertCircle,
  ArrowRight,
  PhoneCall,
  User,
  ShieldCheck
} from 'lucide-react';
import StaticPageLayout from './StaticPageLayout';

export default function OrderGuidePage() {
  const ORDER_STATUS_EXPLANATION = [
    {
      status: 'Chờ duyệt đơn (Pending)',
      desc: 'Đơn hàng mới tạo thành công trên hệ thống. Nhân viên thủ thư đang tiến hành kiểm tra lượng tồn kho và đối soát thanh toán.',
      badge: 'bg-amber-50 text-amber-700 border-amber-200',
    },
    {
      status: 'Đã xác nhận & đóng gói',
      desc: 'Sách đã được nhân viên lấy ra khỏi kệ, bọc màng co bảo vệ và đóng thùng carton, dán mã vận đơn chờ bưu tá.',
      badge: 'bg-sky-50 text-sky-700 border-sky-200',
    },
    {
      status: 'Đang vận chuyển (Shipping)',
      desc: 'Kiện sách đã được bàn giao cho hãng vận chuyển (GHTK, Viettel Post...). Đơn hàng đang di chuyển qua các bưu cục trung chuyển.',
      badge: 'bg-indigo-50 text-indigo-700 border-indigo-200',
    },
    {
      status: 'Giao hàng thành công (Completed)',
      desc: 'Khách hàng đã nhận được kiện sách nguyên vẹn và hoàn tất ký nhận / thanh toán tiền thu hộ COD.',
      badge: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    },
    {
      status: 'Đã hủy đơn (Cancelled)',
      desc: 'Đơn hàng đã bị hủy theo yêu cầu của quý khách hoặc do hết hàng đột xuất từ NXB.',
      badge: 'bg-rose-50 text-rose-700 border-rose-200',
    },
  ];

  const FAQS = [
    {
      q: 'Tôi có thể tìm Mã đơn hàng (Order Code) ở đâu?',
      a: 'Mã đơn hàng có định dạng như "DH-20261027-01", được hiển thị ngay tại trang Đặt Hàng Thành Công, đồng thời được gửi về địa chỉ Email và tin nhắn SMS số điện thoại quý khách đã đăng ký.',
    },
    {
      q: 'Tôi không tạo tài khoản BookStore thì có tra cứu được không?',
      a: 'Hoàn toàn được! Quý khách chỉ cần truy cập vào mục Tra Cứu Đơn Hàng trên Header, nhập chính xác Mã đơn hàng và Số điện thoại nhận hàng là có thể xem toàn bộ lộ trình di chuyển của bưu kiện.',
    },
    {
      q: 'Nếu tôi cần thay đổi địa chỉ hoặc số điện thoại nhận hàng thì làm thế nào?',
      a: 'Nếu đơn hàng đang ở trạng thái "Chờ duyệt đơn", quý khách có thể bấm Hủy đơn và đặt lại, hoặc liên hệ ngay hotline 1900 6868 để nhân viên hỗ trợ cập nhật địa chỉ mới trước khi đơn hàng xuất kho.',
    },
    {
      q: 'Bưu tá gọi giao hàng nhưng tôi bận không có nhà thì xử lý thế nào?',
      a: 'Nhân viên giao hàng sẽ tự động lưu kho và liên hệ giao lại cho quý khách tối đa 3 lần vào các khung giờ tiếp theo. Bạn cũng có thể nhờ người thân nhận hộ.',
    },
  ];

  return (
    <StaticPageLayout
      title="Hướng Dẫn Tra Cứu Đơn Hàng"
      description="Các bước theo dõi lộ trình vận chuyển, kiểm tra tình trạng kiện sách và xử lý các vấn đề phát sinh khi giao nhận."
    >
      {/* 1. HAI PHƯƠNG THỨC TRA CỨU */}
      <section className="space-y-4">
        <div className="flex items-center gap-2 text-sky-600 text-xs font-bold uppercase tracking-wider">
          <Search className="w-4 h-4" />
          <span>Hướng Dẫn Theo Dõi</span>
        </div>
        <h2 className="text-xl font-black text-slate-900 tracking-tight">
          2 Cách Tra Cứu Đơn Hàng Nhanh Chóng Tại BookStore
        </h2>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
          {/* Cách 1: Đã đăng nhập */}
          <div className="p-5 rounded-2xl border border-slate-200/80 bg-slate-50/50 space-y-3">
            <div className="flex items-center gap-2.5 font-bold text-slate-900 text-sm">
              <div className="w-8 h-8 rounded-xl bg-sky-600 text-white flex items-center justify-center">
                <User className="w-4 h-4" />
              </div>
              <span>Cách 1: Khách Hàng Đã Đăng Nhập</span>
            </div>
            <ol className="list-decimal pl-5 space-y-1.5 text-slate-600 leading-relaxed">
              <li>Đăng nhập vào tài khoản BookStore của bạn.</li>
              <li>Nhấp vào biểu tượng <strong>Tài Khoản</strong> ở góc phải trên Header.</li>
              <li>Chọn <strong>"Đơn hàng của tôi"</strong> để xem lịch sử đơn.</li>
              <li>Bấm <strong>"Chi tiết"</strong> vào đơn bạn muốn xem tiến độ.</li>
            </ol>
            <Link
              to="/account/orders"
              className="inline-flex items-center gap-1 text-sky-600 font-bold hover:underline pt-1"
            >
              <span>Xem đơn hàng của tôi</span> &rarr;
            </Link>
          </div>

          {/* Cách 2: Tra cứu nhanh vãng lai */}
          <div className="p-5 rounded-2xl border border-sky-200 bg-sky-50/40 space-y-3">
            <div className="flex items-center gap-2.5 font-bold text-slate-900 text-sm">
              <div className="w-8 h-8 rounded-xl bg-indigo-600 text-white flex items-center justify-center">
                <Truck className="w-4 h-4" />
              </div>
              <span>Cách 2: Tra Cứu Nhanh (Không Cần Đăng Nhập)</span>
            </div>
            <ol className="list-decimal pl-5 space-y-1.5 text-slate-600 leading-relaxed">
              <li>Truy cập trực tiếp vào trang <strong>Tra cứu đơn hàng</strong>.</li>
              <li>Nhập <strong>Mã đơn hàng</strong> (ví dụ: DH-20261027-01).</li>
              <li>Nhập <strong>Số điện thoại</strong> đã dùng khi đặt mua sách.</li>
              <li>Bấm nút <strong>"Tra cứu ngay"</strong> để xem bảng timeline.</li>
            </ol>
            <Link
              to="/tracking"
              className="inline-flex items-center gap-1 text-indigo-700 font-bold hover:underline pt-1"
            >
              <span>Đến trang tra cứu ngay</span> &rarr;
            </Link>
          </div>
        </div>
      </section>

      {/* 2. GIẢI THÍCH CÁC TRẠNG THÁI ĐƠN HÀNG */}
      <section className="space-y-4">
        <h2 className="text-lg font-black text-slate-900">
          Ý Nghĩa Các Trạng Thái Đơn Hàng
        </h2>
        <div className="space-y-2.5 text-xs">
          {ORDER_STATUS_EXPLANATION.map((item, idx) => (
            <div
              key={idx}
              className="p-3.5 rounded-2xl border border-slate-100 bg-white flex flex-col sm:flex-row sm:items-center justify-between gap-2 shadow-2xs"
            >
              <span
                className={`px-3 py-1 rounded-full font-bold text-xs border w-fit ${item.badge}`}
              >
                {item.status}
              </span>
              <p className="text-slate-600 flex-1 sm:pl-4 leading-relaxed">{item.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* 3. CÂU HỎI THƯỜNG GẶP (FAQ) */}
      <section className="space-y-4">
        <h2 className="text-lg font-black text-slate-900 flex items-center gap-2">
          <HelpCircle className="w-5 h-5 text-sky-600" />
          Câu Hỏi Thường Gặp Khi Tra Cứu Đơn
        </h2>
        <div className="space-y-3 text-xs">
          {FAQS.map((faq, i) => (
            <div
              key={i}
              className="p-4 rounded-2xl border border-slate-200/80 bg-slate-50/40 space-y-1"
            >
              <h4 className="font-bold text-slate-900 text-xs">
                Q: {faq.q}
              </h4>
              <p className="text-slate-600 leading-relaxed pl-4">
                {faq.a}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* 4. BANNER KÊU GỌI HÀNH ĐỘNG */}
      <div className="p-6 rounded-3xl bg-gradient-to-r from-sky-600 to-indigo-600 text-white flex flex-col sm:flex-row items-center justify-between gap-4 shadow-md">
        <div className="space-y-1 text-center sm:text-left">
          <h3 className="text-base font-bold">
            Bạn Muốn Kiểm Tra Ngay Gói Sách Của Mình?
          </h3>
          <p className="text-xs text-sky-100">
            Hệ thống cập nhật vị trí kiện hàng theo thời gian thực 24/7.
          </p>
        </div>
        <Link
          to="/tracking"
          className="px-6 py-3 bg-white hover:bg-sky-50 text-sky-800 text-xs font-black rounded-2xl shadow-sm transition-transform hover:scale-105 whitespace-nowrap flex items-center gap-2"
        >
          <Search className="w-4 h-4" />
          <span>Tra Cứu Đơn Ngay</span>
        </Link>
      </div>
    </StaticPageLayout>
  );
}
