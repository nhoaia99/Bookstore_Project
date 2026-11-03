import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  Heart,
  Trash2,
  ShoppingBag,
  Star,
  Check,
  ArrowRight,
  Sparkles,
  Loader2,
  Lock
} from 'lucide-react';
import { useCart } from '../../context/CartContext';
import { useAuth } from '../../context/AuthContext';
import wishlistService from '../../services/wishlistService';

export default function WishlistPage() {
  const { addToCart } = useCart();
  const { isAuthenticated, openAuthModal } = useAuth();
  const [wishlistItems, setWishlistItems] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [addedIds, setAddedIds] = useState({});

  const loadWishlist = async () => {
    if (!isAuthenticated) {
      setWishlistItems([]);
      setIsLoading(false);
      return;
    }
    try {
      setIsLoading(true);
      const items = await wishlistService.getWishlist();
      setWishlistItems(Array.isArray(items) ? items : []);
    } catch (err) {
      console.error('Lỗi khi tải danh sách yêu thích:', err);
      setWishlistItems([]);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadWishlist();
  }, [isAuthenticated]);

  if (!isAuthenticated) {
    return (
      <div className="bg-white p-12 rounded-3xl border border-slate-200/80 shadow-sm text-center space-y-4 font-sans">
        <div className="w-16 h-16 bg-rose-50 text-rose-500 rounded-2xl flex items-center justify-center mx-auto shadow-sm">
          <Lock className="w-8 h-8" />
        </div>
        <h2 className="text-lg font-black text-slate-800">
          Vui Lòng Đăng Nhập Để Xem Sách Yêu Thích
        </h2>
        <p className="text-xs text-slate-500 max-w-sm mx-auto">
          Danh sách sách yêu thích được đồng bộ riêng cho từng tài khoản thành viên. Hãy đăng nhập để xem các cuốn sách bạn đã lưu!
        </p>
        <button
          type="button"
          onClick={() => openAuthModal('login')}
          className="inline-flex items-center gap-2 px-6 py-2.5 bg-sky-600 hover:bg-sky-700 text-white font-extrabold rounded-xl text-xs transition-colors shadow-md shadow-sky-600/20 cursor-pointer"
        >
          <span>Đăng Nhập Ngay</span>
          <ArrowRight className="w-4 h-4" />
        </button>
      </div>
    );
  }

  const handleAddToCart = (book) => {
    const bookImg =
      typeof book.images?.[0] === 'string'
        ? book.images[0]
        : book.images?.[0]?.imageUrl ||
          book.images?.[0]?.image_url ||
          book.thumbnail_url ||
          book.thumbnailUrl ||
          book.imageUrl ||
          'https://placehold.co/300x400/eff6ff/2563eb?text=Book';
    const salePrice = Number(book.sale_price ?? book.salePrice ?? book.price ?? 0);
    const originalPrice = Number(book.original_price ?? book.originalPrice ?? salePrice);

    addToCart({
      id: book.id,
      title: book.title,
      salePrice,
      originalPrice,
      imageUrl: bookImg,
      slug: book.slug,
    });
    setAddedIds((prev) => ({ ...prev, [book.id]: true }));
    setTimeout(() => {
      setAddedIds((prev) => ({ ...prev, [book.id]: false }));
    }, 1500);
  };

  const handleRemoveFromWishlist = async (bookId) => {
    try {
      await wishlistService.removeFromWishlist(bookId);
      setWishlistItems((prev) => prev.filter((item) => item.id !== bookId));
    } catch (err) {
      console.error('Lỗi xóa khỏi yêu thích:', err);
      alert('Không thể xóa khỏi danh sách yêu thích: ' + (err.response?.data?.message || err.message));
    }
  };

  if (isLoading) {
    return (
      <div className="bg-white p-12 rounded-3xl border border-slate-200/80 shadow-sm text-center py-24 space-y-3 font-sans">
        <Loader2 className="w-8 h-8 text-rose-500 animate-spin mx-auto" />
        <p className="text-xs font-semibold text-slate-500">Đang tải danh sách sách yêu thích...</p>
      </div>
    );
  }

  if (wishlistItems.length === 0) {
    return (
      <div className="bg-white p-12 rounded-3xl border border-slate-200/80 shadow-sm text-center space-y-4 font-sans">
        <div className="w-16 h-16 bg-rose-50 text-rose-500 rounded-2xl flex items-center justify-center mx-auto shadow-sm">
          <Heart className="w-8 h-8" />
        </div>
        <h2 className="text-lg font-black text-slate-800">
          Danh Sách Yêu Thích Đang Trống
        </h2>
        <p className="text-xs text-slate-500 max-w-sm mx-auto">
          Hãy bấm vào biểu tượng trái tim ở các cuốn sách bạn thích để lưu lại và mua sau nhé!
        </p>
        <Link
          to="/books"
          className="inline-flex items-center gap-2 px-6 py-2.5 bg-sky-600 hover:bg-sky-700 text-white font-extrabold rounded-xl text-xs transition-colors shadow-md shadow-sky-600/20"
        >
          <span>Khám phá sách ngay</span>
          <ArrowRight className="w-4 h-4" />
        </Link>
      </div>
    );
  }

  return (
    <div className="bg-white p-6 sm:p-8 rounded-3xl border border-slate-200/80 shadow-sm space-y-6 font-sans">
      <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-slate-100">
        <div>
          <h1 className="text-xl sm:text-2xl font-black text-slate-900 flex items-center gap-2">
            <Heart className="w-6 h-6 text-rose-500 fill-current" />
            Sách Yêu Thích Của Tôi
          </h1>
          <p className="text-xs text-slate-500">
            Bạn đang có <strong className="text-slate-800">{wishlistItems.length}</strong> cuốn sách trong danh sách mong muốn
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            wishlistItems.forEach((b) => handleAddToCart(b));
            alert('Đã thêm tất cả sách yêu thích vào giỏ hàng!');
          }}
          className="px-4 py-2 bg-sky-50 hover:bg-sky-100 text-sky-700 font-bold text-xs rounded-xl transition-colors cursor-pointer border border-sky-200"
        >
          Thêm tất cả vào giỏ
        </button>
      </div>

      {/* Lưới danh sách sách yêu thích */}
      <div className="divide-y divide-slate-100">
        {wishlistItems.map((book) => {
          const authorText =
            book.authorName ||
            book.author ||
            (Array.isArray(book.authors) && book.authors.length > 0
              ? book.authors.map((a) => a.name || a).join(', ')
              : 'Nhiều tác giả');
          const bookImg =
            typeof book.images?.[0] === 'string'
              ? book.images[0]
              : book.images?.[0]?.imageUrl ||
                book.images?.[0]?.image_url ||
                book.thumbnail_url ||
                book.thumbnailUrl ||
                book.imageUrl ||
                'https://placehold.co/300x400/eff6ff/2563eb?text=Book';
          const salePrice = Number(book.sale_price ?? book.salePrice ?? book.price ?? 0);
          const originalPrice = Number(book.original_price ?? book.originalPrice ?? salePrice);

          return (
            <div
              key={book.id}
              className="py-4 first:pt-0 last:pb-0 flex flex-col sm:flex-row sm:items-center justify-between gap-4 group"
            >
              <div className="flex items-center gap-4 min-w-0">
                <Link to={`/books/${book.slug || book.id}`} className="flex-shrink-0">
                  <img
                    src={bookImg}
                    alt={book.title}
                    className="w-16 sm:w-20 aspect-[3/4] object-cover rounded-xl bg-slate-100 border border-slate-100 group-hover:scale-105 transition-transform"
                  />
                </Link>

                <div className="space-y-1 min-w-0">
                  <span className="text-[10px] font-bold text-sky-600 uppercase tracking-wider block">
                    {book.categoryName || book.category?.name || 'Sách'}
                  </span>
                  <Link
                    to={`/books/${book.slug || book.id}`}
                    className="text-sm font-bold text-slate-900 hover:text-sky-600 line-clamp-1 transition-colors block"
                  >
                    {book.title}
                  </Link>
                  <p className="text-xs text-slate-400">Tác giả: {authorText}</p>

                  <div className="flex items-center gap-2 pt-1 text-xs">
                    <span className="text-base font-black text-rose-600">
                      {salePrice.toLocaleString('vi-VN')} đ
                    </span>
                    {originalPrice > salePrice && (
                      <span className="text-xs text-slate-400 line-through">
                        {originalPrice.toLocaleString('vi-VN')} đ
                      </span>
                    )}
                  </div>
                </div>
              </div>

              {/* Các nút hành động */}
              <div className="flex items-center justify-end gap-3 self-end sm:self-center">
                <button
                  type="button"
                  onClick={() => handleAddToCart(book)}
                  className={`px-4 py-2.5 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer shadow-sm ${
                    addedIds[book.id]
                      ? 'bg-emerald-600 text-white'
                      : 'bg-sky-600 hover:bg-sky-700 text-white hover:scale-105'
                  }`}
                >
                  {addedIds[book.id] ? (
                    <>
                      <Check className="w-4 h-4" />
                      <span>Đã vào giỏ!</span>
                    </>
                  ) : (
                    <>
                      <ShoppingBag className="w-4 h-4" />
                      <span>Thêm vào giỏ</span>
                    </>
                  )}
                </button>

                <button
                  type="button"
                  onClick={() => handleRemoveFromWishlist(book.id)}
                  className="p-2.5 rounded-xl border border-slate-200 text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer"
                  title="Bỏ khỏi yêu thích"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
