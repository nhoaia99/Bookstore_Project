import React from 'react';
import { Link } from 'react-router-dom';
import {
  BookOpen,
  Award,
  Heart,
  ShieldCheck,
  Truck,
  Sparkles,
  Users,
  Compass,
  ArrowRight,
  CheckCircle2,
  Building2
} from 'lucide-react';
import StaticPageLayout from './StaticPageLayout';

export default function AboutPage() {
  const CORE_VALUES = [
    {
      icon: ShieldCheck,
      title: '100% Sách Thật - Bản Quyền',
      desc: 'Nói không tuyệt đối với sách lậu, sách in giả. Mọi cuốn sách đến tay độc giả đều có bản quyền chính thức từ các NXB uy tín.',
      color: 'text-emerald-600 bg-emerald-50 border-emerald-100',
    },
    {
      icon: Truck,
      title: 'Đóng Gói Chuyên Nghiệp & Giao Nhanh',
      desc: 'Sách được bọc màng bảo vệ, chèn túi khí chống sốc và đặt trong hộp carton 3 lớp cứng cáp, đảm bảo không móp méo góc bìa.',
      color: 'text-sky-600 bg-sky-50 border-sky-100',
    },
    {
      icon: Heart,
      title: 'Phụng Sự Bằng Trái Tim',
      desc: 'Chúng tôi lắng nghe từng phản hồi, hỗ trợ đổi trả miễn phí trong 7 ngày nếu sách có bất kỳ khiếm khuyết nào từ nhà in.',
      color: 'text-rose-600 bg-rose-50 border-rose-100',
    },
    {
      icon: Sparkles,
      title: 'Đổi Mới Trải Nghiệm Mua Sắm',
      desc: 'Ứng dụng công nghệ gợi ý sách thông minh, phân loại đa tầng giúp bạn tìm thấy cuốn sách đúng nhu cầu chỉ trong vài cú click.',
      color: 'text-amber-600 bg-amber-50 border-amber-100',
    },
  ];

  const STATS = [
    { number: '50.000+', label: 'Tựa Sách Bản Quyền' },
    { number: '200+', label: 'NXB & Tác Giả Đối Tác' },
    { number: '500.000+', label: 'Độc Giả Thân Thiết' },
    { number: '99.8%', label: 'Đánh Giá 5 Sao' },
  ];

  return (
    <StaticPageLayout
      title="Giới Thiệu Về BookStore"
      description="Hành trình lan tỏa tri thức và nuôi dưỡng niềm đam mê đọc sách của hàng triệu độc giả Việt Nam."
    >
      {/* 1. CÂU CHUYỆN THƯƠNG HIỆU */}
      <section className="space-y-4">
        <div className="flex items-center gap-2 text-sky-600 text-xs font-bold uppercase tracking-wider">
          <BookOpen className="w-4 h-4" />
          <span>Khởi Nguồn Đam Mê</span>
        </div>
        <h2 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight">
          Nơi Những Tâm Hồn Đồng Điệu Gặp Gỡ Qua Từng Trang Sách
        </h2>
        <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
          Được thành lập từ tình yêu thuần khiết dành cho những trang giấy thơm mùi mực in, <strong>BookStore</strong> ra đời với một sứ mệnh giản dị nhưng kiên định: <em>giúp mọi độc giả tại Việt Nam có thể tiếp cận những tác phẩm tinh hoa của nhân loại một cách nhanh nhất, chân thực nhất và trọn vẹn nhất.</em>
        </p>
        <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
          Chúng tôi tin rằng, mỗi cuốn sách là một cuộc đời mới, một người thầy thông thái và một người bạn trung thành. Dù bạn đang tìm kiếm những bài học quản trị kinh doanh đỉnh cao, những kỹ năng đối nhân xử thế sâu sắc, hay chỉ đơn giản là một cuốn tiểu thuyết xoa dịu tâm hồn sau ngày dài mỏi mệt, BookStore luôn ở đây đồng hành cùng bạn.
        </p>
      </section>

      {/* 2. CÁC CON SỐ ẤN TƯỢNG */}
      <section className="grid grid-cols-2 sm:grid-cols-4 gap-4 p-6 rounded-3xl bg-gradient-to-r from-sky-600 via-indigo-600 to-slate-900 text-white shadow-md">
        {STATS.map((st, i) => (
          <div key={i} className="text-center space-y-1">
            <span className="text-2xl sm:text-3xl font-black tracking-tight block">
              {st.number}
            </span>
            <span className="text-[11px] text-sky-200 block font-medium">
              {st.label}
            </span>
          </div>
        ))}
      </section>

      {/* 3. GIÁ TRỊ CỐT LÕI */}
      <section className="space-y-6">
        <div>
          <h2 className="text-lg font-black text-slate-900">
            4 Trụ Cột Giá Trị Cốt Lõi Của BookStore
          </h2>
          <p className="text-xs text-slate-400 mt-1">
            Những nguyên tắc bất biến định hướng mọi quyết định và hành động của chúng tôi
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {CORE_VALUES.map((val, idx) => {
            const Icon = val.icon;
            return (
              <div
                key={idx}
                className="p-5 rounded-2xl border border-slate-100 bg-slate-50/50 space-y-2.5 transition-all hover:bg-white hover:shadow-sm hover:border-sky-200"
              >
                <div
                  className={`w-10 h-10 rounded-xl flex items-center justify-center border ${val.color}`}
                >
                  <Icon className="w-5 h-5" />
                </div>
                <h3 className="text-sm font-bold text-slate-900">{val.title}</h3>
                <p className="text-xs text-slate-500 leading-relaxed">{val.desc}</p>
              </div>
            );
          })}
        </div>
      </section>

      {/* 4. ĐỐI TÁC XUẤT BẢN CHIẾN LƯỢC */}
      <section className="space-y-4 pt-4 border-t border-slate-100">
        <h2 className="text-lg font-black text-slate-900">
          Đối Tác Xuất Bản Đồng Hành
        </h2>
        <p className="text-xs text-slate-500 leading-relaxed">
          BookStore tự hào là đại lý phân phối chính thức cấp 1 của các đơn vị xuất bản danh tiếng nhất Việt Nam:
        </p>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
          {['NXB Trẻ', 'First News - Trí Việt', 'NXB Kim Đồng', 'Nhã Nam', 'Alpha Books', 'NXB Phụ Nữ', 'NXB Văn Học', 'Thái Hà Books'].map((partner, i) => (
            <div
              key={i}
              className="p-3 bg-white border border-slate-200 rounded-xl font-bold text-slate-700 text-center shadow-2xs hover:border-sky-400 transition-colors"
            >
              {partner}
            </div>
          ))}
        </div>
      </section>

      {/* 5. NÚT KÊU GỌI HÀNH ĐỘNG */}
      <div className="p-6 sm:p-8 rounded-3xl bg-sky-50 border border-sky-100 flex flex-col sm:flex-row items-center justify-between gap-4">
        <div>
          <h3 className="text-base font-bold text-sky-950">
            Sẵn Sàng Bắt Đầu Hành Trình Đọc Sách Hôm Nay?
          </h3>
          <p className="text-xs text-sky-800 mt-1">
            Hàng ngàn cuốn sách tuyển chọn đang chờ đón bạn khám phá với ưu đãi thành viên đặc biệt.
          </p>
        </div>
        <Link
          to="/books"
          className="px-6 py-3 bg-sky-600 hover:bg-sky-700 text-white text-xs font-bold rounded-2xl shadow-md shadow-sky-600/25 flex items-center gap-2 flex-shrink-0 transition-transform hover:scale-105"
        >
          <span>Khám Phá Kệ Sách</span>
          <ArrowRight className="w-4 h-4" />
        </Link>
      </div>
    </StaticPageLayout>
  );
}
