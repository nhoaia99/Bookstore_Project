import apiClient from './apiClient';
import categoryService from './categoryService';

const PLACEHOLDER_COVER =
  'https://images.unsplash.com/photo-1544947950-fa07a98d237f?auto=format&fit=crop&w=600&q=80';

/**
 * Backend chỉ chấp nhận các khóa sắp xếp: newest | price_asc | price_desc | best_seller | rating.
 * Giao diện dùng thêm 'sold_desc' nên cần ánh xạ lại.
 */
const SORT_MAP = {
  newest: 'newest',
  price_asc: 'price_asc',
  price_desc: 'price_desc',
  sold_desc: 'best_seller',
  best_seller: 'best_seller',
  rating: 'rating',
};

/**
 * Xác định danh mục cha / danh mục con của một cuốn sách dựa vào cây danh mục.
 * Backend trả về mảng phẳng `categories` (cả cha lẫn con), nên cần tra cây để phân biệt.
 */
const resolveCategories = (categories = [], categoryIndex) => {
  const withMeta = categories.map((c) => ({ ...c, meta: categoryIndex?.get(c.id) }));
  const child = withMeta.find((c) => c.meta?.parent) || null;
  const parent = child
    ? child.meta.parent
    : withMeta.find((c) => !c.meta?.parent) || withMeta[0] || null;

  return {
    categoryId: parent?.id ?? null,
    categoryName: parent?.name || '',
    categorySlug: parent?.slug || '',
    subCategoryId: child?.id ?? null,
    subCategoryName: child?.name || '',
    subCategorySlug: child?.slug || '',
  };
};

/**
 * Chuyển đổi dữ liệu sách từ Backend (snake_case, cấu trúc lồng) sang cấu trúc phẳng camelCase
 * mà toàn bộ component giao diện (BookCard, QuickView, Cart, Detail...) đang sử dụng.
 */
export const normalizeBook = (raw, categoryIndex) => {
  if (!raw) return null;

  const authors = raw.authors || [];
  const publisher = raw.publisher || {};
  const originalPrice = Number(raw.original_price ?? 0);
  const salePrice = Number(raw.sale_price ?? raw.original_price ?? 0);

  const detailImages = (raw.images || [])
    .map((img) => (typeof img === 'string' ? img : img.imageUrl || img.image_url))
    .filter(Boolean);
  const gallery = [...new Set([raw.thumbnail_url, ...detailImages].filter(Boolean))];
  if (gallery.length === 0) gallery.push(PLACEHOLDER_COVER);

  const discountPercent =
    raw.discount_percent ??
    (originalPrice > salePrice ? Math.round(((originalPrice - salePrice) / originalPrice) * 100) : 0);

  return {
    id: raw.id,
    title: raw.title,
    slug: raw.slug,
    isbn: raw.isbn || '',
    sku: raw.sku || '',
    description: raw.description || '',
    originalPrice,
    salePrice,
    discountPercent,
    stockQuantity: raw.stock_quantity ?? 0,
    pages: raw.pages ?? null,
    coverType: raw.cover_type,
    dimensions: raw.dimensions || '',
    weight: raw.weight ?? null,
    publicationYear: raw.publication_year ?? null,
    status: raw.status,
    viewCount: raw.view_count ?? 0,
    soldCount: raw.sold_count ?? 0,
    rating: raw.average_rating ? Number(raw.average_rating.toFixed?.(1) ?? raw.average_rating) : 0,
    reviewCount: raw.review_count ?? 0,
    previewFileUrl: raw.preview_file_url || null,
    previewContent: raw.preview_content || '',
    hasPreview: raw.has_preview ?? Boolean(raw.preview_file_url),
    publisher: raw.publisher || null,
    publisherId: publisher.id ?? null,
    publisherCode: raw.publisher?.code || '',
    publisherName: publisher.name || '',
    authors,
    authorId: authors[0]?.id ?? null,
    authorSlug: authors[0]?.slug || '',
    authorName: authors.map((a) => a.name).join(', '),
    categories: raw.categories || [],
    ...resolveCategories(raw.categories, categoryIndex),
    images: gallery,
    imageUrl: gallery[0],
    // Cờ hiển thị suy ra từ dữ liệu thật (DB chưa có bảng flash sale)
    isFlashSale: discountPercent >= 20,
    isNew: false,
    createdAt: raw.created_at || null,
  };
};

/**
 * Chuẩn hóa response phân trang (PageResponse) của Backend.
 */
const normalizePage = (pageData, categoryIndex) => ({
  content: (pageData?.content || []).map((b) => normalizeBook(b, categoryIndex)),
  totalElements: pageData?.totalElements ?? 0,
  totalPages: pageData?.totalPages ?? 1,
  currentPage: (pageData?.pageNumber ?? 0) + 1,
  pageSize: pageData?.pageSize ?? 0,
});

/**
 * Loại bỏ các tham số rỗng và ánh xạ sang đúng tên tham số Backend (BookFilterRequest).
 */
