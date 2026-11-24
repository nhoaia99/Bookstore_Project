import { useState } from 'react';
import {
  MapPin,
  Phone,
  Mail,
  Clock,
  Send,
  MessageSquare,
  CheckCircle2,
  AlertCircle,
} from 'lucide-react';
import StaticPageLayout from './StaticPageLayout';
import contactService from '../../services/contactService';
import { useAuth } from '../../context/AuthContext';

const EMPTY_FORM = {
  fullName: '',
  email: '',
  phone: '',
  topic: 'tu-van-sach',
  message: '',
  website: '', // ô ẩn chống bot (người dùng thật không thấy, không điền)
};

export default function ContactPage() {
  const { user } = useAuth();

  // Khách đã đăng nhập: điền sẵn họ tên / email / số điện thoại từ tài khoản
  const prefilledForm = () => ({
    ...EMPTY_FORM,
    fullName: user?.fullName || '',
    email: user?.email || '',
    phone: user?.phone || '',
  });

  const [formData, setFormData] = useState(prefilledForm);
  const [prefilledFor, setPrefilledFor] = useState(user?.email || null);
  if ((user?.email || null) !== prefilledFor) {
    // vừa đăng nhập / đăng xuất trong lúc đang ở trang: chỉ điền các ô còn trống
    setPrefilledFor(user?.email || null);
    if (user) {
      setFormData((prev) => ({
        ...prev,
        fullName: prev.fullName || user.fullName || '',
        email: prev.email || user.email || '',
        phone: prev.phone || user.phone || '',
      }));
    }
  }

  const [errors, setErrors] = useState({});
  const [submitError, setSubmitError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSent, setIsSent] = useState(false);

  const TOPICS = [
    { value: 'tu-van-sach', label: 'Tư vấn tìm kiếm sách & đề tài' },
    { value: 'ho-tro-don-hang', label: 'Hỗ trợ tra cứu & giao nhận đơn hàng' },
    { value: 'doi-tra-bao-hanh', label: 'Yêu cầu đổi trả - bảo hành sách' },
    { value: 'hop-tac-xuat-ban', label: 'Hợp tác phát hành & bản quyền tác giả' },
    { value: 'gop-y-dich-vu', label: 'Góp ý chất lượng dịch vụ' },
  ];

  const validate = () => {
    const errs = {};
    if (!formData.fullName.trim()) errs.fullName = 'Họ và tên không được để trống.';
    if (!formData.email.trim()) {
      errs.email = 'Email không được để trống.';
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email.trim())) {
      errs.email = 'Email không hợp lệ.';
    }
    if (!formData.phone.trim()) {
      errs.phone = 'Số điện thoại không được để trống.';
    } else if (!/^(0|\+84)[0-9]{9}$/.test(formData.phone.trim())) {
      errs.phone = 'Số điện thoại phải gồm 10 số hợp lệ.';
    }
    if (!formData.message.trim()) {
      errs.message = 'Nội dung tin nhắn không được để trống.';
    } else if (formData.message.trim().length < 10) {
      errs.message = 'Nội dung tối thiểu 10 ký tự để BookStore hiểu rõ vấn đề của bạn.';
    } else if (formData.message.trim().length > 3000) {
      errs.message = 'Nội dung tối đa 3000 ký tự.';
    }

    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (isSubmitting || !validate()) return;

    setIsSubmitting(true);
    setSubmitError('');
    try {
      await contactService.sendMessage({
        fullName: formData.fullName.trim(),
        email: formData.email.trim(),
        phone: formData.phone.trim(),
        topic: formData.topic,
        message: formData.message.trim(),
        website: formData.website,
      });
      setIsSent(true);
      setFormData(prefilledForm());
    } catch (err) {
      setSubmitError(err?.message || 'Không gửi được tin nhắn. Vui lòng thử lại sau ít phút.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <StaticPageLayout
      title="Liên Hệ & Góp Ý Ý Kiến"
      description="BookStore luôn sẵn sàng lắng nghe mọi ý kiến đóng góp, thắc mắc và hợp tác phát hành sách từ quý độc giả."
    >
      <div className="grid grid-cols-1 md:grid-cols-12 gap-8 items-start">
        {/* ================= CỘT TRÁI (5/12): THÔNG TIN TRỤ SỞ ================= */}
        <div className="md:col-span-5 space-y-5 text-xs">
          <div className="space-y-2">
            <span className="text-sky-600 font-bold uppercase tracking-wider block">
              Thông Tin Liên Hệ
            </span>
            <h2 className="text-xl font-black text-slate-900 tracking-tight">
              Chúng Tôi Luôn Ở Đây Để Đồng Hành
            </h2>
            <p className="text-slate-500 leading-relaxed">
              Dù bạn có thắc mắc về một cuốn sách hiếm hay cần hỗ trợ đơn hàng gấp, hãy liên hệ với BookStore qua các kênh sau:
            </p>
          </div>

          <div className="space-y-3 pt-2">
            <div className="flex items-start gap-3 p-3.5 rounded-2xl bg-slate-50 border border-slate-100">
              <MapPin className="w-5 h-5 text-rose-500 flex-shrink-0 mt-0.5" />
              <div>
                <strong className="text-slate-900 block font-bold">Trụ sở & Hiệu sách trung tâm:</strong>
                <span className="text-slate-600 leading-relaxed">
                  123 Đường Sách, Phường Bến Nghé, Quận 1, TP. Hồ Chí Minh
                </span>
              </div>
            </div>

            <div className="flex items-start gap-3 p-3.5 rounded-2xl bg-slate-50 border border-slate-100">
              <Phone className="w-5 h-5 text-emerald-500 flex-shrink-0 mt-0.5" />
              <div>
                <strong className="text-slate-900 block font-bold">Tổng đài CSKH (24/7):</strong>
                <span className="text-slate-600">Hotline: 1900 6868 (Miễn phí cước gọi)</span>
              </div>
            </div>

            <div className="flex items-start gap-3 p-3.5 rounded-2xl bg-slate-50 border border-slate-100">
              <Mail className="w-5 h-5 text-sky-500 flex-shrink-0 mt-0.5" />
              <div>
                <strong className="text-slate-900 block font-bold">Hộp thư điện tử:</strong>
                <span className="text-slate-600 block">Hỗ trợ độc giả: support@bookstore.vn</span>
                <span className="text-slate-600 block">Hợp tác xuất bản: b2b@bookstore.vn</span>
              </div>
            </div>

            <div className="flex items-start gap-3 p-3.5 rounded-2xl bg-slate-50 border border-slate-100">
              <Clock className="w-5 h-5 text-amber-500 flex-shrink-0 mt-0.5" />
              <div>
                <strong className="text-slate-900 block font-bold">Thời gian phục vụ:</strong>
                <span className="text-slate-600">Website: Mua sắm 24/7 toàn quốc</span>
                <span className="text-slate-600 block">Tổng đài viên: 8:00 - 21:00 hàng ngày</span>
              </div>
            </div>
          </div>
        </div>

        {/* ================= CỘT PHẢI (7/12): FORM GỬI TIN NHẮN ================= */}
        <div className="md:col-span-7 bg-slate-50/70 p-6 sm:p-8 rounded-3xl border border-slate-200/80 space-y-4">
          <div className="flex items-center gap-2">
            <MessageSquare className="w-5 h-5 text-sky-600" />
            <h3 className="text-base font-bold text-slate-900">
              Gửi Tin Nhắn Cho BookStore
            </h3>
          </div>

          {isSent ? (
            <div className="py-8 text-center space-y-3 bg-white p-6 rounded-2xl border border-emerald-200">
              <div className="w-12 h-12 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center mx-auto">
                <CheckCircle2 className="w-6 h-6" />
              </div>
              <h4 className="text-base font-bold text-slate-900">
                Gửi Tin Nhắn Thành Công!
              </h4>
              <p className="text-xs text-slate-500 max-w-sm mx-auto leading-relaxed">
                Cảm ơn bạn đã liên hệ với BookStore. Đội ngũ chuyên viên sẽ phản hồi qua email hoặc số điện thoại của bạn trong vòng 24 giờ làm việc.
              </p>
              <button
                type="button"
                onClick={() => setIsSent(false)}
                className="px-4 py-2 bg-sky-600 hover:bg-sky-700 text-white font-bold text-xs rounded-xl cursor-pointer"
              >
                Gửi thêm tin nhắn khác
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-3.5 text-xs" noValidate>
              {submitError && (
                <div className="flex items-start gap-2 p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 font-semibold">
                  <AlertCircle className="w-4 h-4 flex-shrink-0 mt-0.5" />
                  <span>{submitError}</span>
                </div>
              )}

              {/* Ô bẫy bot: ẩn với người dùng và trình đọc màn hình */}
              <div className="hidden" aria-hidden="true">
                <label>
                  Website
                  <input
                    type="text"
                    tabIndex={-1}
                    autoComplete="off"
                    value={formData.website}
                    onChange={(e) => setFormData({ ...formData, website: e.target.value })}
                  />
                </label>
              </div>
              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  Họ và tên của bạn *
                </label>
                <input
                  type="text"
                  value={formData.fullName}
                  onChange={(e) => {
                    setFormData({ ...formData, fullName: e.target.value });
                    if (errors.fullName) setErrors({ ...errors, fullName: '' });
                  }}
                  placeholder="Ví dụ: Hoàng Tuấn Anh"
                  className="w-full px-3.5 py-2.5 bg-white border border-slate-200 rounded-xl focus:border-sky-500 outline-none font-semibold text-slate-800"
                />
                {errors.fullName && (
                  <p className="text-[11px] text-rose-600 font-semibold mt-1">
                    {errors.fullName}
                  </p>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    Địa chỉ Email *
                  </label>
                  <input
                    type="email"
                    value={formData.email}
                    onChange={(e) => {
                      setFormData({ ...formData, email: e.target.value });
                      if (errors.email) setErrors({ ...errors, email: '' });
                    }}
                    placeholder="name@example.com"
                    className="w-full px-3.5 py-2.5 bg-white border border-slate-200 rounded-xl focus:border-sky-500 outline-none font-semibold text-slate-800"
                  />
                  {errors.email && (
                    <p className="text-[11px] text-rose-600 font-semibold mt-1">
                      {errors.email}
                    </p>
                  )}
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    Số điện thoại *
                  </label>
                  <input
                    type="tel"
                    value={formData.phone}
                    onChange={(e) => {
                      setFormData({ ...formData, phone: e.target.value });
                      if (errors.phone) setErrors({ ...errors, phone: '' });
                    }}
                    placeholder="Ví dụ: 0901234567"
                    className="w-full px-3.5 py-2.5 bg-white border border-slate-200 rounded-xl focus:border-sky-500 outline-none font-semibold text-slate-800"
                  />
                  {errors.phone && (
                    <p className="text-[11px] text-rose-600 font-semibold mt-1">
                      {errors.phone}
                    </p>
                  )}
                </div>
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  Chủ đề bạn cần hỗ trợ *
                </label>
                <select
                  value={formData.topic}
                  onChange={(e) => setFormData({ ...formData, topic: e.target.value })}
                  className="w-full px-3.5 py-2.5 bg-white border border-slate-200 rounded-xl focus:border-sky-500 outline-none font-semibold text-slate-800 cursor-pointer"
                >
                  {TOPICS.map((t) => (
                    <option key={t.value} value={t.value}>
                      {t.label}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  Nội dung chi tiết *
                </label>
                <textarea
                  rows="4"
                  value={formData.message}
                  onChange={(e) => {
                    setFormData({ ...formData, message: e.target.value });
                    if (errors.message) setErrors({ ...errors, message: '' });
                  }}
                  placeholder="Hãy mô tả chi tiết thắc mắc, tựa sách cần tìm hoặc góp ý của bạn..."
                  className="w-full p-3.5 bg-white border border-slate-200 rounded-xl focus:border-sky-500 outline-none font-medium text-slate-800"
                ></textarea>
                {errors.message && (
                  <p className="text-[11px] text-rose-600 font-semibold mt-1">
                    {errors.message}
                  </p>
                )}
              </div>

              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full py-3.5 bg-sky-600 hover:bg-sky-700 text-white font-black text-xs rounded-xl shadow-md shadow-sky-600/20 transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
              >
                {isSubmitting ? (
                  <span className="flex items-center gap-2">
                    <span className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin"></span>
                    Đang gửi tin nhắn...
                  </span>
                ) : (
                  <>
                    <Send className="w-4 h-4" />
                    <span>Gửi Tin Nhắn Cho BookStore</span>
                  </>
                )}
              </button>
            </form>
          )}
        </div>
      </div>
    </StaticPageLayout>
  );
}
