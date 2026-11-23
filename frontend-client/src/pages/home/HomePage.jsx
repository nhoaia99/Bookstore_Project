import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  Sparkles,
  ArrowRight,
  Flame,
  Award,
  BookOpen,
  TrendingUp,
  Clock,
  ChevronLeft,
  ChevronRight,
  ShieldCheck,
  Truck,
  RotateCcw,
  CreditCard,
  Gift,
  Smile,
  Globe,
  PenLine
} from 'lucide-react';
import BookCard from '../../components/book/BookCard';
import { categoryService } from '../../services/categoryService';
import bookService from '../../services/bookService';
import RecommendationTabs, { RecentlyViewedStrip } from '../../components/book/RecommendationSections';
import { useAuth } from '../../context/AuthContext';

// Slide dữ liệu cho Hero Banner Slider
const HERO_SLIDES = [
  {
    id: 1,
    tag: 'Hội Sách Khuyến Mãi 2026',
    title: 'Mở Trang Sách Mới, Khơi Dậy Tri Thức Mới',
    subtitle: 'Ưu đãi giảm giá độc quyền đến 40% cho hơn 10.000 tựa sách bán chạy từ NXB Trẻ, Kim Đồng & First News.',
    btnText: 'Khám phá ngay',
    btnLink: '/books?sale=true',
    accentColor: 'from-sky-700 via-sky-600 to-indigo-800',
  },
  {
    id: 2,
    tag: 'Tác Phẩm Kinh Điển Vượt Thời Gian',
    title: 'Hành Trình Chinh Phục Giấc Mơ & Hạnh Phúc',
    subtitle: 'Khám phá những kiệt tác văn học kinh điển chạm đến trái tim hàng triệu độc giả qua nhiều thế hệ.',
    btnText: 'Xem sách văn học',
    btnLink: '/category/sach-van-hoc',
    accentColor: 'from-amber-700 via-rose-700 to-purple-800',
  },
  {
    id: 3,
    tag: 'Đầu Tư Cho Tương Lai',
    title: 'Làm Chủ Tài Chính & Nâng Tầm Tư Duy',
    subtitle: 'Bộ sưu tập sách Kinh Tế, Quản Trị và Khởi Nghiệp dành riêng cho các nhà lãnh đạo và doanh nhân thế hệ mới.',
    btnText: 'Xem sách kinh tế',
    btnLink: '/category/sach-kinh-te',
    accentColor: 'from-emerald-700 via-teal-700 to-sky-800',
  },
];

