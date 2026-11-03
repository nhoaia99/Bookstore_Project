import apiClient from './apiClient';

export const publisherService = {
  getPublishers: async () => {
    try {
      const response = await apiClient.get('/publishers');
      return response.data || response;
    } catch (err) {
      console.warn('[publisherService] Lỗi lấy danh sách nhà xuất bản:', err.message);
      return [];
    }
  },

  getPublisherByCode: async (code) => {
    try {
      const response = await apiClient.get(`/publishers/${code}`);
      return response.data || response;
    } catch (err) {
      console.warn('[publisherService] Lỗi lấy chi tiết nhà xuất bản:', err.message);
      return null;
    }
  },
};

export default publisherService;
