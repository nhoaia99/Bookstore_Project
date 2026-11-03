import apiClient, { getAccessToken } from './apiClient';

const normalizeWishlistBook = (b) => {
  if (!b) return null;
  const imageUrl =
    b.thumbnail_url ||
    b.thumbnailUrl ||
    b.images?.[0]?.imageUrl ||
    b.images?.[0]?.image_url ||
    (typeof b.images?.[0] === 'string' ? b.images[0] : '') ||
    b.imageUrl ||
    'https://placehold.co/300x400/eff6ff/2563eb?text=Book';

  const salePrice = Number(b.sale_price ?? b.salePrice ?? b.price ?? 0);
  const originalPrice = Number(b.original_price ?? b.originalPrice ?? b.sale_price ?? salePrice);

  return {
    ...b,
    id: b.id,
    title: b.title || 'Sách',
    slug: b.slug || String(b.id),
    author: b.authors?.[0]?.name || b.author || 'Nhiều tác giả',
    authorName:
      Array.isArray(b.authors) && b.authors.length > 0
        ? b.authors.map((a) => a.name || a).join(', ')
        : b.authorName || b.author || 'Nhiều tác giả',
    categoryName: b.categories?.[0]?.name || b.categoryName || 'Sách',
    salePrice,
    originalPrice,
    price: Number(b.sale_price ?? b.salePrice ?? 0),
    discountPercent: Number(b.discount_percent ?? b.discountPercent ?? 0),
    stockQuantity: Number(b.stock_quantity ?? b.stockQuantity ?? 10),
    imageUrl,
  };
};

export const wishlistService = {
  /**
   * Lấy danh sách sản phẩm yêu thích của người dùng (Chỉ khi đã đăng nhập)
   */
  getWishlist: async () => {
    const token = getAccessToken();
    if (!token) return [];
    try {
      const response = await apiClient.get('/wishlists');
      const data = response.data?.data || response.data || response;
      const list = Array.isArray(data) ? data : [];
      return list.map(normalizeWishlistBook).filter(Boolean);
    } catch (err) {
      console.warn('[wishlistService] Lỗi tải danh sách yêu thích:', err.message);
      return [];
    }
  },

  getMyWishlist: async () => {
    return wishlistService.getWishlist();
  },

  /**
   * Bật/Tắt (thêm hoặc xóa) sách khỏi danh sách yêu thích
   */
  toggleWishlist: async (bookId) => {
    const response = await apiClient.post(`/wishlists/${bookId}`);
    return response.data?.data || response.data || response;
  },

  /**
   * Xóa sách khỏi danh sách yêu thích
   */
  removeFromWishlist: async (bookId) => {
    const response = await apiClient.delete(`/wishlists/${bookId}`);
    return response.data?.data || response.data || response;
  },
};

export default wishlistService;
