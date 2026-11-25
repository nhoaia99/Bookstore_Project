import { useState, useRef, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Bell, Check, ChevronRight, X } from 'lucide-react';
import { useAdminNotifications } from '../../context/AdminNotificationContext';
import { formatRelativeTime } from '../../services/notificationService';
import NotificationIcon from './NotificationIcon';

export default function NotificationDropdown() {
  const [isOpen, setIsOpen] = useState(false);
  const dropdownRef = useRef(null);
  const navigate = useNavigate();
  const { recent, unreadCount, isLoading, toasts, markRead, markAllRead, dismissToast } = useAdminNotifications();

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const openNotification = (item) => {
    markRead(item.id, { wasUnread: !item.isRead });
    setIsOpen(false);
    if (item.link) navigate(item.link);
  };

  const badgeText = unreadCount > 99 ? '99+' : unreadCount;

  return (
    <div className="relative" ref={dropdownRef}>
      {/* Nút Chuông */}
      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        className="relative p-2 rounded-xl text-slate-600 hover:text-slate-900 hover:bg-slate-100 transition-colors cursor-pointer"
        title="Thông báo hệ thống"
        aria-label={`Thông báo, ${unreadCount} chưa đọc`}
      >
        <Bell className="w-5 h-5" />
        {unreadCount > 0 && (
          <span className="absolute top-1 right-1 flex h-4 min-w-4 px-1 items-center justify-center rounded-full bg-rose-500 text-[10px] font-bold text-white shadow-sm">
            {badgeText}
          </span>
        )}
      </button>

      {/* Dropdown Menu */}
      {isOpen && (
        <div className="absolute right-0 mt-2 w-80 sm:w-96 rounded-2xl bg-white shadow-2xl border border-slate-200 z-50 overflow-hidden animate-in fade-in">
          {/* Header */}
          <div className="px-4 py-3 border-b border-slate-100 flex items-center justify-between bg-slate-50/50">
            <div>
              <h4 className="text-xs font-bold text-slate-800">Thông Báo Hệ Thống</h4>
              <p className="text-[11px] text-slate-400">
                {unreadCount > 0 ? `Bạn có ${unreadCount} thông báo chưa đọc` : 'Bạn đã xem hết thông báo'}
              </p>
            </div>
            {unreadCount > 0 && (
              <button
                type="button"
                onClick={markAllRead}
                className="text-[11px] font-bold text-sky-600 hover:text-sky-700 flex items-center gap-1 cursor-pointer"
              >
                <Check className="w-3.5 h-3.5" />
                <span>Đọc tất cả</span>
              </button>
            )}
          </div>

          {/* Danh sách thông báo */}
          <div className="max-h-96 overflow-y-auto divide-y divide-slate-100">
            {isLoading && recent.length === 0 ? (
              <div className="p-6 text-center text-[11px] text-slate-400">Đang tải thông báo...</div>
            ) : recent.length === 0 ? (
              <div className="p-8 flex flex-col items-center gap-2 text-center">
                <div className="p-3 rounded-full bg-slate-100">
                  <Bell className="w-5 h-5 text-slate-400" />
                </div>
                <p className="text-xs font-semibold text-slate-600">Chưa có thông báo nào</p>
                <p className="text-[11px] text-slate-400">Đơn hàng mới, sự cố giao hàng, tồn kho thấp… sẽ hiện ở đây.</p>
              </div>
            ) : (
              recent.map((item) => (
                <button
                  type="button"
                  key={item.id}
                  className={`w-full text-left p-3.5 flex items-start gap-3 hover:bg-slate-50 transition-colors cursor-pointer ${
                    !item.isRead ? 'bg-sky-50/40' : ''
                  }`}
                  onClick={() => openNotification(item)}
                >
                  <NotificationIcon type={item.type} />
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between gap-2">
                      <p className={`text-xs truncate ${item.isRead ? 'font-semibold text-slate-600' : 'font-bold text-slate-800'}`}>
                        {item.title}
                      </p>
                      <span className="text-[10px] text-slate-400 whitespace-nowrap">{formatRelativeTime(item.createdAt)}</span>
                    </div>
                    <p className="text-[11px] text-slate-600 line-clamp-2 mt-0.5 leading-relaxed">{item.message}</p>
                  </div>
                  {!item.isRead && <span className="mt-1.5 w-2 h-2 rounded-full bg-sky-500 flex-shrink-0" />}
                </button>
              ))
            )}
          </div>

          {/* Footer */}
          <button
            type="button"
            onClick={() => {
              setIsOpen(false);
              navigate('/admin/notifications');
            }}
            className="w-full p-2.5 flex items-center justify-center gap-1 border-t border-slate-100 bg-slate-50/50 text-[11px] font-bold text-sky-600 hover:text-sky-700 hover:bg-slate-100/60 cursor-pointer"
          >
            <span>Xem tất cả thông báo</span>
            <ChevronRight className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Toast khi có thông báo mới (realtime) */}
      {toasts.length > 0 && !isOpen && (
        <div className="fixed top-20 right-4 sm:right-6 z-[60] flex flex-col gap-2 w-[calc(100vw-2rem)] sm:w-80">
          {toasts.map((t) => (
            <div
              key={t.id}
              className="flex items-start gap-3 p-3 rounded-2xl bg-white border border-slate-200 shadow-xl animate-in slide-in-from-right-2 fade-in"
            >
              <button type="button" onClick={() => { dismissToast(t.id); openNotification(t); }} className="flex items-start gap-3 flex-1 min-w-0 text-left cursor-pointer">
                <NotificationIcon type={t.type} />
                <div className="flex-1 min-w-0">
                  <p className="text-xs font-bold text-slate-800 truncate">{t.title}</p>
                  <p className="text-[11px] text-slate-600 line-clamp-2 mt-0.5 leading-relaxed">{t.message}</p>
                </div>
              </button>
              <button
                type="button"
                onClick={() => dismissToast(t.id)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 cursor-pointer"
                aria-label="Đóng thông báo"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
