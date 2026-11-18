import apiClient from './apiClient';

const unwrap = (res) => {
  const payload = res?.data ?? res;
  return payload?.data !== undefined ? payload.data : payload;
};

const supportChatService = {
  /**
   * Lấy danh sách tất cả phiên chat đang hoạt động kèm cấu hình TTL.
   */
  listSessions: async () => {
    const res = await apiClient.get('/admin/support/sessions');
    return unwrap(res);
  },

  /**
   * Lấy chi tiết một phiên chat và đánh dấu đã đọc.
   */
  getSession: async (sessionId) => {
    const res = await apiClient.get(`/admin/support/sessions/${encodeURIComponent(sessionId)}`);
    return unwrap(res);
  },

  /**
   * Nhân viên / Admin tiếp nhận hỗ trợ trực tiếp (Tắt AI cho phiên này).
   */
  takeoverSession: async (sessionId) => {
    const res = await apiClient.post(`/admin/support/sessions/${encodeURIComponent(sessionId)}/takeover`);
    return unwrap(res);
  },

  /**
   * Chuyển lại quyền trả lời tự động cho AI.
   */
  releaseSession: async (sessionId) => {
    const res = await apiClient.post(`/admin/support/sessions/${encodeURIComponent(sessionId)}/release`);
    return unwrap(res);
  },

  /**
   * Gửi tin nhắn hỗ trợ trực tiếp cho khách hàng.
   */
  replyToSession: async (sessionId, text) => {
    const res = await apiClient.post(`/admin/support/sessions/${encodeURIComponent(sessionId)}/reply`, { text });
    return unwrap(res);
  },

  /**
   * Xóa thủ công một phiên chat.
   */
  deleteSession: async (sessionId) => {
    const res = await apiClient.delete(`/admin/support/sessions/${encodeURIComponent(sessionId)}`);
    return unwrap(res);
  },

  /**
   * Thay đổi thời gian tự động xóa (TTL tính bằng phút).
   */
  updateTtl: async (ttlMinutes) => {
    const res = await apiClient.put('/admin/support/settings/ttl', { ttlMinutes });
    return unwrap(res);
  },
};

export default supportChatService;
