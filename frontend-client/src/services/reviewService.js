import apiClient from './apiClient';

const FALLBACK_AVATAR =
  'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&w=150&q=80';

const formatDate = (value) => {
  if (!value) return '';
  const date = new Date(String(value).replace(' ', 'T'));
  return Number.isNaN(date.getTime()) ? value : date.toLocaleDateString('vi-VN');
};

const normalizeReview = (raw) => ({
  id: raw.id,
  userName: raw.user_name || 'Khách hàng',
  userAvatar: raw.user_avatar_url || FALLBACK_AVATAR,
  rating: raw.rating,
  comment: raw.comment,
  isVerifiedPurchase: Boolean(raw.is_verified_purchase),
  createdAt: formatDate(raw.created_at),
});

export const reviewService = {
  /**
   * GET /api/reviews/book/{bookId} - Danh sách đánh giá đã duyệt kèm thống kê số sao.
   */
  getBookReviews: async (bookId, { page = 0, size = 20 } = {}) => {
    const res = await apiClient.get(`/reviews/book/${bookId}`, { params: { page, size } });
    const data = res.data || {};
    return {
      averageRating: data.average_rating ?? 0,
      totalReviews: data.total_reviews ?? 0,
      breakdown: {
        5: data.star_5_count ?? 0,
        4: data.star_4_count ?? 0,
        3: data.star_3_count ?? 0,
        2: data.star_2_count ?? 0,
        1: data.star_1_count ?? 0,
      },
      reviews: (data.reviews?.content || []).map(normalizeReview),
    };
  },

  /**
   * POST /api/reviews - Gửi đánh giá (yêu cầu đăng nhập). Backend tự xác định "đã mua hàng".
   */
  createReview: async ({ bookId, rating, comment }) => {
    const res = await apiClient.post('/reviews', { bookId, rating, comment });
    return res.data;
  },
};

export default reviewService;
