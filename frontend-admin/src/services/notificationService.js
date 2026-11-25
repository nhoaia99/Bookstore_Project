import apiClient, { getAdminAccessToken } from './apiClient';

const BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:8080/api';
const ENDPOINT = '/v1/admin/notifications';

/** Khoảng thời gian tự hỏi lại API khi luồng realtime bị mất */
const FALLBACK_POLL_MS = 30000;
const RECONNECT_DELAY_MS = 5000;

const notificationService = {
  /** Danh sách thông báo (mới nhất trước) */
  async list({ type, unreadOnly = false, page = 0, size = 10 } = {}) {
    const params = { page, size };
    if (type && type !== 'all') params.type = type;
    if (unreadOnly) params.unreadOnly = true;
    const res = await apiClient.get(ENDPOINT, { params });
    return res?.data || { content: [], totalElements: 0, totalPages: 0 };
  },

  async getUnreadCount() {
    const res = await apiClient.get(`${ENDPOINT}/unread-count`);
    return res?.data?.unreadCount ?? 0;
  },

  async markRead(id) {
    const res = await apiClient.patch(`${ENDPOINT}/${id}/read`);
    return res?.data?.unreadCount ?? 0;
  },

  async markAllRead() {
    await apiClient.patch(`${ENDPOINT}/read-all`);
    return 0;
  },

  /**
   * Nghe thông báo realtime qua SSE (dùng fetch để gửi kèm header Authorization).
   * Tự kết nối lại khi rớt mạng; trong lúc mất kết nối gọi onFallbackPoll mỗi 30 giây.
   *
   * @param {{ onEvent: (name: string, data: any) => void, onFallbackPoll?: () => void }} handlers
   * @returns {() => void} hàm hủy đăng ký
   */
  subscribe({ onEvent, onFallbackPoll }) {
    let stopped = false;
    let controller = null;
    let reconnectTimer = null;
    let pollTimer = null;

    const startPolling = () => {
      if (pollTimer || !onFallbackPoll) return;
      pollTimer = setInterval(onFallbackPoll, FALLBACK_POLL_MS);
    };
    const stopPolling = () => {
      if (pollTimer) clearInterval(pollTimer);
      pollTimer = null;
    };

    const scheduleReconnect = () => {
      if (stopped) return;
      startPolling();
      reconnectTimer = setTimeout(connect, RECONNECT_DELAY_MS);
    };

    const dispatchBlock = (block) => {
      let eventName = 'message';
      const dataLines = [];
      for (const line of block.split('\n')) {
        if (line.startsWith('event:')) eventName = line.slice(6).trim();
        else if (line.startsWith('data:')) dataLines.push(line.slice(5).replace(/^ /, ''));
      }
      if (!dataLines.length) return; // dòng ping (comment) không có data
      try {
        onEvent(eventName, JSON.parse(dataLines.join('\n')));
      } catch {
        onEvent(eventName, dataLines.join('\n'));
      }
    };

    async function connect() {
      if (stopped) return;
      const token = getAdminAccessToken();
      if (!token) {
        scheduleReconnect();
        return;
      }

      controller = new AbortController();
      try {
        const response = await fetch(`${BASE_URL}${ENDPOINT}/stream`, {
          headers: { Authorization: `Bearer ${token}`, Accept: 'text/event-stream' },
          signal: controller.signal,
        });
        if (!response.ok || !response.body) throw new Error(`SSE HTTP ${response.status}`);

        stopPolling();
        const reader = response.body.getReader();
        const decoder = new TextDecoder();
        let buffer = '';

        while (!stopped) {
          const { value, done } = await reader.read();
          if (done) break;
          buffer += decoder.decode(value, { stream: true }).replace(/\r\n/g, '\n');
          let sep;
          while ((sep = buffer.indexOf('\n\n')) !== -1) {
            dispatchBlock(buffer.slice(0, sep));
            buffer = buffer.slice(sep + 2);
          }
        }
      } catch (err) {
        if (stopped || err?.name === 'AbortError') return;
      }
      scheduleReconnect();
    }

    connect();

    return () => {
      stopped = true;
      if (controller) controller.abort();
      if (reconnectTimer) clearTimeout(reconnectTimer);
      stopPolling();
    };
  },
};

export const NOTIFICATION_TYPES = {
  order: { label: 'Đơn hàng mới' },
  order_cancelled: { label: 'Khách hủy đơn' },
  delivery_issue: { label: 'Sự cố giao hàng' },
  payment: { label: 'Thanh toán' },
  inventory: { label: 'Tồn kho' },
  review: { label: 'Đánh giá thấp' },
  contact: { label: 'Liên hệ' },
};

/** "Vừa xong", "5 phút trước", "3 giờ trước", "Hôm qua", "12/11/2026" */
export function formatRelativeTime(isoString) {
  if (!isoString) return '';
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return '';
  const diffSec = Math.floor((Date.now() - date.getTime()) / 1000);
  if (diffSec < 60) return 'Vừa xong';
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin} phút trước`;
  const diffHour = Math.floor(diffMin / 60);
  if (diffHour < 24) return `${diffHour} giờ trước`;
  const diffDay = Math.floor(diffHour / 24);
  if (diffDay === 1) return 'Hôm qua';
  if (diffDay < 7) return `${diffDay} ngày trước`;
  return date.toLocaleDateString('vi-VN');
}

export default notificationService;
