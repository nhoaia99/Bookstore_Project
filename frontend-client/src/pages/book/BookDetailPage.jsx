import React, { useState, useEffect, useCallback } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import {
  Star,
  ShoppingBag,
  Heart,
  ShieldCheck,
  Truck,
  RotateCcw,
  ChevronRight,
  Check,
  CheckCircle2,
  Calendar,
  Share2,
  BookOpen,
  Info,
  MessageSquare
} from 'lucide-react';
import { useCart } from '../../context/CartContext';
import { useAuth } from '../../context/AuthContext';
import BookCard from '../../components/book/BookCard';
import { RelatedBooksGrid } from '../../components/book/RecommendationSections';
import BookPreviewModal from '../../components/book/BookPreviewModal';
import bookService from '../../services/bookService';
import reviewService from '../../services/reviewService';
import wishlistService from '../../services/wishlistService';
import { trackUserAction } from '../../services/userTracker';

export default function BookDetailPage() {
  const { slug } = useParams();
  const navigate = useNavigate();
  const { addToCart } = useCart();
  const { isAuthenticated, user, openAuthModal } = useAuth();

  // Chi tiết sách lấy từ GET /api/books/{slug} (dữ liệu thật từ MySQL)
  const [book, setBook] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState('');

  // Gallery hình ảnh
  const [selectedImage, setSelectedImage] = useState('');
  const [quantity, setQuantity] = useState(1);
  const [activeTab, setActiveTab] = useState('description');
  const [isFavorite, setIsFavorite] = useState(false);
  const [isAddedFeedback, setIsAddedFeedback] = useState(false);
  const [isPreviewOpen, setIsPreviewOpen] = useState(false);

  // Đánh giá khách hàng và sách liên quan đều lấy từ Backend
  const [reviewsList, setReviewsList] = useState([]);
  const [reviewStats, setReviewStats] = useState({
    averageRating: 0,
    totalReviews: 0,
    breakdown: { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 },
  });
  const [relatedBooks, setRelatedBooks] = useState([]);
  // Các khối sách liên quan từ GET /api/books/{id}/similar (người mua cũng mua, cùng tác giả, cùng thể loại)
  const [similarSections, setSimilarSections] = useState([]);
  const [newRating, setNewRating] = useState(5);
  const [newComment, setNewComment] = useState('');
  const [hoverRating, setHoverRating] = useState(0);
  const [isSubmittingReview, setIsSubmittingReview] = useState(false);
  const [reviewMessage, setReviewMessage] = useState({ type: '', text: '' });

  const loadReviews = useCallback(async (bookId) => {
    try {
      const data = await reviewService.getBookReviews(bookId);
      setReviewsList(data.reviews);
      setReviewStats({
        averageRating: data.averageRating,
        totalReviews: data.totalReviews,
        breakdown: data.breakdown,
      });
    } catch {
      setReviewsList([]);
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    setIsLoading(true);
    setLoadError('');

    bookService
      .getBookBySlug(slug)
      .then((realBook) => {
        if (cancelled) return;
        setBook(realBook);
        setSelectedImage(realBook.images[0]);
        setQuantity(1);
        setReviewMessage({ type: '', text: '' });
        window.scrollTo({ top: 0, behavior: 'smooth' });

        loadReviews(realBook.id);

        // Dự phòng: sách bán chạy cùng thể loại (dùng khi API gợi ý lỗi hoặc không có kết quả)
        const loadCategoryFallback = () =>
          bookService
            .getBooks({
              size: 5,
              sort: 'sold_desc',
              categorySlug: realBook.subCategorySlug || realBook.categorySlug || undefined,
            })
            .then((res) => {
              if (!cancelled) {
                setRelatedBooks(res.content.filter((b) => b.id !== realBook.id).slice(0, 4));
              }
            })
            .catch(() => {
              if (!cancelled) setRelatedBooks([]);
            });

        setSimilarSections([]);
        bookService
          .getSimilarBooks(realBook.id)
          .then((sections) => {
            if (cancelled) return;
            setSimilarSections(sections);
            if (sections.length === 0) loadCategoryFallback();
          })
          .catch(() => {
            if (!cancelled) loadCategoryFallback();
          });
      })
      .catch((err) => {
        if (!cancelled) {
          setBook(null);
          setLoadError(err?.message || 'Không tìm thấy cuốn sách này.');
        }
      })
      .finally(() => {
        if (!cancelled) setIsLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [slug, loadReviews]);

  const isOutOfStock = book ? (book.stockQuantity ?? book.stock_quantity ?? 1) <= 0 : false;

  const handleAddToCart = () => {
    if (!isAuthenticated) {
      openAuthModal('login');
      return;
    }
    if (isOutOfStock) return;
    const added = addToCart(book, quantity);
    if (added !== false) {
      setIsAddedFeedback(true);
      setTimeout(() => setIsAddedFeedback(false), 2000);
    }
  };

  const handleBuyNow = () => {
    if (!isAuthenticated) {
      openAuthModal('login');
      return;
    }
    if (isOutOfStock) return;
    const added = addToCart(book, quantity);
    if (added !== false) {
      navigate('/checkout');
    }
  };

  const handleSubmitReview = async (e) => {
    e.preventDefault();
    if (!isAuthenticated) {
      openAuthModal('login');
      return;
    }
    if (!newComment.trim()) {
      setReviewMessage({ type: 'error', text: 'Vui lòng nhập nhận xét của bạn.' });
      return;
    }

    setIsSubmittingReview(true);
    setReviewMessage({ type: '', text: '' });
    try {
      await reviewService.createReview({
        bookId: book.id,
        rating: newRating,
        comment: newComment.trim(),
      });
      setNewComment('');
      setNewRating(5);
      setReviewMessage({ type: 'success', text: 'Cảm ơn bạn! Đánh giá đã được gửi thành công.' });
      await loadReviews(book.id);
    } catch (err) {
      setReviewMessage({ type: 'error', text: err?.message || 'Không thể gửi đánh giá. Vui lòng thử lại!' });
    } finally {
      setIsSubmittingReview(false);
    }
  };

  // Trạng thái tải / lỗi / không tìm thấy
  if (isLoading) {
    return (
      <div className="max-w-7xl mx-auto px-4 py-24 text-center text-sm font-semibold text-slate-400 animate-pulse">
        Đang tải thông tin sách...
      </div>
    );
  }

  if (loadError || !book) {
    return (
      <div className="max-w-7xl mx-auto px-4 py-24 text-center space-y-4">
        <p className="text-sm font-semibold text-rose-600">
          {loadError || 'Không tìm thấy cuốn sách này.'}
        </p>
        <Link to="/books" className="inline-block text-xs font-bold text-sky-600 hover:underline">
          &larr; Quay lại danh sách sách
        </Link>
      </div>
    );
  }

  const discountPercent =
    book.discountPercent ||
    Math.round(((book.originalPrice - book.salePrice) / book.originalPrice) * 100);

  return (
    <div className="max-w-7xl mx-auto px-4 py-8 font-sans space-y-12">
      {/* 1. BREADCRUMBS */}
      <nav className="flex items-center gap-2 text-xs text-slate-500">
        <Link to="/" className="hover:text-sky-600 transition-colors">
          Trang chủ
        </Link>
        <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
        <Link to="/books" className="hover:text-sky-600 transition-colors">
          Tất cả sách
        </Link>
        <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
        <Link
          to={`/category/${book.categorySlug}`}
          className="hover:text-sky-600 transition-colors"
        >
          {book.categoryName}
        </Link>
        <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
        <span className="text-slate-800 font-bold truncate max-w-sm">
          {book.title}
        </span>
      </nav>

      {/* 2. KHU VỰC CHI TIẾT SÁCH (GALLERY + INFO + ACTION) */}
      <div className="bg-white rounded-3xl p-6 sm:p-10 border border-slate-200/80 shadow-sm grid grid-cols-1 lg:grid-cols-12 gap-10">
        {/* ================= BÊN TRÁI: IMAGE GALLERY ================= */}
        <div className="lg:col-span-5 space-y-4">
          {/* Ảnh chính lớn có Zoom Preview */}
          <div className="relative aspect-[3/4] w-full rounded-2xl overflow-hidden bg-slate-50 border border-slate-100 flex items-center justify-center group shadow-inner">
            <img
              src={selectedImage}
              alt={book.title}
              className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
            />
            {discountPercent > 0 && (
              <span className="absolute top-4 left-4 bg-rose-500 text-white text-xs font-black px-2.5 py-1 rounded-lg shadow-md">
                GIẢM {discountPercent}%
              </span>
            )}
          </div>

          {/* Thumbnails danh sách ảnh phụ từ book_images */}
          <div className="flex items-center gap-3 overflow-x-auto pb-1 scrollbar-none">
            {book.images.map((img, idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => setSelectedImage(img)}
                className={`w-20 aspect-[3/4] rounded-xl overflow-hidden border-2 transition-all flex-shrink-0 cursor-pointer ${
                  selectedImage === img
                    ? 'border-sky-600 shadow-md scale-105'
                    : 'border-slate-200 hover:border-sky-300 opacity-70 hover:opacity-100'
                }`}
              >
                <img
                  src={img}
                  alt={`Thumbnail ${idx + 1}`}
                  className="w-full h-full object-cover"
                />
              </button>
            ))}
          </div>

          {/* Chia sẻ & Yêu thích */}
          <div className="flex items-center justify-between pt-2 px-1 text-xs text-slate-500">
            <button
              type="button"
              onClick={async () => {
                if (!isAuthenticated) {
                  openAuthModal('login');
                  return;
                }
                try {
                  setIsFavorite((prev) => !prev);
                  await wishlistService.toggleWishlist(book.id);
                } catch (err) {
                  setIsFavorite((prev) => !prev);
                  console.warn('[BookDetailPage] Lỗi cập nhật yêu thích:', err?.message);
                }
              }}
              className={`flex items-center gap-1.5 font-semibold transition-colors cursor-pointer ${
                isFavorite ? 'text-rose-600' : 'hover:text-rose-600'
              }`}
            >
              <Heart className={`w-4 h-4 ${isFavorite ? 'fill-current' : ''}`} />
              <span>{isFavorite ? 'Đã lưu vào yêu thích' : 'Thêm vào yêu thích'}</span>
            </button>
            <button
              onClick={() => {
                navigator.clipboard.writeText(window.location.href);
                alert('Đã sao chép link sách vào clipboard!');
              }}
              className="flex items-center gap-1.5 hover:text-sky-600 font-semibold transition-colors cursor-pointer"
            >
              <Share2 className="w-4 h-4" />
              <span>Chia sẻ</span>
            </button>
          </div>

          {/* NÚT ĐỌC THỬ SÁCH MẪU (LOOK INSIDE) */}
          <button
            type="button"
            onClick={() => {
              setIsPreviewOpen(true);
              if (book?.id) {
                trackUserAction('PREVIEW_SAMPLE', book.id, {
                  bookId: book.id,
                  title: book.title,
                  slug: book.slug,
                  authorName: book.authorName,
                });
              }
            }}
            className="w-full py-3.5 px-4 rounded-2xl bg-gradient-to-r from-sky-50 via-indigo-50 to-amber-50 border-2 border-sky-200 text-sky-800 hover:border-sky-500 hover:shadow-md font-black text-xs sm:text-sm transition-all flex items-center justify-center gap-2 cursor-pointer shadow-xs group"
          >
            <BookOpen className="w-4 h-4 text-sky-600 group-hover:scale-110 transition-transform" />
            <span>Đọc Thử Sách Mẫu (Look Inside)</span>
          </button>
        </div>

        {/* ================= BÊN PHẢI: THÔNG TIN VÀ NÚT MUA ================= */}
        <div className="lg:col-span-7 flex flex-col justify-between space-y-6">
          <div className="space-y-4">
            {/* Phân loại & Tình trạng kho */}
            <div className="flex flex-wrap items-center gap-2">
              <span className="px-3 py-1 rounded-full bg-sky-50 text-sky-700 font-bold text-xs uppercase tracking-wider">
                {book.subCategoryName || book.categoryName}
              </span>
              <span className="px-3 py-1 rounded-full bg-emerald-50 text-emerald-700 font-bold text-xs flex items-center gap-1">
                <Check className="w-3.5 h-3.5" />
                Còn hàng ({book.stockQuantity} cuốn)
              </span>
              <span className="text-xs text-slate-400 ml-auto">SKU: {book.sku}</span>
            </div>

            {/* Tiêu đề sách */}
            <h1 className="text-2xl sm:text-3xl font-black text-slate-900 leading-snug">
              {book.title}
            </h1>

            {/* Tác giả & Nhà xuất bản */}
            <div className="flex flex-wrap items-center gap-4 text-xs text-slate-600">
              <p>
                Tác giả:{' '}
                {book.authors.length > 0 ? (
                  book.authors.map((author, idx) => (
                    <React.Fragment key={author.id}>
                      {idx > 0 && ', '}
                      <Link
                        to={`/authors/${author.slug}`}
                        className="text-sky-600 font-bold hover:underline"
                      >
                        {author.name}
                      </Link>
                    </React.Fragment>
                  ))
                ) : (
                  <span className="font-semibold text-slate-800">Đang cập nhật</span>
                )}
              </p>
              <span>•</span>
              <p>
                Nhà xuất bản:{' '}
                <strong className="text-slate-800 font-semibold">{book.publisherName}</strong>
              </p>
              <span>•</span>
              <p>
                Hình thức:{' '}
                <span className="font-semibold text-slate-800">
                  {book.coverType === 'paperback' ? 'Bìa mềm' : 'Bìa cứng'}
                </span>
              </p>
            </div>

            {/* Đánh giá sao & lượt bán */}
            <div className="flex items-center gap-4 text-xs pb-4 border-b border-slate-100">
              <div className="flex items-center text-amber-400">
                <Star className="w-4 h-4 fill-current" />
                <span className="font-black text-slate-900 ml-1.5 text-sm">{book.rating}</span>
              </div>
              <span className="text-slate-500 font-medium">({book.reviewCount} đánh giá)</span>
              <span>•</span>
              <span className="text-slate-600 font-semibold">
                Đã bán {book.soldCount.toLocaleString('vi-VN')} cuốn
              </span>
            </div>

            {/* KHỐI GIÁ BÁN */}
            <div className="p-5 rounded-2xl bg-slate-50 border border-slate-200/80 flex flex-wrap items-baseline gap-4">
              <span className="text-3xl sm:text-4xl font-black text-rose-600">
                {book.salePrice.toLocaleString('vi-VN')} đ
              </span>
              {book.originalPrice > book.salePrice && (
                <>
                  <span className="text-sm text-slate-400 line-through">
                    {book.originalPrice.toLocaleString('vi-VN')} đ
                  </span>
                  <span className="px-2.5 py-1 rounded-lg bg-rose-500 text-white text-xs font-black">
                    Tiết kiệm {(book.originalPrice - book.salePrice).toLocaleString('vi-VN')} đ
                  </span>
                </>
              )}
            </div>

            {/* THÔNG SỐ NHANH */}
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 p-4 rounded-2xl bg-white border border-slate-100 text-xs text-slate-600">
              <div>
                <span className="text-slate-400 block">Mã ISBN:</span>
                <span className="font-bold text-slate-800">{book.isbn}</span>
              </div>
              <div>
                <span className="text-slate-400 block">Số trang:</span>
                <span className="font-bold text-slate-800">{book.pages} trang</span>
              </div>
              <div>
                <span className="text-slate-400 block">Trọng lượng:</span>
                <span className="font-bold text-slate-800">{book.weight} gram</span>
              </div>
            </div>

            {/* BỘ CHỌN SỐ LƯỢNG */}
            <div className="flex items-center gap-4 pt-2">
              <span className="text-xs font-bold text-slate-800">Số lượng:</span>
              <div className="flex items-center border border-slate-200 rounded-xl overflow-hidden bg-white shadow-sm">
                <button
                  type="button"
                  onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                  className="px-3.5 py-2 text-slate-600 hover:bg-slate-100 font-bold transition-colors cursor-pointer"
                >
                  -
                </button>
                <span className="px-4 py-2 text-xs font-bold text-slate-800 min-w-[40px] text-center">
                  {quantity}
                </span>
                <button
                  type="button"
                  onClick={() => setQuantity((q) => Math.min(book.stockQuantity, q + 1))}
                  className="px-3.5 py-2 text-slate-600 hover:bg-slate-100 font-bold transition-colors cursor-pointer"
                >
                  +
                </button>
              </div>
              <span className="text-xs text-slate-400">
                ({book.stockQuantity} sản phẩm có sẵn)
              </span>
            </div>
          </div>

          {/* CỤM NÚT MUA HÀNG & CAM KẾT */}
          <div className="space-y-4 pt-4 border-t border-slate-100">
            <div className="flex flex-col sm:flex-row items-center gap-3">
              <button
                type="button"
                disabled={isOutOfStock}
                onClick={handleAddToCart}
                className={`w-full sm:flex-1 py-3.5 px-5 rounded-2xl border-2 font-bold text-sm transition-all flex items-center justify-center gap-2 shadow-sm ${
                  isOutOfStock
                    ? 'border-slate-200 bg-slate-100 text-slate-400 cursor-not-allowed'
                    : 'border-sky-600 text-sky-600 hover:bg-sky-50 cursor-pointer hover:scale-[1.02]'
                }`}
              >
                {isOutOfStock ? (
                  <span>Hết hàng</span>
                ) : isAddedFeedback ? (
                  <>
                    <Check className="w-5 h-5 text-emerald-600" />
                    <span className="text-emerald-700">Đã thêm vào giỏ hàng!</span>
                  </>
                ) : (
                  <>
                    <ShoppingBag className="w-5 h-5" />
                    <span>Thêm vào giỏ hàng</span>
                  </>
                )}
              </button>

              <button
                type="button"
                disabled={isOutOfStock}
                onClick={handleBuyNow}
                className={`w-full sm:flex-1 py-3.5 px-5 rounded-2xl font-extrabold text-sm transition-all flex items-center justify-center gap-2 ${
                  isOutOfStock
                    ? 'bg-slate-200 text-slate-400 cursor-not-allowed'
                    : 'bg-sky-600 hover:bg-sky-700 text-white shadow-md shadow-sky-600/25 cursor-pointer hover:scale-[1.02]'
                }`}
              >
                {isOutOfStock ? 'Hết hàng' : 'Mua ngay'}
              </button>
            </div>

            {/* Cam kết của nhà sách */}
            <div className="grid grid-cols-3 gap-2 pt-3 text-[11px] text-slate-500 text-center border-t border-slate-100">
              <span className="flex items-center justify-center gap-1">
                <ShieldCheck className="w-4 h-4 text-emerald-600" /> 100% Sách thật
              </span>
              <span className="flex items-center justify-center gap-1">
                <Truck className="w-4 h-4 text-sky-600" /> Giao hàng toàn quốc
              </span>
              <span className="flex items-center justify-center gap-1">
                <RotateCcw className="w-4 h-4 text-amber-600" /> Đổi trả trong 7 ngày
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* 3. TABS: MÔ TẢ CHI TIẾT SÁCH & ĐÁNH GIÁ REVIEWS */}
      <div className="bg-white rounded-3xl p-6 sm:p-10 border border-slate-200/80 shadow-sm space-y-6">
        {/* Tab Headers */}
        <div className="flex items-center gap-8 border-b border-slate-100 pb-4">
          <button
            onClick={() => setActiveTab('description')}
            className={`text-sm sm:text-base font-extrabold pb-2 transition-all relative cursor-pointer ${
              activeTab === 'description'
                ? 'text-sky-600 border-b-2 border-sky-600'
                : 'text-slate-400 hover:text-slate-700'
            }`}
          >
            Mô Tả Chi Tiết Sách
          </button>
          <button
            onClick={() => setActiveTab('specs')}
            className={`text-sm sm:text-base font-extrabold pb-2 transition-all relative cursor-pointer ${
              activeTab === 'specs'
                ? 'text-sky-600 border-b-2 border-sky-600'
                : 'text-slate-400 hover:text-slate-700'
            }`}
          >
            Thông Số Kỹ Thuật
          </button>
          <button
            onClick={() => setActiveTab('reviews')}
            className={`text-sm sm:text-base font-extrabold pb-2 transition-all relative cursor-pointer ${
              activeTab === 'reviews'
                ? 'text-sky-600 border-b-2 border-sky-600'
                : 'text-slate-400 hover:text-slate-700'
            }`}
          >
            Đánh Giá & Nhận Xét ({reviewStats.totalReviews})
          </button>
        </div>

        {/* TAB 1: MÔ TẢ (LONGTEXT) */}
        {activeTab === 'description' && (
          <div className="space-y-4 text-sm text-slate-700 leading-relaxed whitespace-pre-line max-w-4xl">
            <h3 className="text-base font-bold text-slate-900 mb-2">
              Giới thiệu cuốn sách: {book.title}
            </h3>
            <p>{book.description}</p>
          </div>
        )}

        {/* TAB 2: THÔNG SỐ XUẤT BẢN */}
        {activeTab === 'specs' && (
          <div className="max-w-2xl">
            <table className="w-full text-xs text-left border border-slate-200 rounded-xl overflow-hidden divide-y divide-slate-100">
              <tbody className="divide-y divide-slate-100">
                <tr className="bg-slate-50/70">
                  <td className="px-4 py-3 font-bold text-slate-700 w-1/3">Tác giả</td>
                  <td className="px-4 py-3 text-slate-800">{book.authorName}</td>
                </tr>
                <tr>
                  <td className="px-4 py-3 font-bold text-slate-700">Nhà xuất bản</td>
                  <td className="px-4 py-3 text-slate-800">{book.publisherName}</td>
                </tr>
                <tr className="bg-slate-50/70">
                  <td className="px-4 py-3 font-bold text-slate-700">Năm xuất bản</td>
                  <td className="px-4 py-3 text-slate-800">{book.publicationYear}</td>
                </tr>
                <tr>
                  <td className="px-4 py-3 font-bold text-slate-700">Hình thức bìa</td>
                  <td className="px-4 py-3 text-slate-800">
                    {book.coverType === 'paperback' ? 'Bìa mềm' : 'Bìa cứng cao cấp'}
                  </td>
                </tr>
                <tr className="bg-slate-50/70">
                  <td className="px-4 py-3 font-bold text-slate-700">Kích thước</td>
                  <td className="px-4 py-3 text-slate-800">{book.dimensions}</td>
                </tr>
                <tr>
                  <td className="px-4 py-3 font-bold text-slate-700">Số trang</td>
                  <td className="px-4 py-3 text-slate-800">{book.pages} trang</td>
                </tr>
                <tr className="bg-slate-50/70">
                  <td className="px-4 py-3 font-bold text-slate-700">Trọng lượng</td>
                  <td className="px-4 py-3 text-slate-800">{book.weight} gram</td>
                </tr>
                <tr>
                  <td className="px-4 py-3 font-bold text-slate-700">Mã ISBN</td>
                  <td className="px-4 py-3 text-slate-800">{book.isbn}</td>
                </tr>
              </tbody>
            </table>
          </div>
        )}

        {/* TAB 3: ĐÁNH GIÁ & NHẬN XÉT (REVIEWS) */}
        {activeTab === 'reviews' && (
          <div className="space-y-8">
            {/* Tóm tắt đánh giá sao (số liệu thật từ /api/reviews/book/{id}) */}
            <div className="bg-amber-50/50 p-6 rounded-2xl border border-amber-100 flex flex-wrap items-center gap-8">
              <div className="text-center sm:pr-8 sm:border-r sm:border-amber-200">
                <span className="text-5xl font-black text-amber-500">
                  {Number(reviewStats.averageRating || 0).toFixed(1)}
                </span>
                <div className="flex justify-center text-amber-400 my-1">
                  {[1, 2, 3, 4, 5].map((s) => (
                    <Star
                      key={s}
                      className={`w-4 h-4 ${
                        Math.round(reviewStats.averageRating) >= s ? 'fill-current' : 'text-slate-300'
                      }`}
                    />
                  ))}
                </div>
                <span className="text-xs text-slate-500 font-medium">
                  {reviewStats.totalReviews} nhận xét thực tế
                </span>
              </div>

              <div className="flex-1 space-y-1.5 text-xs text-slate-600 max-w-md">
                {[5, 4, 3, 2, 1].map((star) => {
                  const count = reviewStats.breakdown[star] || 0;
                  const percent = reviewStats.totalReviews
                    ? Math.round((count / reviewStats.totalReviews) * 100)
                    : 0;
                  return (
                    <div key={star} className="flex items-center gap-2">
                      <span className="w-10">{star} sao</span>
                      <div className="flex-1 h-2 bg-slate-200 rounded-full overflow-hidden">
                        <div
                          className="h-full bg-amber-400 rounded-full"
                          style={{ width: `${percent}%` }}
                        ></div>
                      </div>
                      <span className="w-16 text-right text-slate-400">
                        {percent}% ({count})
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Form gửi đánh giá của khách hàng */}
            <form
              onSubmit={handleSubmitReview}
              className="bg-slate-50 p-6 rounded-2xl border border-slate-200/80 space-y-4"
            >
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <h4 className="text-sm font-bold text-slate-800">
                  Gửi Đánh Giá Của Bạn Về Cuốn Sách Này
                </h4>
                {!isAuthenticated && (
                  <button
                    type="button"
                    onClick={() => openAuthModal('login')}
                    className="text-xs text-sky-600 font-bold hover:underline cursor-pointer flex items-center gap-1"
                  >
                    <span>Đăng nhập để đánh giá</span> &rarr;
                  </button>
                )}
              </div>

              {/* Interactive Star Picker */}
              <div className="flex items-center gap-2">
                <span className="text-xs font-semibold text-slate-600">Đánh giá của bạn:</span>
                <div className="flex items-center gap-1 text-amber-400">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <button
                      key={star}
                      type="button"
                      onMouseEnter={() => setHoverRating(star)}
                      onMouseLeave={() => setHoverRating(0)}
                      onClick={() => setNewRating(star)}
                      className="p-1 cursor-pointer transition-transform hover:scale-125"
                    >
                      <Star
                        className={`w-5 h-5 ${
                          (hoverRating || newRating) >= star ? 'fill-current' : 'text-slate-300'
                        }`}
                      />
                    </button>
                  ))}
                </div>
                <span className="text-xs font-bold text-amber-600 ml-2">
                  {newRating} sao
                </span>
              </div>

              {isAuthenticated && (
                <p className="text-xs text-slate-500">
                  Đang đánh giá với tư cách <strong className="text-slate-800">{user?.fullName || user?.name}</strong>
                </p>
              )}

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Nhận xét chi tiết *
                </label>
                <textarea
                  rows="3"
                  required
                  value={newComment}
                  onChange={(e) => setNewComment(e.target.value)}
                  placeholder="Chia sẻ cảm nhận của bạn về nội dung, chất lượng in ấn, bìa sách..."
                  className="w-full px-3 py-2 text-xs border border-slate-200 rounded-xl bg-white focus:border-sky-500 outline-none"
                ></textarea>
              </div>

              {reviewMessage.text && (
                <p
                  className={`text-xs font-semibold ${
                    reviewMessage.type === 'success' ? 'text-emerald-600' : 'text-rose-600'
                  }`}
                >
                  {reviewMessage.text}
                </p>
              )}

              <button
                type="submit"
                disabled={isSubmittingReview}
                className="px-6 py-2.5 bg-sky-600 hover:bg-sky-700 disabled:opacity-60 disabled:cursor-not-allowed text-white font-bold text-xs rounded-xl transition-colors shadow-sm cursor-pointer"
              >
                {isSubmittingReview ? 'Đang gửi...' : 'Gửi Nhận Xét'}
              </button>
            </form>

            {/* Danh sách các review đã có */}
            <div className="space-y-4 divide-y divide-slate-100">
              {reviewsList.length === 0 && (
                <p className="text-xs text-slate-400 py-4">
                  Chưa có đánh giá nào cho cuốn sách này. Hãy là người đầu tiên!
                </p>
              )}
              {reviewsList.map((rev) => (
                <div key={rev.id} className="pt-4 first:pt-0 space-y-2">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <img
                        src={rev.userAvatar}
                        alt={rev.userName}
                        className="w-8 h-8 rounded-full object-cover bg-slate-200"
                      />
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="text-xs font-bold text-slate-800">{rev.userName}</span>
                          {rev.isVerifiedPurchase && (
                            <span className="text-[10px] text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded-full flex items-center gap-1 font-semibold">
                              <CheckCircle2 className="w-3 h-3" /> Đã mua hàng
                            </span>
                          )}
                        </div>
                        <span className="text-[10px] text-slate-400">{rev.createdAt}</span>
                      </div>
                    </div>

                    <div className="flex text-amber-400 text-xs">
                      {Array.from({ length: rev.rating }).map((_, i) => (
                        <Star key={i} className="w-3.5 h-3.5 fill-current" />
                      ))}
                    </div>
                  </div>

                  <p className="text-xs text-slate-600 leading-relaxed pl-11">
                    {rev.comment}
                  </p>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* 4. SÁCH LIÊN QUAN: ưu tiên các khối gợi ý theo hành vi mua, dự phòng bằng sách cùng thể loại */}
      {similarSections.length > 0 ? (
        <section className="bg-white rounded-3xl p-6 sm:p-10 border border-slate-200/80 shadow-sm space-y-6">
          <div className="pb-4 border-b border-slate-100">
            <h2 className="text-xl sm:text-2xl font-black text-slate-900">Có Thể Bạn Cũng Thích</h2>
            <p className="text-xs text-slate-500">
              Gợi ý dựa trên lịch sử mua hàng, tác giả và thể loại của cuốn sách này
            </p>
          </div>
          <RelatedBooksGrid sections={similarSections} />
        </section>
      ) : (
      <section className="bg-white rounded-3xl p-6 sm:p-10 border border-slate-200/80 shadow-sm space-y-6">
        <div className="flex items-center justify-between pb-4 border-b border-slate-100">
          <div>
            <h2 className="text-xl sm:text-2xl font-black text-slate-900">
              Sách Cùng Thể Loại Liên Quan
            </h2>
            <p className="text-xs text-slate-500">
              Các ấn phẩm tương tự có thể bạn cũng sẽ thích
            </p>
          </div>
          <Link
            to={`/category/${book.categorySlug}`}
            className="text-xs font-bold text-sky-600 hover:underline flex items-center gap-1"
          >
            Xem thêm &rarr;
          </Link>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4 sm:gap-6">
          {relatedBooks.map((relBook) => (
            <BookCard key={relBook.id} book={relBook} />
          ))}
        </div>
      </section>
      )}

      {/* MODAL ĐỌC THỬ SÁCH MẪU */}
      <BookPreviewModal
        isOpen={isPreviewOpen}
        onClose={() => setIsPreviewOpen(false)}
        book={book}
      />
    </div>
  );
}
