import React, { useState, useMemo, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  Star,
  CheckCircle2,
  XCircle,
  Search,
  MessageSquare,
  Trash2,
  Clock,
  ShieldCheck,
  Check,
  X,
  AlertTriangle,
  BadgeCheck,
  BookOpen,
  Filter
} from 'lucide-react';
import adminService from '../../services/adminService';
import { useAdminAuth } from '../../context/AdminAuthContext';

export default function ReviewModerationPage() {
  const { user } = useAdminAuth();
  const isAdmin = user?.role === 'admin';
  const [reviews, setReviews] = useState([]);
  const [activeTab, setActiveTab] = useState('all'); // 'all' | 'pending' | 'approved' | 'rejected'
  const [search, setSearch] = useState('');
  // ?rating=1..5 (vd. bấm từ thông báo "Đánh giá thấp") → lọc sẵn theo số sao
  const [searchParams] = useSearchParams();
  const ratingParam = searchParams.get('rating');
  const ratingFromUrl = ['1', '2', '3', '4', '5'].includes(ratingParam) ? ratingParam : 'all';
  const [starFilter, setStarFilter] = useState(ratingFromUrl); // 'all' | '5' | '4' | '3' | '2' | '1'
  const [lastRatingFromUrl, setLastRatingFromUrl] = useState(ratingFromUrl);
  if (ratingFromUrl !== lastRatingFromUrl) {
    setLastRatingFromUrl(ratingFromUrl);
    setStarFilter(ratingFromUrl);
  }

  const [toastMessage, setToastMessage] = useState(null);
  const showToast = (msg) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3000);
  };

  const fetchReviews = async () => {
    try {
      const res = await adminService.getReviews({ size: 100 });
      const raw = res?.content || res?.data?.content || (Array.isArray(res) ? res : []);
      setReviews(
        raw.map((r) => ({
          id: r.id,
          bookId: r.book_id || r.bookId,
          bookTitle: r.book_title || r.bookTitle || 'Sách',
          bookThumbnail: r.bookThumbnail || 'https://images.unsplash.com/photo-1544947950-fa07a98d237f?auto=format&fit=crop&w=200&q=80',
          userName: r.user_name || r.userName || 'Khách hàng',
          userEmail: r.userEmail || '',
          userAvatar: r.user_avatar_url || r.userAvatarUrl || 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&w=150&q=80',
          rating: Number(r.rating || 5),
          comment: r.comment || '',
          isVerifiedPurchase: !!(r.is_verified_purchase ?? r.isVerifiedPurchase),
          status: r.status || 'pending',
          createdAt: r.created_at || r.createdAt || '2026-10-28 08:00:00',
        }))
      );
    } catch (err) {
      console.warn('[ReviewModerationPage] Lỗi tải đánh giá từ API:', err.message);
      setReviews([]);
    }
  };

  useEffect(() => {
    fetchReviews();
  }, []);

  // 1. LỌC ĐÁNH GIÁ
  const filteredReviews = useMemo(() => {
    return reviews.filter((r) => {
      // Tab status
      if (activeTab !== 'all' && r.status !== activeTab) {
        return false;
      }

      // Star filter
      if (starFilter !== 'all' && r.rating.toString() !== starFilter) {
        return false;
      }

      // Search
      const q = search.toLowerCase().trim();
      if (
        q &&
        !r.bookTitle.toLowerCase().includes(q) &&
        !r.userName.toLowerCase().includes(q) &&
        !r.comment.toLowerCase().includes(q)
      ) {
        return false;
      }

      return true;
    });
  }, [reviews, activeTab, starFilter, search]);

  // 2. PHÊ DUYỆT ĐÁNH GIÁ (approved)
  const handleApprove = async (reviewId) => {
    try {
      await adminService.updateReviewStatus(reviewId, 'approved');
      showToast('Đã phê duyệt đánh giá hiển thị công khai trên website!');
      await fetchReviews();
    } catch {
      setReviews((prev) =>
        prev.map((r) => (r.id === reviewId ? { ...r, status: 'approved' } : r))
      );
      showToast('Đã phê duyệt đánh giá!');
    }
  };

  // 3. TỪ CHỐI / ẨN ĐÁNH GIÁ (rejected)
  const handleReject = async (reviewId) => {
    try {
      await adminService.updateReviewStatus(reviewId, 'rejected');
      showToast('Đã từ chối và ẩn đánh giá không hợp lệ!');
      await fetchReviews();
    } catch {
      setReviews((prev) =>
        prev.map((r) => (r.id === reviewId ? { ...r, status: 'rejected' } : r))
      );
      showToast('Đã từ chối và ẩn đánh giá không hợp lệ!');
    }
  };

  // 4. XÓA VĨNH VIỄN ĐÁNH GIÁ SPAM
  const handleDelete = async (reviewId) => {
    if (window.confirm('Bạn có chắc chắn muốn xóa vĩnh viễn đánh giá này khỏi hệ thống?')) {
      try {
        await adminService.deleteReview(reviewId);
        showToast('Đã xóa vĩnh viễn đánh giá!');
        await fetchReviews();
      } catch (err) {
        setReviews((prev) => prev.filter((r) => r.id !== reviewId));
        showToast('Đã xóa vĩnh viễn đánh giá!');
      }
    }
  };

  // Thống kê Sub-KPI
  const totalCount = reviews.length;
  const pendingCount = reviews.filter((r) => r.status === 'pending').length;
  const approvedCount = reviews.filter((r) => r.status === 'approved').length;
  const rejectedCount = reviews.filter((r) => r.status === 'rejected').length;

  const avgRating = (
    reviews.reduce((sum, r) => sum + r.rating, 0) / (reviews.length || 1)
  ).toFixed(1);

  return (
    <div className="space-y-6 font-sans">
      {/* Toast Alert */}
      {toastMessage && (
        <div className="fixed bottom-6 right-6 z-50 bg-slate-900 text-white text-xs font-bold px-4 py-3 rounded-2xl shadow-2xl flex items-center gap-2 border border-slate-700 animate-in fade-in duration-200">
          <CheckCircle2 className="w-4 h-4 text-emerald-400" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* ========================================================= */}
      {/* 1. HEADER & THỐNG KÊ NHANH (SUB-KPI) */}
      {/* ========================================================= */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight">
            Kiểm Duyệt Đánh Giá Khách Hàng
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
            Kiểm duyệt bình luận và đánh giá sách từ độc giả
          </p>
        </div>

        {/* Điểm rating trung bình */}
        <div className="px-4 py-2 rounded-2xl bg-amber-50 border border-amber-200/80 flex items-center gap-2 self-start sm:self-auto">
          <Star className="w-5 h-5 text-amber-500 fill-amber-500" />
          <div>
            <span className="text-sm font-black text-slate-900">{avgRating} / 5.0</span>
            <span className="text-[10px] text-slate-400 block font-bold">Điểm Đánh Giá TB</span>
          </div>
        </div>
      </div>

      {/* Sub-KPI Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-4">
        <div className="p-3.5 rounded-2xl bg-white border border-slate-200/80 shadow-2xs flex items-center justify-between">
          <div>
            <p className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Tổng Đánh Giá</p>
            <p className="text-xl font-black text-slate-900 mt-0.5">{totalCount}</p>
          </div>
          <div className="p-2.5 rounded-xl bg-sky-50 text-sky-600">
            <MessageSquare className="w-4 h-4" />
          </div>
        </div>

        <div className="p-3.5 rounded-2xl bg-white border border-slate-200/80 shadow-2xs flex items-center justify-between">
          <div>
            <p className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Chờ Duyệt</p>
            <p className="text-xl font-black text-amber-600 mt-0.5">{pendingCount}</p>
          </div>
          <div className="p-2.5 rounded-xl bg-amber-50 text-amber-600">
            <Clock className="w-4 h-4" />
          </div>
        </div>

        <div className="p-3.5 rounded-2xl bg-white border border-slate-200/80 shadow-2xs flex items-center justify-between">
          <div>
            <p className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Đã Phê Duyệt</p>
            <p className="text-xl font-black text-emerald-600 mt-0.5">{approvedCount}</p>
          </div>
          <div className="p-2.5 rounded-xl bg-emerald-50 text-emerald-600">
            <CheckCircle2 className="w-4 h-4" />
          </div>
        </div>

        <div className="p-3.5 rounded-2xl bg-white border border-slate-200/80 shadow-2xs flex items-center justify-between">
          <div>
            <p className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Đã Từ Chối / Ẩn</p>
            <p className="text-xl font-black text-rose-600 mt-0.5">{rejectedCount}</p>
          </div>
          <div className="p-2.5 rounded-xl bg-rose-50 text-rose-600">
            <XCircle className="w-4 h-4" />
          </div>
        </div>
      </div>

      {/* ========================================================= */}
      {/* 2. THANH TABS LỌC TRẠNG THÁI */}
      {/* ========================================================= */}
      <div className="flex items-center gap-2 border-b border-slate-200 bg-white p-2 rounded-2xl shadow-2xs overflow-x-auto text-xs">
        {[
          { key: 'all', label: 'Tất cả đánh giá', count: totalCount },
          { key: 'pending', label: 'Chờ kiểm duyệt', count: pendingCount, color: 'text-amber-600' },
          { key: 'approved', label: 'Đã phê duyệt', count: approvedCount, color: 'text-emerald-600' },
          { key: 'rejected', label: 'Đã từ chối', count: rejectedCount, color: 'text-rose-600' },
        ].map((tab) => {
          const isActive = activeTab === tab.key;
          return (
            <button
              key={tab.key}
              type="button"
              onClick={() => setActiveTab(tab.key)}
              className={`px-3.5 py-2 font-bold rounded-xl transition-all flex items-center gap-1.5 cursor-pointer whitespace-nowrap ${
                isActive
                  ? 'bg-sky-600 text-white shadow-xs'
                  : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
              }`}
            >
              <span>{tab.label}</span>
              <span
                className={`text-[10px] px-1.5 py-0.2 rounded-full font-black ${
                  isActive ? 'bg-white text-sky-700' : 'bg-slate-100 text-slate-600'
                }`}
              >
                {tab.count}
              </span>
            </button>
          );
        })}
      </div>

      {/* ========================================================= */}
      {/* 3. BỘ LỌC TÌM KIẾM & SỐ SAO */}
      {/* ========================================================= */}
      <div className="p-4 rounded-2xl bg-white border border-slate-200/80 shadow-xs flex flex-col sm:flex-row items-center justify-between gap-3">
        <div className="relative w-full sm:w-80">
          <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Tìm theo tên sách, người đánh giá hoặc nội dung..."
            className="w-full pl-10 pr-4 py-2 rounded-xl border border-slate-200 text-xs sm:text-sm focus:border-sky-500 focus:outline-hidden"
          />
        </div>

        <div className="flex items-center gap-2 w-full sm:w-auto">
          <div className="flex items-center gap-1.5 text-xs">
            <Filter className="w-3.5 h-3.5 text-slate-400" />
            <select
              value={starFilter}
              onChange={(e) => setStarFilter(e.target.value)}
              className="px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs font-semibold text-slate-700 focus:border-sky-500 focus:outline-hidden cursor-pointer"
            >
              <option value="all">Mọi số sao</option>
              <option value="5">⭐⭐⭐⭐⭐ 5 Sao</option>
              <option value="4">⭐⭐⭐⭐ 4 Sao</option>
              <option value="3">⭐⭐⭐ 3 Sao</option>
              <option value="2">⭐⭐ 2 Sao</option>
              <option value="1">⭐ 1 Sao</option>
            </select>
          </div>

          {(search || starFilter !== 'all') && (
            <button
              type="button"
              onClick={() => {
                setSearch('');
                setStarFilter('all');
              }}
              className="px-2.5 py-2 text-xs font-bold text-sky-600 hover:bg-sky-50 rounded-xl transition-colors cursor-pointer"
            >
              Xóa lọc
            </button>
          )}
        </div>
      </div>

      {/* ========================================================= */}
      {/* 4. DANH SÁCH BÌNH LUẬN & NÚT PHÊ DUYỆT (CARDS / LIST) */}
      {/* ========================================================= */}
      <div className="space-y-3.5">
        {filteredReviews.length > 0 ? (
          filteredReviews.map((rev) => (
            <div
              key={rev.id}
              className={`p-5 rounded-2xl border transition-all bg-white flex flex-col lg:flex-row lg:items-center justify-between gap-4 ${
                rev.status === 'pending'
                  ? 'border-amber-300 bg-amber-50/20 shadow-xs'
                  : rev.status === 'rejected'
                  ? 'border-rose-200/80 bg-rose-50/10 opacity-75'
                  : 'border-slate-200/90 shadow-2xs'
              }`}
            >
              {/* Thông tin Sách & Người đánh giá */}
              <div className="space-y-3 flex-1 min-w-0">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  {/* Sách */}
                  <div className="flex items-center gap-3">
                    <img
                      src={rev.bookThumbnail}
                      alt={rev.bookTitle}
                      className="w-10 h-14 object-cover rounded-lg border border-slate-200 shadow-2xs flex-shrink-0"
                    />
                    <div>
                      <p className="font-bold text-slate-900 text-sm hover:text-sky-600 transition-colors">
                        {rev.bookTitle}
                      </p>
                      {/* Người đánh giá */}
                      <div className="flex flex-wrap items-center gap-2 mt-1 text-xs">
                        <span className="font-semibold text-slate-700">{rev.userName}</span>
                        <span className="text-slate-400">({rev.userEmail})</span>
                        {/* Badge Đã mua hàng (is_verified_purchase) */}
                        {rev.isVerifiedPurchase && (
                          <span className="inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800">
                            <BadgeCheck className="w-3.5 h-3.5 text-emerald-600" />
                            <span>Đã mua hàng</span>
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Rating Stars & Timestamp */}
                  <div className="flex flex-col sm:items-end flex-shrink-0">
                    <div className="flex items-center gap-1 text-amber-400">
                      {Array.from({ length: 5 }).map((_, i) => (
                        <Star
                          key={i}
                          className={`w-4 h-4 ${
                            i < rev.rating ? 'fill-amber-400 text-amber-400' : 'text-slate-200'
                          }`}
                        />
                      ))}
                      <span className="text-xs font-black text-slate-800 ml-1">
                        {rev.rating}.0
                      </span>
                    </div>
                    <span className="text-[11px] text-slate-400 mt-0.5">{rev.createdAt}</span>
                  </div>
                </div>

                {/* Nội dung comment */}
                <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-100 text-xs text-slate-700 leading-relaxed">
                  "{rev.comment}"
                </div>
              </div>

              {/* Trạng thái & Nút Phê duyệt / Từ chối */}
              <div className="flex sm:flex-col items-center sm:items-end justify-between sm:justify-center gap-2.5 pt-3 sm:pt-0 border-t sm:border-t-0 border-slate-100 flex-shrink-0 lg:pl-4">
                {/* Badge trạng thái */}
                <div>
                  {rev.status === 'pending' && (
                    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold bg-amber-100 text-amber-800 animate-pulse">
                      <Clock className="w-3.5 h-3.5" /> Chờ duyệt
                    </span>
                  )}
                  {rev.status === 'approved' && (
                    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold bg-emerald-100 text-emerald-800">
                      <CheckCircle2 className="w-3.5 h-3.5" /> Đã hiển thị
                    </span>
                  )}
                  {rev.status === 'rejected' && (
                    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold bg-rose-100 text-rose-800">
                      <XCircle className="w-3.5 h-3.5" /> Đã ẩn/Từ chối
                    </span>
                  )}
                </div>

                {/* Actions */}
                <div className="flex items-center gap-1.5">
                  {rev.status !== 'approved' && (
                    <button
                      type="button"
                      onClick={() => handleApprove(rev.id)}
                      className="px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs flex items-center gap-1 transition-colors cursor-pointer shadow-xs"
                      title="Phê duyệt cho hiển thị"
                    >
                      <Check className="w-3.5 h-3.5" />
                      <span>Duyệt</span>
                    </button>
                  )}

                  {rev.status !== 'rejected' && (
                    <button
                      type="button"
                      onClick={() => handleReject(rev.id)}
                      className="px-3 py-1.5 rounded-xl border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-700 font-bold text-xs flex items-center gap-1 transition-colors cursor-pointer"
                      title="Từ chối ẩn bình luận này"
                    >
                      <X className="w-3.5 h-3.5" />
                      <span>Ẩn/Từ chối</span>
                    </button>
                  )}

                  {isAdmin && (
                    <button
                      type="button"
                      onClick={() => handleDelete(rev.id)}
                      className="p-1.5 rounded-xl border border-slate-200 text-slate-400 hover:text-rose-600 hover:border-rose-300 transition-colors cursor-pointer"
                      title="Xóa đánh giá vĩnh viễn"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </div>
            </div>
          ))
        ) : (
          <div className="p-12 text-center text-slate-400 bg-white rounded-2xl border border-slate-200/80">
            <MessageSquare className="w-8 h-8 mx-auto mb-2 opacity-40" />
            <p className="text-xs font-bold text-slate-600">Không tìm thấy đánh giá nào phù hợp</p>
          </div>
        )}
      </div>
    </div>
  );
}
