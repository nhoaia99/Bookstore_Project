import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import notificationService from '../services/notificationService';

const RECENT_LIMIT = 8;
const TOAST_DURATION_MS = 6000;

const AdminNotificationContext = createContext(null);

/**
 * Giữ danh sách thông báo gần đây + số chưa đọc cho cả trang admin,
 * nghe realtime qua SSE và hiện toast khi có thông báo mới.
 */
export function AdminNotificationProvider({ children }) {
  const [recent, setRecent] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [isLoading, setIsLoading] = useState(true);
  const [toasts, setToasts] = useState([]);
  /** Tăng mỗi khi có thay đổi từ server, để trang "Tất cả thông báo" tải lại */
  const [version, setVersion] = useState(0);
  const toastTimers = useRef(new Map());

  const refresh = useCallback(async () => {
    try {
      const [page, count] = await Promise.all([
        notificationService.list({ page: 0, size: RECENT_LIMIT }),
        notificationService.getUnreadCount(),
      ]);
      setRecent(page.content || []);
      setUnreadCount(count);
    } catch {
      // giữ dữ liệu cũ, lần sau thử lại
    } finally {
      setIsLoading(false);
    }
  }, []);

  const dismissToast = useCallback((id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
    const timer = toastTimers.current.get(id);
    if (timer) clearTimeout(timer);
    toastTimers.current.delete(id);
  }, []);

  const pushToast = useCallback((notification) => {
    setToasts((prev) => [notification, ...prev.filter((t) => t.id !== notification.id)].slice(0, 3));
    const timer = setTimeout(() => dismissToast(notification.id), TOAST_DURATION_MS);
    toastTimers.current.set(notification.id, timer);
  }, [dismissToast]);

  useEffect(() => {
    // Lần tải đầu tiên chạy bất đồng bộ (setState nằm trong promise, không chạy đồng bộ trong effect)
    const initial = setTimeout(refresh, 0);
    const timers = toastTimers.current;

    const unsubscribe = notificationService.subscribe({
      onFallbackPoll: refresh,
      onEvent: (name, data) => {
        if (name === 'ready') {
          if (typeof data?.unreadCount === 'number') setUnreadCount(data.unreadCount);
          // vừa kết nối lại: tải lại để không sót thông báo phát sinh lúc mất kết nối
          refresh();
        } else if (name === 'notification' && data?.id) {
          setRecent((prev) => [data, ...prev.filter((n) => n.id !== data.id)].slice(0, RECENT_LIMIT));
          setUnreadCount((c) => c + 1);
          setVersion((v) => v + 1);
          pushToast(data);
        } else if (name === 'read' && data?.id) {
          setRecent((prev) => prev.map((n) => (n.id === data.id ? { ...n, isRead: true } : n)));
          if (typeof data.unreadCount === 'number') setUnreadCount(data.unreadCount);
          setVersion((v) => v + 1);
        } else if (name === 'read_all') {
          setRecent((prev) => prev.map((n) => ({ ...n, isRead: true })));
          setUnreadCount(0);
          setVersion((v) => v + 1);
        }
      },
    });

    return () => {
      clearTimeout(initial);
      unsubscribe();
      timers.forEach((timer) => clearTimeout(timer));
      timers.clear();
    };
  }, [refresh, pushToast]);

  const markRead = useCallback(async (id, { wasUnread = true } = {}) => {
    if (!wasUnread) return;
    setRecent((prev) => prev.map((n) => (n.id === id ? { ...n, isRead: true } : n)));
    setUnreadCount((c) => Math.max(0, c - 1));
    try {
      const count = await notificationService.markRead(id);
      setUnreadCount(count);
      setVersion((v) => v + 1);
    } catch {
      refresh();
    }
  }, [refresh]);

  const markAllRead = useCallback(async () => {
    setRecent((prev) => prev.map((n) => ({ ...n, isRead: true })));
    setUnreadCount(0);
    try {
      await notificationService.markAllRead();
      setVersion((v) => v + 1);
    } catch {
      refresh();
    }
  }, [refresh]);

  const value = useMemo(() => ({
    recent, unreadCount, isLoading, toasts, version,
    refresh, markRead, markAllRead, dismissToast,
  }), [recent, unreadCount, isLoading, toasts, version, refresh, markRead, markAllRead, dismissToast]);

  return (
    <AdminNotificationContext.Provider value={value}>
      {children}
    </AdminNotificationContext.Provider>
  );
}

// eslint-disable-next-line react-refresh/only-export-components
export function useAdminNotifications() {
  const ctx = useContext(AdminNotificationContext);
  if (!ctx) throw new Error('useAdminNotifications phải dùng bên trong AdminNotificationProvider');
  return ctx;
}
