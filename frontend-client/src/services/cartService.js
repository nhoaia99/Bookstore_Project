import apiClient from './apiClient';

export const normalizeCartItem = (raw) => {
  if (!raw) return null;
  const id = raw.book_id ?? raw.bookId ?? raw.id;
  const salePrice = Number(raw.sale_price ?? raw.salePrice ?? raw.price ?? 0);
  const originalPrice = Number(raw.original_price ?? raw.originalPrice ?? salePrice);
  const stockQuantity = Number(raw.stock_quantity ?? raw.stockQuantity ?? 99);
  const imageUrl =
    raw.thumbnail_url ||
    raw.thumbnailUrl ||
    raw.book_image ||
    raw.bookImage ||
    raw.imageUrl ||
    (Array.isArray(raw.images) && raw.images[0]
      ? typeof raw.images[0] === 'string'
        ? raw.images[0]
        : raw.images[0].imageUrl || raw.images[0].image_url
      : '') ||
    'https://placehold.co/300x400/eff6ff/2563eb?text=Book';

  return {
    id,
    bookId: id,
    title: raw.book_title || raw.bookTitle || raw.title || 'Sách',
    slug: raw.book_slug || raw.bookSlug || raw.slug || String(id),
    sku: raw.sku || 'BOK-GEN',
    salePrice,
    originalPrice,
    stockQuantity,
    imageUrl,
    quantity: Number(raw.quantity || 1),
  };
};

const extractCartList = (res) => {
  const data = res?.data?.data ?? res?.data ?? res;
  const list = Array.isArray(data) ? data : Array.isArray(data?.items) ? data.items : [];
  return list.map(normalizeCartItem).filter(Boolean);
};

export const cartService = {
  getCart: async () => {
    const res = await apiClient.get('/cart');
    return extractCartList(res);
  },

  addItem: async (bookId, quantity = 1) => {
    const res = await apiClient.post('/cart/items', { bookId, quantity });
    return extractCartList(res);
  },

  updateItemQuantity: async (bookId, quantity) => {
    const res = await apiClient.put(`/cart/items/${bookId}`, { quantity });
    return extractCartList(res);
  },

  removeItem: async (bookId) => {
    const res = await apiClient.delete(`/cart/items/${bookId}`);
    return extractCartList(res);
  },

  clearCart: async () => {
    const res = await apiClient.delete('/cart');
    return res?.data ?? res;
  },
};

export default cartService;
