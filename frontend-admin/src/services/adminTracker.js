import apiClient from './apiClient';

/**
 * Quản lý Session ID của Quản trị viên & Nhân viên trên trang Admin
 */
export const getAdminSessionId = () => {
  let sessionId = sessionStorage.getItem('bookstore_admin_session_id');
  if (!sessionId) {
    sessionId = 'sess_admin_' + Date.now() + '_' + Math.random().toString(36).substring(2, 8);
    sessionStorage.setItem('bookstore_admin_session_id', sessionId);
  }
  return sessionId;
};

/**
 * Ghi nhận nhật ký kiểm toán hành vi của Quản trị viên và Nhân viên (Audit Trail)
 * @param {string} actionType - Loại thao tác (CREATE_BOOK, UPDATE_STOCK, APPROVE_PURCHASE_ORDER, UNBAN_IP, ...)
 * @param {number|null} targetId - ID đối tượng bị tác động (bookId, orderId, receiptId, userId...)
 * @param {object|null} metadata - Thông tin chi tiết ngữ cảnh thao tác
 */
export const trackAdminAction = async (actionType, targetId = null, metadata = null) => {
  const sessionId = getAdminSessionId();
  const payload = {
    sessionId,
    actionType,
    targetId: targetId ? Number(targetId) : null,
    metadata: {
      ...metadata,
      url: window.location.href,
      path: window.location.pathname,
      timestamp: new Date().toISOString(),
    },
  };

  try {
    await apiClient.post('/v1/tracking/event', payload, { timeout: 5000 });
  } catch {
    try {
      await apiClient.post('/tracking/event', payload, { timeout: 4000 });
    } catch (fallbackErr) {
      console.debug('[AdminTracker] Silent audit log error:', fallbackErr?.message);
    }
  }
};

export default {
  getAdminSessionId,
  trackAdminAction,
};

