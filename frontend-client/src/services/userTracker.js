import apiClient from './apiClient';

/**
 * Quản lý Session ID của người dùng (tồn tại trong suốt phiên duyệt web của tab hiện tại)
 */
export const getClientSessionId = () => {
  let sessionId = sessionStorage.getItem('bookstore_session_id');
  if (!sessionId) {
    sessionId = 'sess_' + Date.now() + '_' + Math.random().toString(36).substring(2, 9);
    sessionStorage.setItem('bookstore_session_id', sessionId);
  }
  return sessionId;
};

/**
 * Gửi sự kiện tracking người dùng về Backend bất đồng bộ (Non-blocking)
 * @param {string} actionType - Loại hành động (VIEW_BOOK, SEARCH, ADD_TO_CART, PREVIEW_SAMPLE, PURCHASE_SUCCESS, ...)
 * @param {number|null} targetId - ID đối tượng (bookId, categoryId, ...)
 * @param {object|null} metadata - Chi tiết ngữ cảnh
 */
export const trackUserAction = async (actionType, targetId = null, metadata = null) => {
  const sessionId = getClientSessionId();
  const payload = {
    sessionId,
    actionType,
    targetId: targetId ? Number(targetId) : null,
    metadata: {
      ...metadata,
      url: window.location.href,
      path: window.location.pathname,
      referrer: document.referrer || null,
    },
  };

  try {
    await apiClient.post('/v1/tracking/event', payload, { timeout: 6000 });
  } catch (err) {
    // Fallback sang endpoint /tracking/event nếu cần
    try {
      await apiClient.post('/tracking/event', payload, { timeout: 5000 });
    } catch (fallbackErr) {
      console.debug('[UserTracker] Silent event error:', fallbackErr?.message);
    }
  }
};

/**
 * Ghi nhận chuyên biệt hành vi Đọc thử sách mẫu (+3 điểm)
 */
export const trackPreviewSample = async (bookId, bookTitle = '') => {
  if (!bookId) return;
  try {
    await apiClient.post(`/v1/tracking/preview-sample/${bookId}`);
  } catch {
    await trackUserAction('PREVIEW_SAMPLE', bookId, { title: bookTitle, action: 'READ_SAMPLE' });
  }
};
