import React, { useState, useMemo, useEffect } from 'react';
import {
  X,
  BookOpen,
  ShoppingBag,
  Sun,
  Moon,
  Coffee,
  ChevronLeft,
  ChevronRight,
  Sparkles,
  FileText
} from 'lucide-react';
import { useCart } from '../../context/CartContext';
import { useNavigate } from 'react-router-dom';
import { trackPreviewSample } from '../../services/userTracker';

export default function BookPreviewModal({ isOpen, onClose, book }) {
  const { addToCart } = useCart();
  const navigate = useNavigate();

  // Chế độ đọc: 'sepia' (giấy ngà ấm áp) | 'light' (trắng sáng) | 'dark' (ban đêm)
  const [theme, setTheme] = useState('sepia');
  // Kích thước chữ: 'sm' | 'base' | 'lg'
  const [fontSize, setFontSize] = useState('base');
  // Kiểu phông chữ đọc: 'serif' (Merriweather sách in chuẩn) | 'sans' (Be Vietnam Pro hiện đại)
  const [fontType, setFontType] = useState('serif');
  const [currentChapter, setCurrentChapter] = useState(0);

  // Tự động ghi nhận log Đọc thử sách mẫu (+3 điểm sở thích)
  useEffect(() => {
    if (isOpen && book?.id) {
      trackPreviewSample(book.id, book.title || '');
    }
  }, [isOpen, book?.id, book?.title]);

  // Danh sách chương đọc thử
  const chapters = useMemo(() => {
    if (!book) return [];

    // Nếu sách có nội dung previewContent riêng từ Database / API
    if (book.previewContent) {
      const paragraphs = book.previewContent
        .split('\n\n')
        .map((p) => p.trim())
        .filter(Boolean);

      return [
        {
          title: 'Trích Đoạn Sách Mẫu',
          subtitle: `Trích từ tác phẩm chính thức "${book.title}" của ${book.authorName || 'tác giả'}`,
          content: paragraphs.length > 0 ? paragraphs : [book.previewContent],
        },
        {
          title: 'Lời Bình & Cảm Nhận Từ Ban Biên Tập',
          subtitle: 'Giá trị cốt lõi và bài học thực tiễn dành cho độc giả',
          content: [
            `Mỗi trang viết trong cuốn sách "${book.title}" đều chứa đựng tâm huyết đúc kết qua nhiều năm nghiên cứu và chiêm nghiệm của tác giả. Từng luận điểm không giáo điều khô cứng mà đi thẳng vào những vấn đề gần gũi nhất trong đời sống thường nhật.`,
            `Khi bạn mở rộng tâm trí để tiếp nhận những góc nhìn mới mẻ từ tác phẩm này, bạn sẽ nhận ra rằng việc thay đổi bản thân bắt đầu từ những thói quen giản dị nhất: sự chân thành khi lắng nghe, lòng trắc ẩn khi thấu hiểu và sự dũng cảm khi đưa ra quyết định.`,
            `Đây không chỉ là cuốn sách để đọc một lần rồi cất lên giá, mà là người bạn đồng hành đáng tin cậy để bạn lật mở lại mỗi khi cần tìm kiếm sự sáng suốt và nguồn cảm hứng tích cực.`,
          ],
        },
      ];
    }

    // Dữ liệu mẫu chuẩn mực tiếng Việt chất lượng cao
    return [
      {
        title: 'Lời Giới Thiệu & Mục Lục',
        subtitle: 'Hành trình khám phá chân trời tri thức mới',
        content: [
          `Cuốn sách “${book.title}” do tác giả ${book.authorName || 'tác giả'} chấp bút là một trong những công trình được ấp ủ và trau chuốt kỹ lưỡng nhất trước khi đến tay bạn đọc yêu sách trên toàn quốc.`,
          `Trong nhịp sống hiện đại chuyển động không ngừng, việc dành ra những khoảng lặng để đắm mình vào từng trang sách chính là liều thuốc quý giá nhất để nuôi dưỡng tâm hồn, mở mang thế giới quan và rèn giũa trí tuệ sâu sắc.`,
          `MỤC LỤC TỔNG QUAN:\n• Lời nói đầu từ Nhà xuất bản\n• Phần I: Những nền tảng cốt lõi định hình tư duy đột phá\n• Phần II: Nghệ thuật thấu hiểu và kết nối bền vững với mọi người\n• Phần III: Hành động thực tế để tạo nên bước ngoặt cuộc đời\n• Lời kết: Bắt đầu hành trình từ ngày hôm nay`,
        ],
      },
      {
        title: 'Chương 1: Những Bước Chân Đầu Tiên',
        subtitle: 'Khởi đầu từ việc thay đổi cách nhìn nhận thế giới',
        content: [
          `Khi đứng trước một ngã rẽ lớn của cuộc đời, phần lớn chúng ta thường mang trong mình sự do dự và nỗi hoài nghi về năng lực bản thân. Nhưng sự thật là, mọi vĩ nhân đều từng là những con người bình thường dám bước những bước đi đầu tiên trong mơ hồ.`,
          `Hãy thử tưởng tượng bạn đang cầm trên tay chiếc chìa khóa vạn năng để mở ra những cánh cửa cơ hội. Chiếc chìa khóa ấy không đến từ may mắn bên ngoài, mà được mài giũa từ lòng kiên trì, thái độ chân thành và khao khát học hỏi không ngừng.`,
          `“Điều kỳ diệu nhất không phải là bạn đang đứng ở đâu, mà là bạn đang hướng về phương trời nào.” Từng câu chữ trong chương này sẽ bóc tách những định kiến quen thuộc, giúp bạn nhận diện các rào cản vô hình đang kìm hãm tiềm năng vốn có.`,
          `Hãy đọc chậm rãi, suy ngẫm từng luận điểm và tự hỏi bản thân: “Nếu hôm nay ta không bắt đầu, thì đến khi nào ta mới thực sự sẵn sàng?”`,
        ],
      },
      {
        title: 'Chương 2: Sức Mạnh Của Sự Chân Thành',
        subtitle: 'Nghệ thuật chạm tới trái tim người khác',
        content: [
          `Có một quy luật bất biến trong giao tiếp nhân sinh: Sự chân thành luôn là con đường ngắn nhất dẫn đến sự tin tưởng bền vững. Không có kỹ xảo nào có thể thay thế được ánh mắt biết lắng nghe và trái tim biết thấu cảm.`,
          `Trong xã hội hiện đại với muôn vàn thông điệp ồn ào, người biết lắng nghe người khác một cách trọn vẹn chính là người sở hữu sức hút mạnh mẽ nhất. Khi bạn thực sự quan tâm đến niềm vui và nỗi trăn trở của người đối diện, cả vũ trụ xung quanh bạn cũng sẽ dịu dàng hơn.`,
          `Tác giả đã khéo léo lồng ghép những câu chuyện thực tế sinh động từ các nhân vật có thật, chứng minh rằng thành công thực sự không đo bằng những gì bạn lấy đi, mà đo bằng những giá trị nhân văn bạn để lại cho cuộc đời.`,
        ],
      },
    ];
  }, [book]);

  if (!isOpen || !book) return null;

  const currentCh = chapters[currentChapter] || chapters[0];

  // Màu nền và phong cách chủ đề đọc
  const THEME_STYLES = {
    light: 'bg-white text-slate-800 border-slate-200',
    sepia: 'bg-[#fbf0d9] text-[#2c2217] border-[#e8d5b5]',
    dark: 'bg-[#18181b] text-[#e4e4e7] border-zinc-800',
  };

  // Kích thước phông chữ đọc
  const FONT_SIZE_CLASSES = {
    sm: 'text-sm sm:text-base leading-relaxed',
    base: 'text-base sm:text-lg leading-loose',
    lg: 'text-lg sm:text-xl leading-[2.2]',
  };

  const handleAddToCart = () => {
    addToCart(book, 1);
    alert(`Đã thêm cuốn sách "${book.title}" vào giỏ hàng!`);
  };

  const handleBuyNow = () => {
    addToCart(book, 1);
    onClose();
    navigate('/checkout');
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4 bg-slate-950/75 backdrop-blur-sm animate-in fade-in duration-200">
      <div
        className={`relative w-full max-w-4xl h-[92vh] rounded-3xl shadow-2xl border overflow-hidden flex flex-col transition-colors duration-200 ${THEME_STYLES[theme]}`}
      >
        {/* ================= 1. HEADER & TOOLBAR ĐỌC SÁCH ================= */}
        <div className="px-5 py-3.5 border-b border-black/10 dark:border-white/10 flex items-center justify-between gap-4 flex-shrink-0">
          {/* Tựa sách & Tác giả */}
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-8 h-8 rounded-xl bg-sky-600 text-white flex items-center justify-center flex-shrink-0 shadow-xs">
              <BookOpen className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <h3 className="text-xs sm:text-sm font-black truncate max-w-xs sm:max-w-md">
                Đọc Thử: {book.title}
              </h3>
              <p className="text-[11px] opacity-75 truncate">
                Tác giả: <strong>{book.authorName || 'Chính thức'}</strong> • Bản quyền BookStore
              </p>
            </div>
          </div>

          {/* Các tùy chỉnh trải nghiệm đọc (Font, Size, Theme) */}
          <div className="flex items-center gap-2 flex-shrink-0">
            {/* Tùy chọn kiểu phông chữ: Có chân (Merriweather) hoặc Không chân (Be Vietnam Pro) */}
            <div className="hidden sm:flex items-center rounded-xl border border-black/15 dark:border-white/15 overflow-hidden text-xs">
              <button
                type="button"
                onClick={() => setFontType('serif')}
                className={`px-2.5 py-1 text-[11px] font-bold transition-colors cursor-pointer ${
                  fontType === 'serif'
                    ? 'bg-sky-600 text-white shadow-xs'
                    : 'hover:bg-black/10 dark:hover:bg-white/10 opacity-75'
                }`}
                title="Phông có chân Merriweather (Chuẩn sách in, êm mắt)"
              >
                Sách in
              </button>
              <button
                type="button"
                onClick={() => setFontType('sans')}
                className={`px-2.5 py-1 text-[11px] font-bold transition-colors cursor-pointer ${
                  fontType === 'sans'
                    ? 'bg-sky-600 text-white shadow-xs'
                    : 'hover:bg-black/10 dark:hover:bg-white/10 opacity-75'
                }`}
                title="Phông không chân Be Vietnam Pro (Hiện đại, nét rõ)"
              >
                Hiện đại
              </button>
            </div>

            {/* Đổi cỡ chữ */}
            <div className="flex items-center rounded-xl border border-black/15 dark:border-white/15 overflow-hidden text-xs">
              <button
                type="button"
                onClick={() => setFontSize('sm')}
                className={`px-2.5 py-1 font-bold cursor-pointer transition-colors ${
                  fontSize === 'sm' ? 'bg-black/15 dark:bg-white/20' : 'hover:bg-black/5'
                }`}
                title="Cỡ chữ nhỏ"
              >
                A-
              </button>
              <button
                type="button"
                onClick={() => setFontSize('base')}
                className={`px-2.5 py-1 font-bold cursor-pointer transition-colors ${
                  fontSize === 'base' ? 'bg-black/15 dark:bg-white/20' : 'hover:bg-black/5'
                }`}
                title="Cỡ chữ vừa (Mặc định)"
              >
                A
              </button>
              <button
                type="button"
                onClick={() => setFontSize('lg')}
                className={`px-2.5 py-1 font-bold cursor-pointer transition-colors ${
                  fontSize === 'lg' ? 'bg-black/15 dark:bg-white/20' : 'hover:bg-black/5'
                }`}
                title="Cỡ chữ lớn"
              >
                A+
              </button>
            </div>

            {/* Đổi Theme màu đọc */}
            <div className="flex items-center rounded-xl border border-black/15 dark:border-white/15 overflow-hidden text-xs">
              <button
                type="button"
                onClick={() => setTheme('light')}
                className={`p-1.5 cursor-pointer transition-colors ${
                  theme === 'light' ? 'bg-black/15' : 'hover:bg-black/5'
                }`}
                title="Chế độ Sáng (Nền trắng)"
              >
                <Sun className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => setTheme('sepia')}
                className={`p-1.5 cursor-pointer transition-colors ${
                  theme === 'sepia' ? 'bg-black/15' : 'hover:bg-black/5'
                }`}
                title="Chế độ Giấy Ngà (Kindle Sepia - Chống mỏi mắt)"
              >
                <Coffee className="w-4 h-4 text-amber-700" />
              </button>
              <button
                type="button"
                onClick={() => setTheme('dark')}
                className={`p-1.5 cursor-pointer transition-colors ${
                  theme === 'dark' ? 'bg-white/20' : 'hover:bg-black/5'
                }`}
                title="Chế độ Ban Đêm (Dark Mode)"
              >
                <Moon className="w-4 h-4 text-sky-400" />
              </button>
            </div>

            {/* Nút đóng X */}
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 hover:bg-black/10 dark:hover:bg-white/10 rounded-full transition-colors cursor-pointer ml-1"
              title="Đóng cửa sổ đọc thử"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* ================= 2. KHU VỰC ĐỌC SÁCH NỘI DUNG ================= */}
        <div className="flex-1 overflow-y-auto px-6 sm:px-16 md:px-24 py-8 space-y-6 scrollbar-thin">
          {/* Tiêu đề chương */}
          <div className="text-center space-y-2 pb-6 border-b border-black/10 dark:border-white/10 max-w-xl mx-auto">
            <span className="text-[11px] font-bold tracking-widest uppercase opacity-60">
              Trích Đoạn Đọc Thử Miễn Phí
            </span>
            <h2 className="text-xl sm:text-2xl font-black tracking-tight">
              {currentCh.title}
            </h2>
            <p className="text-xs sm:text-sm italic opacity-80">
              {currentCh.subtitle}
            </p>
          </div>

          {/* Các đoạn văn trích đoạn với phông chữ chuẩn tiếng Việt */}
          <div
            className={`max-w-2xl mx-auto space-y-6 sm:space-y-7 ${
              fontType === 'serif' ? 'font-book-reader' : 'font-sans-reader'
            } ${FONT_SIZE_CLASSES[fontSize]}`}
          >
            {currentCh.content.map((para, i) => (
              <p
                key={i}
                className="whitespace-pre-line text-justify indent-8 sm:indent-10 tracking-normal"
              >
                {para}
              </p>
            ))}

            {/* Dấu kết chương */}
            <div className="text-center py-6 opacity-40 select-none text-sm tracking-widest">
              ❖ ❖ ❖
            </div>

            {/* Hộp thông báo đọc hết phần trích đoạn */}
            <div className="p-6 rounded-2xl bg-black/5 dark:bg-white/5 border border-black/10 dark:border-white/10 text-center space-y-2 font-sans not-italic">
              <Sparkles className="w-6 h-6 mx-auto text-amber-500" />
              <h4 className="text-sm font-bold">
                Bạn Đã Đọc Hết Phần Trích Đoạn Đọc Thử
              </h4>
              <p className="text-xs opacity-80 max-w-md mx-auto leading-relaxed">
                Để tiếp tục thưởng thức trọn vẹn toàn bộ <strong>{book.pages || 320} trang</strong> sách chất lượng cao cùng các bài học sâu sắc tiếp theo, hãy đặt mua cuốn sách này ngay hôm nay!
              </p>
              {book.previewFileUrl && (
                <div className="pt-2">
                  <a
                    href={book.previewFileUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 text-xs text-sky-600 dark:text-sky-400 font-bold hover:underline"
                  >
                    <FileText className="w-3.5 h-3.5" />
                    <span>Mở file PDF trích đoạn đầy đủ</span>
                  </a>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* ================= 3. FOOTER ĐIỀU HƯỚNG VÀ MUA HÀNG ================= */}
        <div className="px-6 py-4 border-t border-black/10 dark:border-white/10 flex flex-col sm:flex-row items-center justify-between gap-4 flex-shrink-0 bg-black/5 dark:bg-white/5">
          {/* Chuyển chương đọc thử */}
          <div className="flex items-center gap-2 text-xs font-sans">
            <button
              type="button"
              disabled={currentChapter === 0}
              onClick={() => setCurrentChapter((c) => Math.max(0, c - 1))}
              className="px-3 py-1.5 rounded-xl border border-black/15 dark:border-white/15 disabled:opacity-30 font-bold flex items-center gap-1 cursor-pointer hover:bg-black/5 transition-colors"
            >
              <ChevronLeft className="w-4 h-4" />
              <span>Chương trước</span>
            </button>

            <span className="text-[11px] opacity-75 px-2 font-medium">
              Phần {currentChapter + 1} / {chapters.length}
            </span>

            <button
              type="button"
              disabled={currentChapter === chapters.length - 1}
              onClick={() => setCurrentChapter((c) => Math.min(chapters.length - 1, c + 1))}
              className="px-3 py-1.5 rounded-xl border border-black/15 dark:border-white/15 disabled:opacity-30 font-bold flex items-center gap-1 cursor-pointer hover:bg-black/5 transition-colors"
            >
              <span>Chương sau</span>
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>

          {/* Cụm giá tiền & nút mua nhanh */}
          <div className="flex items-center gap-3 font-sans">
            <div className="text-right">
              <span className="text-base sm:text-lg font-black text-rose-600 block">
                {book.salePrice ? book.salePrice.toLocaleString('vi-VN') : '68.000'} đ
              </span>
              {book.originalPrice > book.salePrice && (
                <span className="text-[11px] line-through opacity-50">
                  {book.originalPrice.toLocaleString('vi-VN')} đ
                </span>
              )}
            </div>

            <button
              type="button"
              onClick={handleAddToCart}
              className="px-4 py-2.5 rounded-xl border-2 border-sky-600 text-sky-600 dark:text-sky-400 hover:bg-sky-50 dark:hover:bg-sky-950/50 font-bold text-xs transition-colors cursor-pointer"
            >
              Thêm giỏ hàng
            </button>

            <button
              type="button"
              onClick={handleBuyNow}
              className="px-5 py-2.5 rounded-xl bg-sky-600 hover:bg-sky-700 text-white font-black text-xs shadow-md shadow-sky-600/20 transition-transform hover:scale-105 cursor-pointer flex items-center gap-1.5"
            >
              <ShoppingBag className="w-4 h-4" />
              <span>Mua Ngay Cuốn Sách</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
