import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Bell, Check, ChevronLeft, ChevronRight, RefreshCw } from 'lucide-react';
import notificationService, { NOTIFICATION_TYPES, formatRelativeTime } from '../../services/notificationService';
import { useAdminNotifications } from '../../context/AdminNotificationContext';
import NotificationIcon from '../../components/common/NotificationIcon';

const PAGE_SIZE = 15;
const TYPE_TABS = [{ key: 'all', label: 'Tất cả' }, ...Object.entries(NOTIFICATION_TYPES).map(([key, v]) => ({ key, label: v.label }))];

export default function NotificationListPage() {
  const navigate = useNavigate();
  const { unreadCount, version, markRead, markAllRead } = useAdminNotifications();

  const [type, setType] = useState('all');
  const [unreadOnly, setUnreadOnly] = useState(false);
  const [page, setPage] = useState(0);
  const [data, setData] = useState({ content: [], totalElements: 0, totalPages: 0 });
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setIsLoading(true);
    try {
      const result = await notificationService.list({ type, unreadOnly, page, size: PAGE_SIZE });
      setData(result);
      setError('');
    } catch (err) {
      setError(err?.message || 'Không tải được danh sách thông báo.');
    } finally {
      setIsLoading(false);
    }
  }, [type, unreadOnly, page]);

  // Tải lại khi đổi bộ lọc / trang, hoặc khi có thông báo mới / đã đọc từ nơi khác (version)
  useEffect(() => {
    const timer = setTimeout(load, 0);
    return () => clearTimeout(timer);
  }, [load, version]);

  const changeFilter = (nextType, nextUnreadOnly) => {
    setType(nextType);
    setUnreadOnly(nextUnreadOnly);
    setPage(0);
  };

  const openItem = (item) => {
    markRead(item.id, { wasUnread: !item.isRead });
    if (item.link) navigate(item.link);
  };

  const items = data.content || [];

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight">Thông Báo Hệ Thống</h1>
          <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
            {unreadCount > 0 ? `${unreadCount} thông báo chưa đọc` : 'Bạn đã xem hết thông báo'}
          </p>
        </div>
        <div className="flex items-center gap-2 self-start sm:self-auto">
          <button
            type="button"
            onClick={load}
            className="flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs font-bold text-slate-600 hover:text-slate-900 hover:border-slate-300 cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin' : ''}`} />
            <span>Tải lại</span>
          </button>
          <button
            type="button"
            onClick={markAllRead}
            disabled={unreadCount === 0}
            className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-sky-600 text-xs font-bold text-white hover:bg-sky-700 disabled:bg-slate-200 disabled:text-slate-400 disabled:cursor-not-allowed cursor-pointer"
          >
            <Check className="w-3.5 h-3.5" />
            <span>Đánh dấu tất cả đã đọc</span>
          </button>
        </div>
      </div>

      {/* Bộ lọc */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="flex gap-1.5 overflow-x-auto pb-1 -mx-1 px-1">
          {TYPE_TABS.map((tab) => (
            <button
              key={tab.key}
              type="button"
              onClick={() => changeFilter(tab.key, unreadOnly)}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap border transition-colors cursor-pointer ${
                type === tab.key
                  ? 'bg-slate-900 text-white border-slate-900'
                  : 'bg-white text-slate-600 border-slate-200 hover:border-slate-300'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
        <label className="flex items-center gap-2 text-xs font-semibold text-slate-600 cursor-pointer select-none">
          <input
            type="checkbox"
            checked={unreadOnly}
            onChange={(e) => changeFilter(type, e.target.checked)}
            className="w-4 h-4 rounded accent-sky-600"
          />
          Chỉ hiện chưa đọc
        </label>
      </div>

      {/* Danh sách */}
      <div className="rounded-2xl bg-white border border-slate-200/80 shadow-2xs overflow-hidden">
        {error ? (
          <div className="p-8 text-center text-xs text-rose-600">{error}</div>
        ) : isLoading && items.length === 0 ? (
          <div className="p-8 text-center text-xs text-slate-400">Đang tải thông báo...</div>
        ) : items.length === 0 ? (
          <div className="p-12 flex flex-col items-center gap-2 text-center">
            <div className="p-3 rounded-full bg-slate-100">
              <Bell className="w-6 h-6 text-slate-400" />
            </div>
            <p className="text-sm font-bold text-slate-700">Không có thông báo nào</p>
            <p className="text-xs text-slate-400">Thử đổi bộ lọc hoặc quay lại sau nhé.</p>
          </div>
        ) : (
          <ul className="divide-y divide-slate-100">
            {items.map((item) => (
              <li key={item.id}>
                <button
                  type="button"
                  onClick={() => openItem(item)}
                  className={`w-full text-left px-4 sm:px-5 py-4 flex items-start gap-3.5 hover:bg-slate-50 transition-colors cursor-pointer ${
                    !item.isRead ? 'bg-sky-50/40' : ''
                  }`}
                >
                  <NotificationIcon type={item.type} size="lg" />
                  <div className="flex-1 min-w-0">
                    <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-0.5 sm:gap-3">
                      <p className={`text-sm truncate ${item.isRead ? 'font-semibold text-slate-600' : 'font-bold text-slate-900'}`}>
                        {item.title}
                      </p>
                      <span
                        className="text-[11px] text-slate-400 whitespace-nowrap"
                        title={item.createdAt ? new Date(item.createdAt).toLocaleString('vi-VN') : ''}
                      >
                        {formatRelativeTime(item.createdAt)}
                      </span>
                    </div>
                    <p className="text-xs text-slate-600 mt-1 leading-relaxed">{item.message}</p>
                    <span className="inline-block mt-1.5 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                      {NOTIFICATION_TYPES[item.type]?.label || 'Hệ thống'}
                    </span>
                  </div>
                  {!item.isRead && <span className="mt-2 w-2 h-2 rounded-full bg-sky-500 flex-shrink-0" />}
                </button>
              </li>
            ))}
          </ul>
        )}

        {/* Phân trang */}
        {data.totalPages > 1 && (
          <div className="px-4 sm:px-5 py-3 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
            <span>
              Trang {page + 1} / {data.totalPages} · {data.totalElements} thông báo
            </span>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setPage((p) => Math.max(0, p - 1))}
                disabled={page === 0}
                className="p-1.5 rounded-lg border border-slate-200 hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
                aria-label="Trang trước"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => setPage((p) => Math.min(data.totalPages - 1, p + 1))}
                disabled={page >= data.totalPages - 1}
                className="p-1.5 rounded-lg border border-slate-200 hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
                aria-label="Trang sau"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
