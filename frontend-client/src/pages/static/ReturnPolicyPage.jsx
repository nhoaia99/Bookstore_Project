import React from 'react';
import {
  RotateCcw,
  CheckCircle2,
  XCircle,
  CreditCard,
  Clock,
  HelpCircle,
  Camera,
  Truck,
  ShieldAlert
} from 'lucide-react';
import StaticPageLayout from './StaticPageLayout';

export default function ReturnPolicyPage() {
  const RETURN_CASES_ACCEPTED = [
    'Sách bị lỗi in ấn từ Nhà xuất bản: thiếu trang, trùng trang, mất chữ, chữ in nhòe không đọc được, in ngược trang.',
    'Sách bị hư hỏng vật lý trong quá trình vận chuyển: móp méo nặng, gãy gáy sách, rách bìa hoặc ướt nước.',
    'Giao sai tựa sách, sai số lượng hoặc sai phiên bản (ví dụ: đặt bản bìa cứng nhưng giao bản bìa mềm).',
    'Sách còn nguyên vẹn nhưng khách hàng có nhu cầu đổi sang tựa sách khác (chấp nhận trong 3 ngày đầu).',
  ];

  const RETURN_CASES_REJECTED = [
    'Yêu cầu đổi trả gửi sau quá 7 ngày kể từ ngày nhận hàng thành công.',
    'Sách có dấu hiệu đã qua sử dụng, bị bẩn, có vết ố nước do người dùng làm đổ, hoặc đã bị ghi chú, vẽ bậy vào trang sách.',
    'Sách thiếu các phụ kiện đi kèm lúc mua (ví dụ: đĩa CD học ngoại ngữ, bookmark giới hạn, sách mini quà tặng).',
    'Các mặt hàng quà tặng khuyến mãi kèm theo không được quy đổi thành tiền mặt.',
  ];

  const RETURN_STEPS = [
    {
      step: 'Bước 1',
      title: 'Chụp Ảnh / Quay Video Sản Phẩm',
      desc: 'Quý khách vui lòng chụp rõ các vị trí lỗi (trang in lỗi, gáy rách) cùng phiếu gửi hàng dán trên kiện.',
    },
    {
      step: 'Bước 2',
      title: 'Gửi Yêu Cầu Hỗ Trợ',
      desc: 'Liên hệ qua Hotline 1900 6868 hoặc gửi email đến support@bookstore.vn kèm Mã đơn hàng.',
    },
    {
      step: 'Bước 3',
      title: 'Thu Hồi Hàng Tận Nơi',
      desc: 'Bưu tá đối tác của BookStore sẽ đến tận địa chỉ của quý khách để nhận lại cuốn sách lỗi hoàn toàn miễn phí.',
    },
    {
      step: 'Bước 4',
      title: 'Nhận Sách Mới Hoặc Hoàn Tiền',
      desc: 'BookStore gửi ngay cuốn sách mới hoặc hoàn tiền 100% về tài khoản/ví của bạn trong vòng 24 - 48 giờ.',
    },
  ];

  return (
    <StaticPageLayout
      title="Chính Sách Đổi Trả - Hoàn Tiền"
      description="Cam kết bảo vệ quyền lợi bạn đọc với chính sách đổi trả linh hoạt, miễn phí trong vòng 7 ngày."
    >
      {/* 1. CAM KẾT CHÍNH */}
      <section className="space-y-4">
        <div className="flex items-center gap-2 text-sky-600 text-xs font-bold uppercase tracking-wider">
          <RotateCcw className="w-4 h-4" />
          <span>Cam Kết Quyền Lợi Độc Giả</span>
        </div>
        <h2 className="text-xl font-black text-slate-900 tracking-tight">
          Đổi Trả Dễ Dàng Trong Vòng 7 Ngày - Miễn Phí 100% Cước Vận Chuyển
        </h2>
        <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
          BookStore luôn đặt trải nghiệm của người yêu sách lên hàng đầu. Nếu cuốn sách bạn nhận được không hoàn hảo như kỳ vọng, chúng tôi cam kết chịu 100% chi phí vận chuyển đổi trả và giải quyết khiếu nại trong thời gian sớm nhất.
        </p>
      </section>

      {/* 2. ĐIỀU KIỆN CHẤP NHẬN & TỪ CHỐI ĐỔI TRẢ */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* Trường hợp chấp nhận */}
        <div className="p-5 rounded-2xl bg-emerald-50/50 border border-emerald-200/80 space-y-3 text-xs">
          <h3 className="font-bold text-emerald-900 flex items-center gap-2 text-sm">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 flex-shrink-0" />
            Trường Hợp Chấp Nhận Đổi Trả
          </h3>
          <ul className="space-y-2 text-slate-700">
            {RETURN_CASES_ACCEPTED.map((text, i) => (
              <li key={i} className="flex items-start gap-2">
                <span className="text-emerald-600 font-bold">•</span>
                <span className="leading-relaxed">{text}</span>
              </li>
            ))}
          </ul>
        </div>

        {/* Trường hợp không áp dụng */}
        <div className="p-5 rounded-2xl bg-rose-50/50 border border-rose-200/80 space-y-3 text-xs">
          <h3 className="font-bold text-rose-900 flex items-center gap-2 text-sm">
            <XCircle className="w-4 h-4 text-rose-600 flex-shrink-0" />
            Trường Hợp Không Áp Dụng
          </h3>
          <ul className="space-y-2 text-slate-700">
            {RETURN_CASES_REJECTED.map((text, i) => (
              <li key={i} className="flex items-start gap-2">
                <span className="text-rose-600 font-bold">•</span>
                <span className="leading-relaxed">{text}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>

      {/* 3. QUY TRÌNH 4 BƯỚC ĐỔI TRẢ NHANH CHÓNG */}
      <section className="space-y-4">
        <h2 className="text-lg font-black text-slate-900">
          Quy Trình 4 Bước Đổi Trả Nhanh Chóng
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
          {RETURN_STEPS.map((s, idx) => (
            <div
              key={idx}
              className="p-4 rounded-2xl border border-slate-200/80 bg-slate-50/40 space-y-1.5"
            >
              <span className="text-[10px] font-black uppercase tracking-wider text-sky-600 block">
                {s.step}
              </span>
              <h4 className="font-bold text-slate-900">{s.title}</h4>
              <p className="text-[11px] text-slate-500 leading-relaxed">{s.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* 4. CHÍNH SÁCH HOÀN TIỀN */}
      <section className="p-5 rounded-2xl bg-slate-50 border border-slate-200/80 space-y-3 text-xs">
        <h3 className="font-bold text-slate-900 flex items-center gap-2 text-sm">
          <CreditCard className="w-4 h-4 text-sky-600" />
          Phương Thức & Thời Gian Hoàn Tiền
        </h3>
        <p className="text-slate-600 leading-relaxed">
          Tùy theo phương thức thanh toán ban đầu khi đặt hàng, BookStore sẽ hoàn tiền theo các kênh tương ứng:
        </p>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-1">
          <div className="p-3 bg-white rounded-xl border border-slate-200 space-y-1">
            <span className="font-bold text-slate-800 block">Đơn COD</span>
            <p className="text-[11px] text-slate-500">Chuyển khoản trực tiếp vào STK ngân hàng của khách trong 24 giờ.</p>
          </div>
          <div className="p-3 bg-white rounded-xl border border-slate-200 space-y-1">
            <span className="font-bold text-slate-800 block">VNPay / MoMo / ZaloPay</span>
            <p className="text-[11px] text-slate-500">Hoàn về tài khoản ví hoặc thẻ ngân hàng trong 1 - 2 ngày làm việc.</p>
          </div>
          <div className="p-3 bg-white rounded-xl border border-slate-200 space-y-1">
            <span className="font-bold text-slate-800 block">Voucher BookStore</span>
            <p className="text-[11px] text-slate-500">Cấp ngay mã voucher mua sắm mới + tặng thêm 10% điểm thưởng.</p>
          </div>
        </div>
      </section>
    </StaticPageLayout>
  );
}
