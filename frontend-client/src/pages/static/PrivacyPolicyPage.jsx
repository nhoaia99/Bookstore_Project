import React from 'react';
import {
  ShieldCheck,
  Lock,
  EyeOff,
  Database,
  UserCheck,
  FileText,
  AlertCircle
} from 'lucide-react';
import StaticPageLayout from './StaticPageLayout';

export default function PrivacyPolicyPage() {
  const POLICY_POINTS = [
    {
      icon: Database,
      title: '1. Mục Đích Thu Thập Thông Tin Cá Nhân',
      content:
        'BookStore thu thập thông tin của bạn chỉ nhằm phục vụ việc xác nhận đơn hàng, giao hàng tận nơi, gửi thông báo lộ trình vận chuyển, tích điểm thành viên và giải quyết khiếu nại hoặc hỗ trợ kỹ thuật khi cần thiết.',
    },
    {
      icon: EyeOff,
      title: '2. Phạm Vi Thu Thập Dữ Liệu',
      content:
        'Thông tin thu thập bao gồm: Họ và tên, Số điện thoại, Địa chỉ nhận hàng, và Địa chỉ Email. Chúng tôi TUYỆT ĐỐI KHÔNG thu thập và KHÔNG lưu trữ thông tin thẻ ngân hàng hoặc mật khẩu tài khoản ví điện tử của khách hàng. Toàn bộ giao dịch trực tuyến được thực hiện bảo mật qua cổng thanh toán VNPay/MoMo/ZaloPay đạt chuẩn PCI DSS.',
    },
    {
      icon: Lock,
      title: '3. Cam Kết Bảo Mật Tuyệt Đối',
      content:
        'BookStore cam kết không bán, không trao đổi hoặc chia sẻ thông tin cá nhân của bạn cho bất kỳ bên thứ ba nào vì mục đích thương mại. Thông tin chỉ được cung cấp cho hãng vận chuyển (GHTK, Viettel Post...) nhằm mục đích duy nhất là giao gói hàng đến đúng địa chỉ của bạn.',
    },
    {
      icon: ShieldCheck,
      title: '4. Biện Pháp An Ninh & Lưu Trữ Dữ Liệu',
      content:
        'Hệ thống máy chủ của BookStore được trang bị chứng chỉ bảo mật SSL (Secure Sockets Layer) 256-bit và hệ thống tường lửa nhiều lớp. Dữ liệu tài khoản được mã hóa và sao lưu định kỳ, ngăn chặn mọi hành vi xâm nhập trái phép.',
    },
    {
      icon: UserCheck,
      title: '5. Quyền Lợi & Quyền Kiểm Soát Của Độc Giả',
      content:
        'Bạn có toàn quyền truy cập, kiểm tra, chỉnh sửa hoặc xóa thông tin cá nhân của mình bất kỳ lúc nào tại mục "Hồ sơ cá nhân". Quý khách cũng có thể gửi yêu cầu đến email support@bookstore.vn để yêu cầu đóng và xóa vĩnh viễn tài khoản.',
    },
  ];

  return (
    <StaticPageLayout
      title="Chính Sách Bảo Mật Thông Tin"
      description="Cam kết bảo vệ dữ liệu cá nhân và sự riêng tư của khách hàng theo tiêu chuẩn an toàn cao nhất."
    >
      {/* 1. LỜI MỞ ĐẦU */}
      <section className="space-y-4">
        <div className="flex items-center gap-2 text-sky-600 text-xs font-bold uppercase tracking-wider">
          <Lock className="w-4 h-4" />
          <span>Bảo Vệ Quyền Riêng Tư</span>
        </div>
        <h2 className="text-xl font-black text-slate-900 tracking-tight">
          Sự Tin Tưởng Của Bạn Là Tài Sản Quý Giá Nhất Của BookStore
        </h2>
        <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
          BookStore hiểu rằng sự riêng tư và bảo mật thông tin cá nhân là yếu tố quan trọng hàng đầu trong thương mại điện tử. Chính sách này mô tả cách thức chúng tôi thu thập, sử dụng và bảo vệ thông tin mà bạn cung cấp khi sử dụng dịch vụ trên nền tảng của chúng tôi.
        </p>
      </section>

      {/* 2. NỘI DUNG CHI TIẾT CÁC ĐIỀU KHOẢN */}
      <div className="space-y-6">
        {POLICY_POINTS.map((pt, idx) => {
          const Icon = pt.icon;
          return (
            <div
              key={idx}
              className="p-5 rounded-2xl border border-slate-200/80 bg-slate-50/40 space-y-2 text-xs transition-colors hover:bg-white"
            >
              <div className="flex items-center gap-2.5 font-bold text-slate-900 text-sm">
                <div className="w-8 h-8 rounded-xl bg-sky-50 text-sky-600 flex items-center justify-center flex-shrink-0">
                  <Icon className="w-4 h-4" />
                </div>
                <span>{pt.title}</span>
              </div>
              <p className="text-slate-600 leading-relaxed pl-10.5">{pt.content}</p>
            </div>
          );
        })}
      </div>

      {/* 3. ĐIỀU KHOẢN TIẾP NHẬN KHIẾU NẠI */}
      <section className="p-5 rounded-2xl bg-sky-50/60 border border-sky-100 space-y-2 text-xs">
        <h3 className="font-bold text-sky-950 text-sm flex items-center gap-2">
          <AlertCircle className="w-4 h-4 text-sky-600" />
          Cơ Chế Tiếp Nhận & Giải Quyết Khiếu Nại
        </h3>
        <p className="text-slate-600 leading-relaxed">
          Khi phát hiện thông tin cá nhân bị sử dụng sai mục đích hoặc phạm vi đã thông báo, quý khách vui lòng gửi khiếu nại qua email <strong>privacy@bookstore.vn</strong> hoặc gọi hotline <strong>1900 6868</strong>. Ban quản trị cam kết sẽ phản hồi và xử lý thỏa đáng trong vòng 24 giờ làm việc.
        </p>
      </section>
    </StaticPageLayout>
  );
}
