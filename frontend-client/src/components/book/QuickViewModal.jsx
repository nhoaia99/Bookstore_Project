import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  X,
  Star,
  ShoppingBag,
  Heart,
  Check,
  ShieldCheck,
  Truck,
  ArrowRight,
  Eye,
  BookOpen
} from 'lucide-react';
import { useCart } from '../../context/CartContext';
import { useAuth } from '../../context/AuthContext';

export default function QuickViewModal({ isOpen, onClose, book, onOpenPreview }) {
  const { addToCart } = useCart();
  const { isAuthenticated, openAuthModal } = useAuth();
  const navigate = useNavigate();
  const [quantity, setQuantity] = useState(1);
  const [isAddedFeedback, setIsAddedFeedback] = useState(false);

  if (!isOpen || !book) return null;

  const maxStock = book.stockQuantity ?? book.stock_quantity ?? 100;
  const isOutOfStock = maxStock <= 0;

  const handleAddToCart = () => {
    if (!isAuthenticated) {
      onClose();
      openAuthModal('login');
      return;
    }
    if (isOutOfStock) return;
    const added = addToCart(book, quantity);
    if (added !== false) {
      setIsAddedFeedback(true);
      setTimeout(() => setIsAddedFeedback(false), 1500);
    }
  };

  const handleBuyNow = () => {
    if (!isAuthenticated) {
      onClose();
      openAuthModal('login');
      return;
    }
    if (isOutOfStock) return;
    const added = addToCart(book, quantity);
    if (added !== false) {
      onClose();
      navigate('/checkout');
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-900/60 backdrop-blur-sm animate-in fade-in duration-200 font-sans">
      <div className="relative w-full max-w-2xl bg-white rounded-3xl shadow-2xl border border-slate-100 overflow-hidden">
        {/* Nút đóng X */}
        <button
          type="button"
          onClick={onClose}
          className="absolute top-4 right-4 p-1.5 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-full transition-colors cursor-pointer z-10"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="grid grid-cols-1 sm:grid-cols-12 gap-6 p-6 sm:p-8">
          {/* ================= CỘT TRÁI (5/12): ẢNH BÌA ================= */}
          <div className="sm:col-span-5 flex flex-col items-center justify-center">
            <div className="relative w-44 aspect-[3/4] rounded-2xl overflow-hidden shadow-lg border border-slate-100 group">
              <img
                src={book.images ? book.images[0] : book.imageUrl}
                alt={book.title}
                className="w-full h-full object-cover"
              />
              {book.discountPercent > 0 && (
                <span className="absolute top-2 left-2 px-2 py-0.5 rounded-md bg-rose-600 text-white text-[10px] font-black shadow">
                  -{book.discountPercent}%
                </span>
              )}
            </div>

            {onOpenPreview && (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenPreview(book);
                }}
                className="mt-4 px-4 py-1.5 rounded-xl border border-sky-300 text-sky-700 hover:bg-sky-50 text-xs font-bold transition-colors flex items-center gap-1.5 cursor-pointer"
              >
                <BookOpen className="w-3.5 h-3.5 text-sky-600" />
                <span>Đọc thử sách mẫu</span>
              </button>
            )}
          </div>

          {/* ================= CỘT PHẢI (7/12): THÔNG TIN SÁCH ================= */}
          <div className="sm:col-span-7 space-y-4 text-xs">
            <div>
              <span className="text-[10px] text-slate-400 uppercase tracking-wider block font-semibold">
                SKU: {book.sku || 'BOK-GEN'}
              </span>
              <h2 className="text-base sm:text-lg font-black text-slate-900 leading-snug line-clamp-2 mt-0.5">
                {book.title}
              </h2>
              <p className="text-slate-500 mt-0.5">
                Tác giả: <strong className="text-slate-700">{book.authorName || 'Nhiều tác giả'}</strong>
                {book.publisherName && (
                  <span> • NXB: <strong className="text-slate-700">{book.publisherName}</strong></span>
                )}
              </p>
            </div>

            {/* Đánh giá sao */}
            <div className="flex items-center gap-2">
              <div className="flex text-amber-400 text-xs">
                {[...Array(5)].map((_, i) => (
                  <Star
                    key={i}
                    className={`w-3.5 h-3.5 ${
                      i < Math.floor(book.rating || 5) ? 'fill-current' : 'text-slate-200'
                    }`}
                  />
                ))}
              </div>
              <span className="font-bold text-slate-700 text-xs">{book.rating || 5.0}</span>
              <span className="text-slate-400 text-[11px]">
                ({(book.soldCount || 100).toLocaleString('vi-VN')} đã bán)
              </span>
            </div>

            {/* Khung Giá */}
            <div className="p-3 bg-slate-50 rounded-2xl border border-slate-100 flex items-baseline gap-3">
              <span className="text-xl font-black text-rose-600">
                {book.salePrice ? book.salePrice.toLocaleString('vi-VN') : '0'} đ
              </span>
              {book.originalPrice > book.salePrice && (
                <span className="text-xs text-slate-400 line-through">
                  {book.originalPrice.toLocaleString('vi-VN')} đ
                </span>
              )}
            </div>

            {/* Mô tả tóm tắt ngắn */}
            <p className="text-slate-600 line-clamp-3 leading-relaxed text-[11px]">
              {book.description}
            </p>

            {/* Bộ chọn số lượng */}
            <div className="flex items-center gap-3 pt-1">
              <span className="font-bold text-slate-700">Số lượng:</span>
              <div className="flex items-center border border-slate-200 rounded-xl overflow-hidden bg-white">
                <button
                  type="button"
                  onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                  className="px-3 py-1 text-slate-600 hover:bg-slate-100 font-bold transition-colors cursor-pointer"
                >
                  -
                </button>
                <span className="px-3 py-1 font-bold text-slate-800 text-xs min-w-[32px] text-center">
                  {quantity}
                </span>
                <button
                  type="button"
                  disabled={isOutOfStock || quantity >= maxStock}
                  onClick={() => setQuantity((q) => Math.min(maxStock, q + 1))}
                  className="px-3 py-1 text-slate-600 hover:bg-slate-100 disabled:opacity-40 font-bold transition-colors cursor-pointer"
                >
                  +
                </button>
              </div>
              <span className={`text-[11px] font-semibold ${isOutOfStock ? 'text-rose-600' : 'text-emerald-600'}`}>
                {isOutOfStock ? 'Hết hàng' : `Còn hàng (${maxStock} cuốn)`}
              </span>
            </div>

            {/* Nút hành động */}
            <div className="flex items-center gap-2 pt-2">
              <button
                type="button"
                disabled={isOutOfStock}
                onClick={handleAddToCart}
                className={`flex-1 py-2.5 px-3 rounded-xl border-2 font-bold text-xs transition-colors flex items-center justify-center gap-1.5 ${
                  isOutOfStock
                    ? 'border-slate-200 bg-slate-100 text-slate-400 cursor-not-allowed'
                    : 'border-sky-600 text-sky-600 hover:bg-sky-50 cursor-pointer'
                }`}
              >
                {isOutOfStock ? (
                  <span>Hết hàng</span>
                ) : isAddedFeedback ? (
                  <>
                    <Check className="w-4 h-4 text-emerald-600" />
                    <span className="text-emerald-700">Đã thêm vào giỏ!</span>
                  </>
                ) : (
                  <>
                    <ShoppingBag className="w-4 h-4" />
                    <span>Thêm giỏ hàng</span>
                  </>
                )}
              </button>

              <button
                type="button"
                disabled={isOutOfStock}
                onClick={handleBuyNow}
                className={`flex-1 py-2.5 px-3 rounded-xl font-black text-xs transition-transform ${
                  isOutOfStock
                    ? 'bg-slate-200 text-slate-400 cursor-not-allowed'
                    : 'bg-sky-600 hover:bg-sky-700 text-white shadow-md shadow-sky-600/20 hover:scale-105 cursor-pointer'
                }`}
              >
                {isOutOfStock ? 'Hết hàng' : 'Mua ngay'}
              </button>
            </div>

            {/* Link xem chi tiết đầy đủ */}
            <div className="text-center pt-2 border-t border-slate-100">
              <Link
                to={`/books/${book.slug}`}
                onClick={onClose}
                className="text-[11px] font-bold text-slate-500 hover:text-sky-600 inline-flex items-center gap-1"
              >
                <span>Xem thông tin chi tiết đầy đủ & đánh giá</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
