import React from 'react';
import {
  Truck,
  ShieldCheck,
  Clock,
  Package,
  MapPin,
  CheckCircle2,
  AlertCircle,
  HelpCircle
} from 'lucide-react';
import StaticPageLayout from './StaticPageLayout';

export default function ShippingPolicyPage() {
  const SHIPPING_RATES = [
    {
      region: 'Nội thành TP.HCM & Hà Nội',
      time: '1 - 2 ngày làm việc',
      underFee: '20.000 đ',
      freeThreshold: 'Từ 250.000 đ (Miễn phí 100%)',
    },
    {
      region: 'Ngoại thành TP.HCM & Hà Nội',
      time: '2 - 3 ngày làm việc',
      underFee: '25.000 đ',
      freeThreshold: 'Từ 250.000 đ (Miễn phí 100%)',
    },
    {
      region: 'Các Tỉnh / Thành phố khác',
      time: '3 - 5 ngày làm việc',
      underFee: '30.000 đ',
      freeThreshold: 'Từ 250.000 đ (Miễn phí 100%)',
    },
    {
      region: 'Hỏa tốc 2H - 4H (Nội thành)',
      time: '2 - 4 giờ sau khi đặt',
      underFee: '35.000 đ',
      freeThreshold: 'Phụ thu 15.000đ nếu đơn từ 250.000đ',
    },
  ];

  const PACKING_STEPS = [
    {
      step: '1',
      title: 'Kiểm Tra Sách Mới & Bookmark',
      desc: 'Mỗi cuốn sách được nhân viên thủ thư kiểm tra góc cạnh, chất lượng in ấn và kèm theo bookmark độc quyền của BookStore.',
    },
    {
      step: '2',
      title: 'Bọc Màng Co & Chống Sốc',
      desc: 'Sách được bọc màng bảo vệ chống bụi nước, kèm theo lớp xốp bọt khí (bubble wrap) 2 lớp quanh 4 góc nhạy cảm.',
    },
    {
      step: '3',
      title: 'Đóng Hộp Carton 3 Lớp',
      desc: 'Đặt ngay ngắn trong hộp carton chịu lực dày 3 lớp và dán băng keo niêm phong thương hiệu BookStore.',
    },
  ];

  return (
    <StaticPageLayout
      title="Chính Sách Giao Hàng & Vận Chuyển"
      description="Quy định về thời gian, biểu phí, đóng gói an toàn và chính sách đồng kiểm khi nhận sách tại BookStore."
    >
      {/* 1. ĐẶC QUYỀN MIỄN PHÍ VẬN CHUYỂN */}
      <section className="space-y-4">
        <div className="flex items-center gap-2 text-sky-600 text-xs font-bold uppercase tracking-wider">
          <Truck className="w-4 h-4" />
          <span>Biểu Phí & Thời Gian Vận Chuyển</span>
        </div>
        <h2 className="text-xl font-black text-slate-900 tracking-tight">
          Miễn Phí Vận Chuyển Toàn Quốc Cho Đơn Hàng Từ 250.000đ
        </h2>
        <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
          BookStore áp dụng chính sách hỗ trợ tối đa chi phí vận chuyển để bạn an tâm đọc sách mà không lo ngại về phí ship. Dưới đây là bảng biểu phí chi tiết theo từng khu vực địa lý:
        </p>

        {/* Bảng giá cước */}
        <div className="overflow-x-auto border border-slate-200/80 rounded-2xl">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 text-slate-700 font-bold border-b border-slate-200">
              <tr>
                <th className="p-3.5">Khu vực giao hàng</th>
                <th className="p-3.5">Thời gian dự kiến</th>
                <th className="p-3.5">Đơn dưới 250.000đ</th>
                <th className="p-3.5 text-emerald-700">Đơn từ 250.000đ</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-slate-600">
              {SHIPPING_RATES.map((rate, i) => (
                <tr key={i} className="hover:bg-slate-50/50 transition-colors">
                  <td className="p-3.5 font-bold text-slate-800">{rate.region}</td>
                  <td className="p-3.5">{rate.time}</td>
                  <td className="p-3.5 font-semibold">{rate.underFee}</td>
                  <td className="p-3.5 font-bold text-emerald-600">{rate.freeThreshold}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* 2. CHÍNH SÁCH ĐỒNG KIỂM */}
      <section className="space-y-3 p-5 rounded-2xl bg-amber-50/60 border border-amber-200/80 text-xs text-amber-950">
        <div className="flex items-center gap-2 font-bold text-sm text-amber-900">
          <ShieldCheck className="w-5 h-5 text-amber-600 flex-shrink-0" />
          <span>Chính Sách Đồng Kiểm Khi Nhận Hàng (Kiểm Tra Trước Khi Thanh Toán)</span>
        </div>
        <p className="leading-relaxed pl-7">
          Nhằm đảm bảo quyền lợi tuyệt đối cho bạn đọc, BookStore cho phép khách hàng <strong>đồng kiểm mở gói hàng</strong> với nhân viên bưu tá trước khi nhận hàng và thanh toán tiền:
        </p>
        <ul className="list-disc pl-11 space-y-1 text-slate-700">
          <li>Được kiểm tra đúng số lượng sách, đúng tựa sách, hình thức bìa (cứng hay mềm).</li>
          <li>Kiểm tra sách không bị cong gập, rách gáy, ướt nước trong quá trình vận chuyển.</li>
          <li><em>Lưu ý: Không hỗ trợ đọc thử nội dung sách hoặc bóc màng seal niêm phong của NXB nếu có.</em></li>
        </ul>
      </section>

      {/* 3. TIÊU CHUẨN ĐÓNG GÓI CHUYÊN NGHIỆP */}
      <section className="space-y-4">
        <div className="flex items-center gap-2 text-sky-600 text-xs font-bold uppercase tracking-wider">
          <Package className="w-4 h-4" />
          <span>Quy Chuẩn An Toàn</span>
        </div>
        <h2 className="text-xl font-black text-slate-900 tracking-tight">
          Quy Trình Đóng Gói 3 Lớp Chuyên Nghiệp
        </h2>
        <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
          Chúng tôi thấu hiểu rằng mỗi cuốn sách là một tài sản tri thức quý giá. Vì thế, BookStore áp dụng tiêu chuẩn đóng gói khắt khe nhất hiện nay:
        </p>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {PACKING_STEPS.map((step) => (
            <div
              key={step.step}
              className="p-4 rounded-2xl border border-slate-200/80 bg-slate-50/40 space-y-2"
            >
              <div className="w-8 h-8 rounded-full bg-sky-600 text-white font-black text-xs flex items-center justify-center">
                {step.step}
              </div>
              <h3 className="text-xs font-bold text-slate-900">{step.title}</h3>
              <p className="text-[11px] text-slate-500 leading-relaxed">{step.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* 4. ĐỐI TÁC VẬN CHUYỂN HÀNG ĐẦU */}
      <section className="space-y-3 pt-4 border-t border-slate-100">
        <h3 className="text-sm font-bold text-slate-800">
          Đối Tác Vận Chuyển Uy Tín Toàn Quốc
        </h3>
        <p className="text-xs text-slate-500 leading-relaxed">
          BookStore liên kết tự động qua API với 4 hãng vận chuyển hàng đầu Việt Nam để tối ưu tốc độ và cước phí:
        </p>
        <div className="flex flex-wrap gap-3 text-xs">
          {['Giao Hàng Tiết Kiệm (GHTK)', 'Viettel Post', 'VNPost (Bưu Điện Việt Nam)', 'J&T Express', 'Ahamove / Grab (Hỏa tốc)'].map((c, i) => (
            <span
              key={i}
              className="px-3.5 py-1.5 bg-slate-100 rounded-xl font-semibold text-slate-700 border border-slate-200/60"
            >
              {c}
            </span>
          ))}
        </div>
      </section>
    </StaticPageLayout>
  );
}
