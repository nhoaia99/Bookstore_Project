import apiClient from './apiClient';

export const authorService = {
  getAuthors: async () => {
    try {
      const response = await apiClient.get('/authors');
      return response.data || response;
    } catch (err) {
      console.warn('[authorService] Lỗi lấy danh sách tác giả:', err.message);
      return [];
    }
  },

  getAuthorBySlug: async (slug) => {
    try {
      const response = await apiClient.get(`/authors/${slug}`);
      return response.data || response;
    } catch (err) {
      console.warn('[authorService] Lỗi lấy chi tiết tác giả:', err.message);
      return null;
    }
  },
};

export default authorService;