const buildQueryParams = (params = {}) => {
  const query = {
    page: params.page ?? 0, // Backend dùng trang tính từ 0
    size: params.size ?? 12,
    sort: SORT_MAP[params.sort] || 'newest',
    categorySlug: params.categorySlug,
    categoryId: params.categoryId,
    authorId: params.authorId,
    authorSlug: params.authorSlug,
    publisherId: params.publisherId,
    minPrice: params.minPrice,
    maxPrice: params.maxPrice,
    coverType: params.coverType,
    keyword: params.keyword,
  };
  Object.keys(query).forEach((key) => {
    if (query[key] === undefined || query[key] === null || query[key] === '') delete query[key];
  });
  return query;
};

/**
 * Chuẩn hóa danh sách khối gợi ý từ Backend: [{ key, title, reason, books: [BookSummary] }]
 */
const normalizeSections = (sections, categoryIndex) =>
  (Array.isArray(sections) ? sections : [])
    .map((s) => ({
      key: s.key,
      title: s.title,
      reason: s.reason,
      books: (s.books || []).map((b) => normalizeBook(b, categoryIndex)).filter(Boolean),
    }))
    .filter((s) => s.books.length > 0);

// Cache các promise đang bay để chống request trùng lặp (ví dụ do React StrictMode remount)
const inFlightBookBySlug = new Map();

export const bookService = {
  /**
   * GET /api/books - Lọc & phân trang sách từ MySQL.
   * @param {Object} params { page(0-index), size, sort, categorySlug, categoryId, authorId, publisherId,
   *                          minPrice, maxPrice, coverType, keyword }
   */
  getBooks: async (params = {}, extraConfig = {}) => {
    const [res, categoryIndex] = await Promise.all([
      apiClient.get('/books', { params: buildQueryParams(params), ...extraConfig }),
      categoryService.getCategoryIndex(),
    ]);
    return normalizePage(res.data, categoryIndex);
  },

  /**
   * GET /api/books/{slug} - Chi tiết sách (kèm ảnh, tác giả, NXB, đánh giá trung bình, preview).
   */
  getBookBySlug: async (slug) => {
    if (inFlightBookBySlug.has(slug)) {
      return inFlightBookBySlug.get(slug);
    }
    const promise = (async () => {
      try {
        const [res, categoryIndex] = await Promise.all([
          apiClient.get(`/books/${slug}`),
          categoryService.getCategoryIndex(),
        ]);
        return normalizeBook(res.data, categoryIndex);
      } finally {
        setTimeout(() => inFlightBookBySlug.delete(slug), 1000);
      }
    })();
    inFlightBookBySlug.set(slug, promise);
    return promise;
  },

  /**
   * GET /api/recommendations/me - Các khối gợi ý sách theo hoạt động của khách.
   * Khách đã đăng nhập: dựa trên tài khoản (Bearer token). Khách vãng lai: dựa trên header X-Session-Id
   * (apiClient tự gửi). Mỗi khối: { key, title, reason, books[] }.
   */
  getRecommendations: async () => {
    const [res, categoryIndex] = await Promise.all([
      apiClient.get('/recommendations/me'),
      categoryService.getCategoryIndex(),
    ]);
    return normalizeSections(res.data, categoryIndex);
  },

  /**
   * GET /api/books/{id}/similar - Sách liên quan cho trang chi tiết:
   * also_bought (người mua cũng mua), same_author (cùng tác giả), same_category (cùng thể loại).
   */
  getSimilarBooks: async (bookId) => {
    const [res, categoryIndex] = await Promise.all([
      apiClient.get(`/books/${bookId}/similar`),
      categoryService.getCategoryIndex(),
    ]);
    return normalizeSections(res.data, categoryIndex);
  },

  /**
   * Dữ liệu cho Trang chủ: sách bán chạy, sách mới và sách đang giảm giá sâu (đều lấy từ DB).
   */
  getHomeBooks: async () => {
    const [bestSellerPage, newestPage] = await Promise.all([
      bookService.getBooks({ size: 40, sort: 'sold_desc' }),
      bookService.getBooks({ size: 8, sort: 'newest' }),
    ]);

    const bestSellerBooks = bestSellerPage.content;
    const flashSaleBooks = [...bestSellerBooks]
      .filter((b) => b.discountPercent > 0)
      .sort((a, b) => b.discountPercent - a.discountPercent);

    // Danh sách tác giả nổi bật rút ra từ chính các đầu sách thật
    const authorMap = new Map();
    bestSellerBooks.forEach((book) =>
      book.authors.forEach((author) => {
        if (!authorMap.has(author.id)) authorMap.set(author.id, author);
      })
    );

    return {
      bestSellerBooks,
      flashSaleBooks,
      newReleaseBooks: newestPage.content,
      featuredAuthors: [...authorMap.values()],
      totalBooks: bestSellerPage.totalElements,
    };
  },
};

export default bookService;
