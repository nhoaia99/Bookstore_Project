import apiClient from './apiClient';

// Cache cây danh mục trong bộ nhớ để tránh gọi lại API nhiều lần (Header, Home, BookList cùng dùng)
let treeCache = null;
let treePromise = null;

/**
 * Chuẩn hóa 1 node danh mục từ Backend (snake_case) sang cấu trúc UI.
 */
const normalizeCategory = (node) => ({
  id: node.id,
  parentId: node.parent_id ?? null,
  parent_id: node.parent_id ?? null,
  name: node.name,
  slug: node.slug,
  description: node.description || '',
  displayOrder: node.display_order ?? 0,
  isActive: node.is_active ?? true,
  children: (node.children || []).map(normalizeCategory),
});

export const categoryService = {
  /**
   * Lấy cây danh mục đa cấp từ GET /api/categories/tree (dữ liệu thật từ DB).
   * Lỗi mạng/Backend sẽ được ném ra để giao diện hiển thị trạng thái lỗi thay vì dữ liệu giả.
   */
  getCategoryTree: async ({ force = false } = {}) => {
    if (treeCache && !force) return treeCache;
    if (treePromise && !force) return treePromise;

    treePromise = apiClient
      .get('/categories/tree')
      .then((res) => {
        treeCache = (res.data || []).map(normalizeCategory);
        return treeCache;
      })
      .finally(() => {
        treePromise = null;
      });
    return treePromise;
  },

  /**
   * Dựng chỉ mục tra cứu nhanh: id -> { node, parent } từ cây danh mục.
   */
  getCategoryIndex: async () => {
    const tree = await categoryService.getCategoryTree();
    const index = new Map();
    tree.forEach((root) => {
      index.set(root.id, { node: root, parent: null });
      root.children.forEach((child) => {
        index.set(child.id, { node: child, parent: root });
      });
    });
    return index;
  },
};

export default categoryService;