export default function HomePage() {
  const [currentSlide, setCurrentSlide] = useState(0);

  // Countdown timer cho Flash Sale (giả lập)
  const [timeLeft, setTimeLeft] = useState({
    hours: 8,
    minutes: 45,
    seconds: 32,
  });

  // Tự động chuyển slide banner mỗi 5 giây
  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentSlide((prev) => (prev + 1) % HERO_SLIDES.length);
    }, 5000);
    return () => clearInterval(timer);
  }, []);

  // Countdown timer effect
  useEffect(() => {
    const interval = setInterval(() => {
      setTimeLeft((prev) => {
        if (prev.seconds > 0) return { ...prev, seconds: prev.seconds - 1 };
        if (prev.minutes > 0) return { ...prev, minutes: 59, seconds: 59 };
        if (prev.hours > 0) return { ...prev, hours: prev.hours - 1, minutes: 59, seconds: 59 };
        return { hours: 12, minutes: 0, seconds: 0 };
      });
    }, 1000);
    return () => clearInterval(interval);
  }, []);

  // Toàn bộ dữ liệu lấy trực tiếp từ Backend API (MySQL), không dùng dữ liệu giả
  const [categories, setCategories] = useState([]);
  const [flashSaleBooks, setFlashSaleBooks] = useState([]);
  const [bestSellerBooks, setBestSellerBooks] = useState([]);
  const [newReleaseBooks, setNewReleaseBooks] = useState([]);
  const [featuredAuthors, setFeaturedAuthors] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState('');

  useEffect(() => {
    let cancelled = false;
    setIsLoading(true);
    setLoadError('');

    Promise.all([categoryService.getCategoryTree(), bookService.getHomeBooks()])
      .then(([cats, home]) => {
        if (cancelled) return;
        setCategories(cats);
        setFlashSaleBooks(home.flashSaleBooks.slice(0, 4));
        setBestSellerBooks(home.bestSellerBooks.slice(0, 4));
        setNewReleaseBooks(home.newReleaseBooks.slice(0, 4));
        setFeaturedAuthors(home.featuredAuthors.slice(0, 3));
      })
      .catch((err) => {
        if (!cancelled) setLoadError(err?.message || 'Không thể tải dữ liệu từ máy chủ.');
      })
      .finally(() => {
        if (!cancelled) setIsLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, []);

  // Gợi ý sách theo hoạt động của khách (GET /api/recommendations/me).
  // Tải lại khi đăng nhập / đăng xuất để chuyển giữa gợi ý theo phiên khách và theo tài khoản.
  const { isAuthenticated } = useAuth();
  const [recommendationSections, setRecommendationSections] = useState([]);

  useEffect(() => {
    let cancelled = false;
    bookService
      .getRecommendations()
      .then((sections) => {
        // Trang chủ đã có khối "Sách bán chạy" riêng, giỏ hàng có trên header nên chỉ giữ các khối gợi ý cá nhân
        if (!cancelled) {
          setRecommendationSections(sections.filter((s) => !['bestsellers', 'in_cart'].includes(s.key)));
        }
      })
      .catch(() => {
        if (!cancelled) setRecommendationSections([]);
      });
    return () => {
      cancelled = true;
    };
  }, [isAuthenticated]);

  // Tách khối "đã xem gần đây" (hiển thị dạng dải nhỏ cuối trang) khỏi các khối gợi ý dạng tab
  const recentlyViewedBooks =
    recommendationSections.find((s) => s.key === 'recently_viewed')?.books || [];
  const tabSections = recommendationSections.filter((s) => s.key !== 'recently_viewed');

  // Sách nổi bật trên banner: 3 cuốn bán chạy nhất thật trong DB
  const heroBook = bestSellerBooks[currentSlide] || null;

  const getCategoryIcon = (iconName) => {
    switch (iconName) {
      case 'TrendingUp': return <TrendingUp className="w-5 h-5 text-emerald-600" />;
      case 'BookOpen': return <BookOpen className="w-5 h-5 text-sky-600" />;
      case 'Sparkles': return <Sparkles className="w-5 h-5 text-amber-600" />;
      case 'Smile': return <Smile className="w-5 h-5 text-rose-600" />;
      case 'Globe': return <Globe className="w-5 h-5 text-indigo-600" />;
      default: return <BookOpen className="w-5 h-5 text-sky-600" />;
    }
  };

  return (
    <div className="space-y-12 font-sans">
      {/* 1. HERO BANNER SLIDER */}
      <section className="relative overflow-hidden text-white">
        <div
          className={`bg-gradient-to-r ${HERO_SLIDES[currentSlide].accentColor} py-12 md:py-16 transition-all duration-700`}
        >
          <div className="max-w-7xl mx-auto px-4 grid grid-cols-1 md:grid-cols-12 gap-8 items-center">
            {/* Banner Text Left */}
            <div className="md:col-span-7 space-y-4">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/20 backdrop-blur-md text-amber-300 text-xs font-bold tracking-wide">
                <Sparkles className="w-3.5 h-3.5" />
                {HERO_SLIDES[currentSlide].tag}
              </span>

              <h1 className="text-3xl sm:text-5xl font-black leading-tight tracking-tight drop-shadow-sm">
                {HERO_SLIDES[currentSlide].title}
              </h1>

              <p className="text-slate-100 text-sm sm:text-base max-w-xl leading-relaxed">
                {HERO_SLIDES[currentSlide].subtitle}
              </p>

              <div className="flex flex-wrap items-center gap-3 pt-3">
                <Link
                  to={HERO_SLIDES[currentSlide].btnLink}
                  className="px-6 py-3.5 bg-amber-400 hover:bg-amber-300 text-slate-900 font-extrabold rounded-xl text-sm transition-all shadow-lg shadow-amber-400/25 flex items-center gap-2 hover:scale-105"
                >
                  <span>{HERO_SLIDES[currentSlide].btnText}</span>
                  <ArrowRight className="w-4 h-4" />
                </Link>

                <Link
                  to="/books"
                  className="px-5 py-3.5 bg-white/10 hover:bg-white/20 text-white font-semibold rounded-xl text-sm border border-white/20 backdrop-blur-sm transition-all"
                >
                  Tất cả tựa sách
                </Link>
              </div>
            </div>

            {/* Banner Book Right Preview */}
            <div className="md:col-span-5 flex justify-center">
              <div className="relative group">
                <div className="w-64 sm:w-72 aspect-[3/4] rounded-2xl overflow-hidden shadow-2xl border-4 border-white/25 transform rotate-2 group-hover:rotate-0 transition-transform duration-500 bg-white/10">
                  {heroBook ? (
                    <Link to={`/books/${heroBook.slug}`}>
                      <img
                        src={heroBook.images[0]}
                        alt={heroBook.title}
                        className="w-full h-full object-cover"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/20 to-transparent flex flex-col justify-end p-5">
                        <span className="text-amber-400 text-xs font-bold uppercase tracking-wider">
                          {heroBook.categoryName}
                        </span>
                        <h3 className="text-lg font-bold text-white line-clamp-1">
                          {heroBook.title}
                        </h3>
                        <p className="text-xs text-slate-300">
                          {heroBook.authorName} • Đã bán {heroBook.soldCount.toLocaleString('vi-VN')} cuốn
                        </p>
                      </div>
                    </Link>
                  ) : (
                    <div className="w-full h-full animate-pulse" />
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Carousel Prev/Next Buttons */}
        <button
          onClick={() => setCurrentSlide((prev) => (prev - 1 + HERO_SLIDES.length) % HERO_SLIDES.length)}
          className="absolute left-4 top-1/2 -translate-y-1/2 p-2.5 rounded-full bg-white/20 hover:bg-white/40 text-white backdrop-blur-md transition-all hidden sm:flex cursor-pointer"
          title="Slide trước"
        >
          <ChevronLeft className="w-5 h-5" />
        </button>
        <button
          onClick={() => setCurrentSlide((prev) => (prev + 1) % HERO_SLIDES.length)}
          className="absolute right-4 top-1/2 -translate-y-1/2 p-2.5 rounded-full bg-white/20 hover:bg-white/40 text-white backdrop-blur-md transition-all hidden sm:flex cursor-pointer"
          title="Slide kế"
        >
          <ChevronRight className="w-5 h-5" />
        </button>

        {/* Dots Indicator */}
        <div className="absolute bottom-4 left-1/2 -translate-x-1/2 flex items-center gap-2">
          {HERO_SLIDES.map((_, idx) => (
            <button
              key={idx}
              onClick={() => setCurrentSlide(idx)}
              className={`h-2 rounded-full transition-all cursor-pointer ${
                currentSlide === idx ? 'w-8 bg-amber-400' : 'w-2 bg-white/50 hover:bg-white/80'
              }`}
            />
          ))}
        </div>
      </section>

      {/* TRẠNG THÁI TẢI DỮ LIỆU TỪ BACKEND */}
      {(isLoading || loadError) && (
        <div className="max-w-7xl mx-auto px-4">
          {isLoading && !loadError && (
            <div className="p-4 rounded-2xl bg-sky-50 border border-sky-100 text-sky-700 text-xs font-semibold animate-pulse">
              Đang tải dữ liệu sách từ máy chủ...
            </div>
          )}
          {loadError && (
            <div className="p-4 rounded-2xl bg-amber-50 border border-amber-200 text-amber-800 text-xs font-semibold flex flex-wrap items-center justify-between gap-3 shadow-xs">
              <span>{loadError}</span>
              <button
                onClick={() => window.location.reload()}
                className="px-3 py-1.5 bg-amber-600 hover:bg-amber-700 text-white rounded-lg text-xs font-bold transition shadow-xs"
              >
                Tải lại trang
              </button>
            </div>
          )}
        </div>
      )}

      {/* 2. KHÁM PHÁ DANH MỤC NỔI BẬT */}
      <section className="max-w-7xl mx-auto px-4">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h2 className="text-xl sm:text-2xl font-black text-slate-800">Danh Mục Nổi Bật</h2>
            <p className="text-xs text-slate-500">Tìm kiếm nhanh sách theo chủ đề bạn yêu thích</p>
          </div>
          <Link to="/books" className="text-xs font-bold text-sky-600 hover:underline flex items-center gap-1">
            Xem tất cả &rarr;
          </Link>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
          {categories.map((cat) => (
            <Link
              key={cat.id}
              to={`/category/${cat.slug}`}
              className="group p-5 rounded-2xl bg-white border border-slate-200/80 hover:border-sky-300 hover:shadow-lg transition-all duration-200 flex flex-col items-center text-center text-slate-700"
            >
              <div className="w-14 h-14 rounded-2xl bg-slate-50 group-hover:bg-sky-50 flex items-center justify-center mb-3 transition-colors group-hover:scale-110 duration-200">
                {getCategoryIcon(cat.icon)}
              </div>
              <h3 className="text-xs font-bold text-slate-800 group-hover:text-sky-600 transition-colors line-clamp-1 mb-1">
                {cat.name}
              </h3>
              <span className="text-[11px] text-slate-400">
                {cat.children?.length ?? 0} danh mục con
              </span>
            </Link>
          ))}
        </div>
      </section>

      {/* 2B. GỢI Ý DÀNH CHO BẠN (THEO HOẠT ĐỘNG XEM / TÌM KIẾM / MUA SÁCH) */}
      {tabSections.length > 0 && (
        <section className="max-w-7xl mx-auto px-4">
          <RecommendationTabs sections={tabSections} />
        </section>
      )}

      {/* 3. KHUYẾN MÃI HOT (FLASH SALE VỚI COUNTDOWN TIMER) */}
      <section className="max-w-7xl mx-auto px-4">
        <div className="rounded-3xl bg-gradient-to-r from-rose-500 via-rose-600 to-amber-500 p-1 shadow-lg">
          <div className="bg-white rounded-[22px] p-6 sm:p-8">
            {/* Header Flash Sale */}
            <div className="flex flex-wrap items-center justify-between gap-4 pb-6 mb-6 border-b border-slate-100">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-rose-500 text-white flex items-center justify-center shadow-md shadow-rose-500/30 animate-bounce">
                  <Flame className="w-6 h-6" />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <h2 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight">
                      Flash Sale Hôm Nay
                    </h2>
                    <span className="bg-rose-100 text-rose-700 text-[10px] font-black px-2 py-0.5 rounded-full uppercase">
                      Giảm đến 40%
                    </span>
                  </div>
                  <p className="text-xs text-slate-500">Số lượng có hạn, nhanh tay kẻo hết</p>
                </div>
              </div>

              {/* Countdown Clocks */}
              <div className="flex items-center gap-2 bg-slate-900 text-white px-4 py-2 rounded-2xl shadow-sm text-xs font-bold">
                <Clock className="w-4 h-4 text-amber-400" />
                <span className="text-slate-400 hidden sm:inline">Kết thúc sau:</span>
                <span className="bg-slate-800 px-2 py-1 rounded-lg font-mono text-amber-400 font-black">
                  {String(timeLeft.hours).padStart(2, '0')}
                </span>
                <span>:</span>
                <span className="bg-slate-800 px-2 py-1 rounded-lg font-mono text-amber-400 font-black">
                  {String(timeLeft.minutes).padStart(2, '0')}
                </span>
                <span>:</span>
                <span className="bg-slate-800 px-2 py-1 rounded-lg font-mono text-amber-400 font-black">
                  {String(timeLeft.seconds).padStart(2, '0')}
                </span>
              </div>
            </div>

            {/* Flash Sale Grid with BookCards */}
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4 sm:gap-6">
              {flashSaleBooks.map((book) => (
                <BookCard key={book.id} book={book} />
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* 4. SÁCH BÁN CHẠY NHẤT (DỰA THEO sold_count TRONG DB) */}
      <section className="max-w-7xl mx-auto px-4">
        <div className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200/80 shadow-sm space-y-6">
          <div className="flex items-center justify-between pb-4 border-b border-slate-100">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-amber-500 text-white flex items-center justify-center shadow-md shadow-amber-500/20">
                <Award className="w-6 h-6" />
              </div>
              <div>
                <h2 className="text-xl sm:text-2xl font-black text-slate-900">
                  Sách Bán Chạy Nhất (Best Sellers)
                </h2>
                <p className="text-xs text-slate-500">
                  Các ấn phẩm được bạn đọc đặt mua nhiều nhất trong tháng
                </p>
              </div>
            </div>

            <Link
              to="/books?sort=sold_desc"
              className="text-xs font-bold text-sky-600 hover:underline flex items-center gap-1"
            >
              Xem bảng xếp hạng &rarr;
            </Link>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4 sm:gap-6">
            {bestSellerBooks.map((book, index) => (
              <BookCard key={book.id} book={book} rank={index + 1} />
            ))}
          </div>
        </div>
      </section>

      {/* 5. SÁCH MỚI PHÁT HÀNH */}
      <section className="max-w-7xl mx-auto px-4">
        <div className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200/80 shadow-sm space-y-6">
          <div className="flex items-center justify-between pb-4 border-b border-slate-100">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-sky-600 text-white flex items-center justify-center shadow-md shadow-sky-600/20">
                <BookOpen className="w-6 h-6" />
              </div>
              <div>
                <h2 className="text-xl sm:text-2xl font-black text-slate-900">
                  Sách Mới Phát Hành
                </h2>
                <p className="text-xs text-slate-500">
                  Cập nhật các đầu sách mới nhất từ các nhà xuất bản
                </p>
              </div>
            </div>

            <Link
              to="/books?sort=newest"
              className="text-xs font-bold text-sky-600 hover:underline flex items-center gap-1"
            >
              Xem thêm sách mới &rarr;
            </Link>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4 sm:gap-6">
            {newReleaseBooks.map((book) => (
              <BookCard key={book.id} book={book} />
            ))}
          </div>
        </div>
      </section>

      {/* 6. TÁC GIẢ NỔI BẬT */}
      <section className="max-w-7xl mx-auto px-4">
        <div className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200/80 shadow-sm space-y-6">
          <div className="flex items-center justify-between pb-4 border-b border-slate-100">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-violet-500 text-white flex items-center justify-center shadow-md shadow-violet-500/20">
                <PenLine className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-xl sm:text-2xl font-black text-slate-900">Tác Giả Nổi Bật</h2>
                <p className="text-xs text-slate-500">Gặp gỡ các cây bút hàng đầu được hàng triệu độc giả ái mộ</p>
              </div>
            </div>
            <Link to="/authors" className="text-xs font-bold text-sky-600 hover:underline">
              Xem tất cả tác giả &rarr;
            </Link>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
            {featuredAuthors.map((author) => (
              <Link
                key={author.id}
                to={`/authors/${author.slug}`}
                className="group p-4 rounded-2xl bg-slate-50 hover:bg-sky-50 border border-slate-200/80 hover:border-sky-300 transition-all flex items-center gap-4"
              >
                <div className="w-14 h-14 rounded-full overflow-hidden bg-slate-200 ring-2 ring-white shadow-sm flex-shrink-0 group-hover:scale-105 transition-transform">
                  <img
                    src={author.avatarUrl}
                    alt={author.name}
                    className="w-full h-full object-cover"
                  />
                </div>
                <div>
                  <h4 className="text-sm font-bold text-slate-800 group-hover:text-sky-600 transition-colors">
                    {author.name}
                  </h4>
                  <span className="text-xs text-slate-500 group-hover:text-sky-600 font-medium transition-colors">
                    Khám phá các tác phẩm &rarr;
                  </span>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* 7. SÁCH BẠN ĐÃ XEM GẦN ĐÂY (DẢI GỌN CUỐI TRANG) */}
      {recentlyViewedBooks.length > 0 && (
        <section className="max-w-7xl mx-auto px-4">
          <RecentlyViewedStrip books={recentlyViewedBooks} />
        </section>
      )}
    </div>
  );
}
