import React, { useState, useEffect } from 'react';
import {
  X,
  Star,
  Camera,
  CheckCircle2,
  AlertCircle,
  ThumbsUp,
  Sparkles,
  BookOpen
} from 'lucide-react';
import reviewService from '../../services/reviewService';

export default function WriteReviewModal({
  isOpen,
  onClose,
  book,
  orderCode,
  onSubmitSuccess,
}) {
  const [rating, setRating] = useState(5);
  const [hoverRating, setHoverRating] = useState(0);
  const [comment, setComment] = useState('');
  const [isRecommend, setIsRecommend] = useState(true);
  const [uploadedImages, setUploadedImages] = useState([]);
  const [errors, setErrors] = useState({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);

  // Gợi ý nhanh các nhận xét phổ biến
  const QUICK_TAGS = [
    'Sách đóng gói cẩn thận',
    'Giao hàng nhanh chóng',
    'Chất lượng giấy tốt, chống lóa',
    'Nội dung rất ý nghĩa & sâu sắc',
    'Bìa sách đẹp xuất sắc',
    'Có tặng kèm bookmark xinh xắn'
  ];

  // Rating labels tương ứng từng mức sao
  const RATING_LABELS = {
    1: 'Rất không hài lòng',
    2: 'Không hài lòng',
    3: 'Bình thường',
    4: 'Hài lòng',
    5: 'Cực kỳ hài lòng & Tuyệt vời!'
  };

  useEffect(() => {
    if (isOpen) {
      setRating(5);
      setHoverRating(0);
      setComment('');
      setIsRecommend(true);
      setUploadedImages([]);
      setErrors({});
      setIsSuccess(false);
    }
  }, [isOpen]);

  if (!isOpen || !book) return null;

  const handleTagClick = (tag) => {
    if (comment.includes(tag)) return;
    setComment((prev) => (prev ? `${prev}. ${tag}` : tag));
    if (errors.comment) {
      setErrors((prev) => ({ ...prev, comment: '' }));
    }
  };

  const handleSimulateAddImage = () => {
    if (uploadedImages.length >= 3) {
      alert('Bạn chỉ có thể tải lên tối đa 3 ảnh chụp thực tế.');
      return;
    }
    const sampleImages = [
      'https://images.unsplash.com/photo-1544947950-fa07a98d237f?auto=format&fit=crop&w=400&q=80',
      'https://images.unsplash.com/photo-1512820790803-83ca734da794?auto=format&fit=crop&w=400&q=80',
      'https://images.unsplash.com/photo-1497633762265-9d179a990aa6?auto=format&fit=crop&w=400&q=80'
    ];
    const newImg = sampleImages[uploadedImages.length % sampleImages.length];
    setUploadedImages((prev) => [...prev, newImg]);
  };

  const handleRemoveImage = (index) => {
    setUploadedImages((prev) => prev.filter((_, i) => i !== index));
  };

  const validate = () => {
    const errs = {};
    if (!rating || rating < 1) {
      errs.rating = 'Vui lòng chọn số sao đánh giá.';
    }
    if (!comment.trim()) {
      errs.comment = 'Vui lòng viết nhận xét chi tiết của bạn.';
    } else if (comment.trim().length < 10) {
      errs.comment = 'Nhận xét phải có ít nhất 10 ký tự để giúp ích cho độc giả khác.';
    }
    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validate()) return;

    setIsSubmitting(true);
    try {
      const targetBookId = book.bookId || book.id;
      const created = await reviewService.createReview({
        bookId: targetBookId,
        rating,
        comment: comment.trim(),
      });

      setIsSubmitting(false);
      setIsSuccess(true);

      const reviewPayload = {
        ...created,
        bookId: targetBookId,
        orderCode: orderCode || null,
        rating,
        comment: comment.trim(),
        isRecommend,
        images: uploadedImages,
        createdAt: 'Vừa xong',
      };

      if (onSubmitSuccess) {
        onSubmitSuccess(reviewPayload);
      }

      setTimeout(() => {
        onClose();
      }, 1200);
    } catch (err) {
      setIsSubmitting(false);
      setErrors((prev) => ({
        ...prev,
        comment: err?.response?.data?.message || err?.message || 'Không thể gửi đánh giá. Vui lòng thử lại!',
      }));
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="relative w-full max-w-lg bg-white rounded-3xl shadow-2xl border border-slate-100 overflow-hidden font-sans">
        {/* Nút đóng modal */}
        <button
          type="button"
          onClick={onClose}
          className="absolute top-4 right-4 p-2 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-full transition-colors cursor-pointer z-10"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Header Modal */}
        <div className="px-6 pt-6 pb-4 border-b border-slate-100">
          <h3 className="text-base sm:text-lg font-black text-slate-900 tracking-tight flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-amber-500" />
            Đánh Giá & Nhận Xét Sách
          </h3>
          <p className="text-xs text-slate-400 mt-0.5">
            Ý kiến của bạn là thông tin quý báu giúp các độc giả khác lựa chọn sách
          </p>
        </div>

        {/* Thân Modal */}
        <div className="p-6 space-y-5 max-h-[80vh] overflow-y-auto">
          {/* Thông tin vắn tắt cuốn sách được review */}
          <div className="flex items-center gap-3.5 p-3 rounded-2xl bg-slate-50 border border-slate-100">
            <img
              src={book.imageUrl}
              alt={book.title || book.bookTitle}
              className="w-12 h-16 object-cover rounded-xl shadow-xs border border-slate-200 flex-shrink-0"
            />
            <div className="min-w-0">
              <h4 className="text-xs font-bold text-slate-900 truncate">
                {book.title || book.bookTitle}
              </h4>
              <p className="text-[11px] text-slate-500 mt-0.5 truncate">
                Tác giả: {book.authorName || 'Nhiều tác giả'}
              </p>
              {orderCode && (
                <span className="inline-flex items-center gap-1 text-[10px] text-emerald-600 font-bold bg-emerald-50 px-2 py-0.5 rounded-full mt-1">
                  <CheckCircle2 className="w-3 h-3" /> Đã mua từ đơn {orderCode}
                </span>
              )}
            </div>
          </div>

          {isSuccess ? (
            <div className="py-8 text-center space-y-3">
              <div className="w-14 h-14 bg-emerald-100 text-emerald-600 rounded-full flex items-center justify-center mx-auto">
                <CheckCircle2 className="w-8 h-8" />
              </div>
              <h4 className="text-base font-bold text-slate-900">
                Gửi Đánh Giá Thành Công!
              </h4>
              <p className="text-xs text-slate-500">
                Cảm ơn bạn đã đóng góp nhận xét chân thực cho cộng đồng mọt sách.
              </p>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4 text-xs">
              {/* Chọn số sao đánh giá */}
              <div className="text-center space-y-2 py-1 bg-amber-50/50 rounded-2xl border border-amber-100/60 p-4">
                <span className="block font-bold text-slate-700">
                  Chất lượng cuốn sách thế nào? *
                </span>
                <div className="flex items-center justify-center gap-2">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <button
                      key={star}
                      type="button"
                      onMouseEnter={() => setHoverRating(star)}
                      onMouseLeave={() => setHoverRating(0)}
                      onClick={() => {
                        setRating(star);
                        if (errors.rating) setErrors((prev) => ({ ...prev, rating: '' }));
                      }}
                      className="p-1 cursor-pointer transition-transform hover:scale-125 focus:outline-none"
                    >
                      <Star
                        className={`w-8 h-8 transition-colors ${
                          (hoverRating || rating) >= star
                            ? 'text-amber-400 fill-amber-400'
                            : 'text-slate-200'
                        }`}
                      />
                    </button>
                  ))}
                </div>
                <p className="text-xs font-bold text-amber-700">
                  {RATING_LABELS[hoverRating || rating]}
                </p>
                {errors.rating && (
                  <p className="text-[11px] text-rose-600 font-semibold">{errors.rating}</p>
                )}
              </div>

              {/* Tag nhận xét nhanh */}
              <div className="space-y-1.5">
                <span className="font-semibold text-slate-600 block">
                  Chọn nhanh cảm nhận của bạn:
                </span>
                <div className="flex flex-wrap gap-1.5">
                  {QUICK_TAGS.map((tag) => (
                    <button
                      key={tag}
                      type="button"
                      onClick={() => handleTagClick(tag)}
                      className={`px-2.5 py-1 rounded-xl text-[11px] font-medium transition-all cursor-pointer border ${
                        comment.includes(tag)
                          ? 'bg-sky-600 text-white border-sky-600'
                          : 'bg-slate-50 text-slate-600 border-slate-200 hover:border-sky-300'
                      }`}
                    >
                      + {tag}
                    </button>
                  ))}
                </div>
              </div>

              {/* Ô viết nhận xét */}
              <div>
                <label className="block font-bold text-slate-700 mb-1.5">
                  Viết nhận xét chi tiết *
                </label>
                <textarea
                  rows="4"
                  value={comment}
                  onChange={(e) => {
                    setComment(e.target.value);
                    if (errors.comment) setErrors((prev) => ({ ...prev, comment: '' }));
                  }}
                  placeholder="Hãy chia sẻ cảm nhận về nội dung, bài học tâm đắc hoặc chất lượng in ấn..."
                  className={`w-full p-3 rounded-xl border outline-none font-medium text-slate-800 transition-colors ${
                    errors.comment
                      ? 'border-rose-400 bg-rose-50/30'
                      : 'border-slate-200 focus:border-sky-500'
                  }`}
                ></textarea>
                <div className="flex items-center justify-between text-[11px] text-slate-400 mt-1">
                  <span>Tối thiểu 10 ký tự</span>
                  <span>{comment.length} ký tự</span>
                </div>
                {errors.comment && (
                  <p className="text-[11px] text-rose-600 font-semibold mt-1 flex items-center gap-1">
                    <AlertCircle className="w-3.5 h-3.5" />
                    {errors.comment}
                  </p>
                )}
              </div>

              {/* Tải ảnh chụp thực tế */}
              <div className="space-y-2">
                <span className="font-bold text-slate-700 block">
                  Thêm ảnh chụp sách thực tế (Tùy chọn)
                </span>
                <div className="flex items-center gap-3">
                  {uploadedImages.map((imgUrl, idx) => (
                    <div key={idx} className="relative w-16 h-16 rounded-xl overflow-hidden border border-slate-200 group">
                      <img src={imgUrl} alt="review" className="w-full h-full object-cover" />
                      <button
                        type="button"
                        onClick={() => handleRemoveImage(idx)}
                        className="absolute inset-0 bg-slate-900/60 text-white flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </div>
                  ))}

                  {uploadedImages.length < 3 && (
                    <button
                      type="button"
                      onClick={handleSimulateAddImage}
                      className="w-16 h-16 rounded-xl border-2 border-dashed border-slate-200 hover:border-sky-500 flex flex-col items-center justify-center text-slate-400 hover:text-sky-600 transition-colors cursor-pointer"
                    >
                      <Camera className="w-5 h-5 mb-0.5" />
                      <span className="text-[9px] font-bold">Thêm ảnh</span>
                    </button>
                  )}
                </div>
              </div>

              {/* Giới thiệu cho người khác */}
              <div className="flex items-center gap-2 pt-1">
                <input
                  type="checkbox"
                  id="recommendBookCheckbox"
                  checked={isRecommend}
                  onChange={(e) => setIsRecommend(e.target.checked)}
                  className="accent-sky-600 rounded cursor-pointer"
                />
                <label
                  htmlFor="recommendBookCheckbox"
                  className="text-slate-700 font-medium cursor-pointer select-none flex items-center gap-1.5"
                >
                  <ThumbsUp className="w-3.5 h-3.5 text-sky-600" />
                  Tôi muốn giới thiệu cuốn sách này đến các độc giả khác
                </label>
              </div>

              {/* Nút gửi đánh giá */}
              <div className="pt-2">
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="w-full py-3.5 bg-sky-600 hover:bg-sky-700 text-white font-extrabold text-sm rounded-xl transition-all shadow-md shadow-sky-600/20 flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
                >
                  {isSubmitting ? (
                    <span className="flex items-center gap-2">
                      <span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></span>
                      Đang gửi nhận xét...
                    </span>
                  ) : (
                    <span>Gửi Đánh Giá Ngay</span>
                  )}
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
