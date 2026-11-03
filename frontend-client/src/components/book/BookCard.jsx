import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Star, ShoppingBag, Heart, Check, Eye } from 'lucide-react';
import { useCart } from '../../context/CartContext';
import { useAuth } from '../../context/AuthContext';
import wishlistService from '../../services/wishlistService';
import QuickViewModal from './QuickViewModal';
import BookPreviewModal from './BookPreviewModal';

export default function BookCard({ book, rank }) {
  const { addToCart } = useCart();
  const { isAuthenticated, openAuthModal } = useAuth();
  const [isFavorite, setIsFavorite] = useState(false);
  const [isAdded, setIsAdded] = useState(false);
  const [isQuickViewOpen, setIsQuickViewOpen] = useState(false);
  const [isPreviewOpen, setIsPreviewOpen] = useState(false);

  const isOutOfStock = (book.stockQuantity ?? book.stock_quantity ?? 1) <= 0;

  const handleAddToCart = (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (!isAuthenticated) {
      openAuthModal('login');
      return;
    }
    if (isOutOfStock) return;
    const added = addToCart(book);
    if (added !== false) {
      setIsAdded(true);
      setTimeout(() => setIsAdded(false), 1500);
    }
  };

  const handleToggleFavorite = async (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (!isAuthenticated) {
      openAuthModal('login');
      return;
    }
    try {
      setIsFavorite((prev) => !prev);
      await wishlistService.toggleWishlist(book.id);
    } catch (err) {
      setIsFavorite((prev) => !prev);
      console.warn('[BookCard] Lỗi cập nhật yêu thích:', err?.message);
    }
  };

  const handleOpenQuickView = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setIsQuickViewOpen(true);
  };

  const discountPercent =
    book.discountPercent ||
    Math.round(((book.originalPrice - book.salePrice) / book.originalPrice) * 100);

  return (
    <div className="group relative bg-white rounded-2xl border border-slate-200/80 hover:border-sky-300 hover:shadow-xl transition-all duration-300 flex flex-col overflow-hidden">
      {/* 1. BADGES (Rank / Discount / New) */}
      <div className="absolute top-2.5 left-2.5 z-10 flex flex-col gap-1 items-start">
        {rank && (
          <span
            className={`px-2 py-0.5 rounded-lg text-xs font-black shadow-md ${
              rank === 1
                ? 'bg-amber-500 text-white'
                : rank === 2
                ? 'bg-slate-400 text-white'
                : rank === 3
                ? 'bg-amber-700 text-white'
                : 'bg-slate-800/80 text-white'
            }`}
          >
            TOP #{rank}
          </span>
        )}

        {discountPercent > 0 && (
          <span className="bg-rose-500 text-white text-[11px] font-black px-2 py-0.5 rounded-md shadow-sm">
            -{discountPercent}%
          </span>
        )}

        {book.isNew && (
          <span className="bg-emerald-500 text-white text-[10px] font-black px-1.5 py-0.5 rounded-md shadow-sm uppercase tracking-wide">
            Mới
          </span>
        )}
      </div>

      {/* 2. FLOATING ACTION BUTTONS (WISHLIST + QUICK VIEW) */}
      <div className="absolute top-2.5 right-2.5 z-10 flex flex-col gap-1.5">
        <button
          type="button"
          onClick={handleToggleFavorite}
          className={`p-2 rounded-full shadow-md backdrop-blur-md transition-all cursor-pointer ${
            isFavorite
              ? 'bg-rose-50 text-rose-500 scale-110'
              : 'bg-white/85 text-slate-400 hover:text-rose-500 hover:bg-white'
          }`}
          title={isFavorite ? 'Bỏ thích' : 'Lưu vào yêu thích'}
        >
          <Heart className={`w-4 h-4 ${isFavorite ? 'fill-current' : ''}`} />
        </button>

        <button
          type="button"
          onClick={handleOpenQuickView}
          className="p-2 rounded-full shadow-md backdrop-blur-md bg-white/85 text-slate-500 hover:text-sky-600 hover:bg-white transition-all cursor-pointer opacity-80 hover:opacity-100"
          title="Xem nhanh sách"
        >
          <Eye className="w-4 h-4" />
        </button>
      </div>

      {/* 3. BOOK COVER IMAGE */}
      <Link
        to={`/books/${book.slug}`}
        className="block relative aspect-[3/4] w-full overflow-hidden bg-slate-100 cursor-pointer"
      >
        <img
          src={book.images?.[0] || book.imageUrl || 'https://images.unsplash.com/photo-1544947950-fa07a98d237f?auto=format&fit=crop&w=600&q=80'}
          alt={book.title}
          loading="lazy"
          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500 ease-out"
        />

        {/* Hover Quick Action Overlay on Desktop */}
        <div className="absolute inset-x-0 bottom-0 p-2.5 bg-gradient-to-t from-black/75 via-black/40 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300 flex items-center justify-center gap-2">
          <button
            type="button"
            onClick={handleOpenQuickView}
            className="px-2.5 py-1 bg-white/90 hover:bg-white text-slate-800 rounded-lg text-xs font-bold shadow flex items-center gap-1 transition-transform hover:scale-105 cursor-pointer"
          >
            <Eye className="w-3.5 h-3.5 text-sky-600" />
            <span>Xem nhanh</span>
          </button>
          <span className="text-white text-xs font-semibold drop-shadow-md">
            Chi tiết &rarr;
          </span>
        </div>
      </Link>

      {/* 4. CONTENT AREA */}
      <div className="p-4 flex-1 flex flex-col justify-between">
        <div>
          {/* Category Tag */}
          <Link
            to={`/category/${book.categorySlug || 'sach-kinh-te'}`}
            className="text-[11px] font-bold text-sky-600 hover:underline line-clamp-1 mb-1 block uppercase tracking-wider"
          >
            {book.subCategoryName || book.categoryName || 'Sách'}
          </Link>

          {/* Book Title */}
          <Link
            to={`/books/${book.slug}`}
            className="text-sm font-bold text-slate-800 hover:text-sky-600 line-clamp-2 transition-colors mb-1.5 leading-snug"
            title={book.title}
          >
            {book.title}
          </Link>

          {/* Author & Publisher */}
          <p className="text-xs text-slate-400 line-clamp-1 mb-2 font-medium">
            {book.authorName || book.author} •{' '}
            <span className="text-slate-500">
              {book.publisherName || book.publisher?.name || (typeof book.publisher === 'string' ? book.publisher : '')}
            </span>
          </p>
        </div>

        <div>
          {/* Rating & Sold count */}
          <div className="flex items-center gap-1.5 text-xs text-slate-500 mb-2.5">
            <div className="flex items-center text-amber-400">
              <Star className="w-3.5 h-3.5 fill-current" />
              <span className="font-black text-slate-800 ml-1 text-xs">{book.rating || 4.8}</span>
            </div>
            <span>•</span>
            <span className="text-[11px] text-slate-400">
              Đã bán {book.soldCount >= 1000 ? `${(book.soldCount / 1000).toFixed(1)}k` : book.soldCount}
            </span>
          </div>

          {/* Price Box */}
          <div className="flex items-baseline gap-2 mb-3">
            <span className="text-base font-black text-rose-600">
              {book.salePrice.toLocaleString('vi-VN')} đ
            </span>
            {book.originalPrice > book.salePrice && (
              <span className="text-xs text-slate-400 line-through">
                {book.originalPrice.toLocaleString('vi-VN')} đ
              </span>
            )}
          </div>

          {/* Add to Cart Button */}
          <button
            type="button"
            disabled={isOutOfStock}
            onClick={handleAddToCart}
            className={`w-full py-2.5 px-3 rounded-xl text-xs font-bold transition-all duration-200 flex items-center justify-center gap-1.5 shadow-sm ${
              isOutOfStock
                ? 'bg-slate-100 text-slate-400 cursor-not-allowed'
                : isAdded
                ? 'bg-emerald-600 text-white cursor-pointer'
                : 'bg-sky-50 text-sky-700 hover:bg-sky-600 hover:text-white cursor-pointer'
            }`}
          >
            {isOutOfStock ? (
              <span>Hết hàng</span>
            ) : isAdded ? (
              <>
                <Check className="w-4 h-4" />
                <span>Đã thêm!</span>
              </>
            ) : (
              <>
                <ShoppingBag className="w-4 h-4" />
                <span>Thêm vào giỏ</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* QUICK VIEW MODAL */}
      <QuickViewModal
        isOpen={isQuickViewOpen}
        onClose={() => setIsQuickViewOpen(false)}
        book={book}
        onOpenPreview={() => setIsPreviewOpen(true)}
      />

      {/* BOOK PREVIEW MODAL */}
      <BookPreviewModal
        isOpen={isPreviewOpen}
        onClose={() => setIsPreviewOpen(false)}
        book={book}
      />
    </div>
  );
}
