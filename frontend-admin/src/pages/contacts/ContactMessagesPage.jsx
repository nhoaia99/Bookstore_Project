import { useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  ArrowLeft,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Copy,
  Inbox,
  Mail,
  MailOpen,
  Phone,
  RefreshCw,
  Search,
  Send,
  StickyNote,
  UserCheck,
} from 'lucide-react';
import contactAdminService, { CONTACT_STATUSES } from '../../services/contactAdminService';
import { formatRelativeTime } from '../../services/notificationService';
import { useAdminNotifications } from '../../context/AdminNotificationContext';
import { usePopup } from '../../context/PopupContext';

const PAGE_SIZE = 15;

/** Câu mở đầu dùng nhanh khi trả lời email */
const QUICK_REPLIES = [
  'Cảm ơn bạn đã liên hệ BookStore. Shop đã nhận được thông tin và sẽ phản hồi sớm nhất ạ.',
  'Bạn vui lòng gửi giúp shop mã đơn hàng để shop kiểm tra nhé.',
  'Shop xin lỗi vì sự bất tiện này. Shop sẽ hỗ trợ bạn đổi sách trong thời gian sớm nhất.',
];

const STATUS_HINTS = {
  new: { text: 'Tin mới, chưa có ai xử lý. Trả lời hoặc ghi chú bên dưới để tiếp nhận.', className: 'bg-sky-50/80 text-sky-800 border-sky-100' },
  processing: { text: 'Tin đang được xử lý. Xong việc thì chuyển sang "Đã xong".', className: 'bg-amber-50 text-amber-800 border-amber-200' },
  resolved: { text: 'Tin đã xử lý xong.', className: 'bg-emerald-50/80 text-emerald-800 border-emerald-100' },
};

const formatDateTime = (iso) => (iso ? new Date(iso).toLocaleString('vi-VN') : '');

/** Nội dung email trả lời: trích lại tin nhắn của khách */
const quoteOriginal = (m) =>
  `\n\n--\nVào ${formatDateTime(m.createdAt)}, ${m.fullName} đã viết:\n` +
  m.message
    .split('\n')
    .map((line) => `> ${line}`)
    .join('\n');

function StatusBadge({ status }) {
  const s = CONTACT_STATUSES[status] || CONTACT_STATUSES.new;
  return (
    <span className={`inline-flex px-2 py-0.5 rounded-full border text-[10px] font-bold whitespace-nowrap ${s.className}`}>
      {s.label}
    </span>
  );
}

export default function ContactMessagesPage() {
  const { toast } = usePopup();
  const { version } = useAdminNotifications();
  const [searchParams, setSearchParams] = useSearchParams();
  const selectedId = Number(searchParams.get('id')) || null;

  const [summary, setSummary] = useState({ counts: {}, topics: {}, mailConfigured: false });
  const [status, setStatus] = useState('all');
  const [topic, setTopic] = useState('all');
  const [keywordInput, setKeywordInput] = useState('');
  const [keyword, setKeyword] = useState('');
  const [page, setPage] = useState(0);
  const [data, setData] = useState({ content: [], totalElements: 0, totalPages: 0 });
  const [isLoading, setIsLoading] = useState(true);
  const [listError, setListError] = useState('');

  const [detail, setDetail] = useState(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [detailError, setDetailError] = useState('');
  const [note, setNote] = useState('');
  const [savingNote, setSavingNote] = useState(false);
  const [reply, setReply] = useState({ subject: '', body: '', markResolved: true });
  const [sendingReply, setSendingReply] = useState(false);
  const [replyError, setReplyError] = useState('');
  const [composer, setComposer] = useState('reply'); // reply | note

  // ----- Tải danh sách + thống kê -----
  const loadList = useCallback(async () => {
    setIsLoading(true);
    try {
      const [list, sum] = await Promise.all([
        contactAdminService.list({ status, topic, q: keyword, page, size: PAGE_SIZE }),
        contactAdminService.getSummary(),
      ]);
      setData(list);
      setSummary(sum);
      setListError('');
    } catch (err) {
      setListError(err?.message || 'Không tải được danh sách liên hệ.');
    } finally {
      setIsLoading(false);
    }
  }, [status, topic, keyword, page]);

  // version tăng khi có thông báo mới (vd. khách vừa gửi liên hệ) → tải lại danh sách
  useEffect(() => {
    const timer = setTimeout(loadList, 0);
    return () => clearTimeout(timer);
  }, [loadList, version]);

  // ----- Tải chi tiết tin đang chọn -----
  const applyDetail = useCallback((d) => {
    setDetail(d);
    setNote(d?.message?.adminNote || '');
    setReply({ subject: d ? `Re: [BookStore] ${d.message.topicLabel}` : '', body: '', markResolved: true });
    setReplyError('');
  }, []);

  useEffect(() => {
    if (!selectedId) return undefined;
    let cancelled = false;
    const timer = setTimeout(async () => {
      setDetailLoading(true);
      setDetailError('');
      try {
        const d = await contactAdminService.getDetail(selectedId);
        if (!cancelled) applyDetail(d);
      } catch (err) {
        if (!cancelled) {
          setDetail(null);
          setDetailError(err?.message || 'Không tải được tin nhắn.');
        }
      } finally {
        if (!cancelled) setDetailLoading(false);
      }
    }, 0);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [selectedId, applyDetail]);

  const selectMessage = (id) => {
    const next = new URLSearchParams(searchParams);
    if (id) next.set('id', String(id));
    else next.delete('id');
    setSearchParams(next);
  };

  const changeFilter = (setter) => (value) => {
    setter(value);
    setPage(0);
  };

  const submitSearch = (e) => {
    e.preventDefault();
    setKeyword(keywordInput);
    setPage(0);
  };

  // ----- Thao tác trên tin -----
  // Bỏ qua dữ liệu của tin cũ trong lúc tin mới chọn đang tải, để không trả lời nhầm khách
  const message = detail?.message?.id === selectedId ? detail.message : null;

  const updateLocalMessage = (updated) => {
    setDetail((prev) => (prev?.message?.id === updated.id ? { ...prev, message: updated } : prev));
    setData((prev) => ({ ...prev, content: prev.content.map((m) => (m.id === updated.id ? updated : m)) }));
  };

  const changeStatus = async (nextStatus) => {
    if (!message || message.status === nextStatus) return;
    try {
      const updated = await contactAdminService.updateStatus(message.id, nextStatus);
      updateLocalMessage(updated);
      loadList();
      toast(`Đã chuyển sang "${CONTACT_STATUSES[nextStatus].label}"`);
    } catch (err) {
      toast(err?.message || 'Không cập nhật được trạng thái', 'error');
    }
  };

  const saveNote = async () => {
    if (!message) return;
    setSavingNote(true);
    try {
      const updated = await contactAdminService.updateNote(message.id, note);
      updateLocalMessage(updated);
      if (updated.status !== message.status) loadList();
      toast('Đã lưu ghi chú');
    } catch (err) {
      toast(err?.message || 'Không lưu được ghi chú', 'error');
    } finally {
      setSavingNote(false);
    }
  };

  const sendReply = async (e) => {
    e.preventDefault();
    if (!message) return;
    if (reply.body.trim().length < 2) {
      setReplyError('Vui lòng nhập nội dung trả lời.');
      return;
    }
    setSendingReply(true);
    setReplyError('');
    try {
      const d = await contactAdminService.sendReply(message.id, reply);
      // Chỉ xóa ô soạn email, giữ nguyên ghi chú đang gõ dở
      setDetail((prev) => (prev?.message?.id === d.message.id ? d : prev));
      setReply((prev) => ({ ...prev, body: '' }));
      updateLocalMessage(d.message);
      loadList();
      toast(`Đã gửi email tới ${message.email}`);
    } catch (err) {
      setReplyError(err?.message || 'Không gửi được email.');
    } finally {
      setSendingReply(false);
    }
  };

  const copyEmail = async () => {
    if (!message) return;
    try {
      await navigator.clipboard.writeText(message.email);
      toast('Đã sao chép email khách');
    } catch {
      toast(message.email, 'warning', 5000);
    }
  };

  const mailtoHref = message
    ? `mailto:${message.email}?subject=${encodeURIComponent(`Re: [BookStore] ${message.topicLabel}`)}&body=${encodeURIComponent(
        `Chào ${message.fullName},\n\n${quoteOriginal(message)}`
      )}`
    : '#';

  const counts = summary.counts || {};
  const totalCount = Object.values(counts).reduce((a, b) => a + (b || 0), 0);
  const statusTabs = [
    { key: 'all', label: 'Tất cả', count: totalCount },
    ...Object.entries(CONTACT_STATUSES).map(([key, v]) => ({ key, label: v.label, count: counts[key] || 0 })),
  ];
  const items = data.content || [];
  const isFiltered = status !== 'all' || topic !== 'all' || keyword.trim() !== '';
  const clearFilters = () => {
    setStatus('all');
    setTopic('all');
    setKeyword('');
    setKeywordInput('');
    setPage(0);
  };

  const hint = message ? STATUS_HINTS[message.status] || STATUS_HINTS.new : null;

  return (
    <div className="space-y-5">
      {/* HEADER BAR */}
      <div className="bg-white rounded-2xl border border-slate-200/90 p-5 shadow-xs flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div className="flex items-center gap-2.5">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-indigo-600 to-sky-500 text-white flex items-center justify-center shadow-sm shrink-0">
            <Inbox className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-xl font-bold text-slate-900">Liên Hệ Khách Hàng</h1>
            <p className="text-xs text-slate-500 mt-0.5">
              Xem, ghi chú và trả lời tin nhắn khách gửi từ trang "Liên hệ & Góp ý".
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="flex flex-wrap items-center gap-2 bg-slate-50 border border-slate-200/80 rounded-xl px-3 py-2 text-xs">
            <span className="text-slate-500">Tổng:</span>
            <span className="font-bold text-slate-800">{totalCount}</span>
            <span className="text-slate-300">|</span>
            <span className="text-sky-600 font-semibold">Mới: {counts.new || 0}</span>
            <span className="text-slate-300">|</span>
            <span className="text-amber-600 font-semibold">Đang xử lý: {counts.processing || 0}</span>
            <span className="text-slate-300">|</span>
            <span className="text-emerald-600 font-semibold">Đã xong: {counts.resolved || 0}</span>
          </div>
          <div
            className={`flex items-center gap-2 border rounded-xl px-3 py-2 text-xs font-medium ${
              summary.mailConfigured
                ? 'bg-emerald-50 border-emerald-200 text-emerald-700'
                : 'bg-amber-50 border-amber-200 text-amber-700'
            }`}
          >
            <Mail className="w-4 h-4" />
            {summary.mailConfigured ? 'Đã cấu hình email' : 'Chưa cấu hình email'}
          </div>
          <button
            type="button"
            onClick={loadList}
            className="p-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-600 transition-colors cursor-pointer"
            title="Làm mới danh sách"
            aria-label="Làm mới danh sách"
          >
            <RefreshCw className={`w-4 h-4 ${isLoading ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </div>

      {/* MAIN 2-COLUMN WORKSPACE */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 lg:h-[calc(100vh-220px)] lg:min-h-[560px]">
        {/* CỘT TRÁI: DANH SÁCH TIN */}
        <div
          className={`lg:col-span-4 bg-white rounded-2xl border border-slate-200/90 shadow-xs flex-col overflow-hidden min-h-[420px] lg:min-h-0 ${
            selectedId ? 'hidden lg:flex' : 'flex'
          }`}
        >
          <div className="p-3.5 border-b border-slate-100 space-y-2.5">
            <form onSubmit={submitSearch} className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={keywordInput}
                onChange={(e) => setKeywordInput(e.target.value)}
                placeholder="Tìm tên, email, SĐT, nội dung (Enter)..."
                className="w-full pl-9 pr-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:border-sky-500 outline-none"
              />
            </form>
            <select
              value={topic}
              onChange={(e) => changeFilter(setTopic)(e.target.value)}
              aria-label="Lọc theo chủ đề"
              className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:border-sky-500 outline-none cursor-pointer"
            >
              <option value="all">Tất cả chủ đề</option>
              {Object.entries(summary.topics || {}).map(([value, label]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </select>
            <div className="grid grid-cols-4 gap-1 bg-slate-100 p-1 rounded-xl text-[11px] font-semibold">
              {statusTabs.map((tab) => (
                <button
                  key={tab.key}
                  type="button"
                  onClick={() => changeFilter(setStatus)(tab.key)}
                  title={`${tab.label} (${tab.count})`}
                  className={`py-1.5 px-1 rounded-lg transition-all cursor-pointer truncate ${
                    status === tab.key ? 'bg-white text-sky-600 shadow-xs' : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {tab.key === 'processing' ? 'Xử lý' : tab.key === 'resolved' ? 'Xong' : tab.label} ({tab.count})
                </button>
              ))}
            </div>
          </div>

          <div className="flex-1 overflow-y-auto divide-y divide-slate-100">
            {listError ? (
              <div className="p-8 text-center text-xs text-rose-600">{listError}</div>
            ) : isLoading && items.length === 0 ? (
              <div className="p-8 text-center text-xs text-slate-400">Đang tải danh sách tin nhắn...</div>
            ) : items.length === 0 ? (
              <div className="p-8 text-center space-y-2">
                <Inbox className="w-10 h-10 text-slate-300 mx-auto" />
                <p className="text-sm font-semibold text-slate-600">
                  {isFiltered ? 'Không có tin nhắn phù hợp' : 'Chưa có tin nhắn nào'}
                </p>
                <p className="text-xs text-slate-400 leading-relaxed">
                  {isFiltered
                    ? 'Thử đổi trạng thái, chủ đề hoặc từ khóa tìm kiếm.'
                    : 'Khi khách gửi tin từ trang Liên hệ & Góp ý, tin nhắn sẽ hiển thị tại đây và chuông sẽ báo ngay.'}
                </p>
                {isFiltered && (
                  <button
                    type="button"
                    onClick={clearFilters}
                    className="px-3 py-1.5 rounded-xl border border-slate-200 text-xs font-bold text-slate-600 hover:text-sky-700 hover:border-sky-300 cursor-pointer"
                  >
                    Xóa bộ lọc
                  </button>
                )}
              </div>
            ) : (
              items.map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => selectMessage(m.id)}
                  className={`w-full text-left p-3.5 transition-colors cursor-pointer hover:bg-slate-50 ${
                    m.id === selectedId ? 'bg-sky-50/80 border-l-4 border-l-sky-600' : ''
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="text-sm font-bold text-slate-800 truncate">{m.fullName}</p>
                      <p className="text-[11px] text-slate-400 truncate">{m.email}</p>
                    </div>
                    <StatusBadge status={m.status} />
                  </div>
                  <p className="text-xs text-slate-600 line-clamp-1 mt-2">{m.message}</p>
                  <div className="flex items-center justify-between gap-2 mt-2.5 text-[11px] text-slate-400">
                    <span className="truncate text-indigo-600 font-medium bg-indigo-50 px-2 py-0.5 rounded-md">{m.topicLabel}</span>
                    <span className="whitespace-nowrap">{formatRelativeTime(m.createdAt)}</span>
                  </div>
                </button>
              ))
            )}
          </div>

          {data.totalPages > 1 && (
            <div className="px-3.5 py-2.5 border-t border-slate-100 flex items-center justify-between text-[11px] text-slate-500">
              <span>
                Trang {page + 1}/{data.totalPages} · {data.totalElements} tin
              </span>
              <div className="flex gap-1.5">
                <button
                  type="button"
                  onClick={() => setPage((n) => Math.max(0, n - 1))}
                  disabled={page === 0}
                  className="p-1 rounded-lg border border-slate-200 hover:bg-slate-50 disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
                  aria-label="Trang trước"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setPage((n) => Math.min(data.totalPages - 1, n + 1))}
                  disabled={page >= data.totalPages - 1}
                  className="p-1 rounded-lg border border-slate-200 hover:bg-slate-50 disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
                  aria-label="Trang sau"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          )}
        </div>

        {/* CỘT PHẢI: NỘI DUNG & XỬ LÝ */}
        <div
          className={`lg:col-span-8 bg-white rounded-2xl border border-slate-200/90 shadow-xs flex-col overflow-hidden min-h-[420px] lg:min-h-0 ${
            selectedId ? 'flex' : 'hidden lg:flex'
          }`}
        >
          {!selectedId ? (
            <div className="flex-1 flex flex-col items-center justify-center p-8 text-center">
              <div className="w-16 h-16 rounded-2xl bg-indigo-50 text-indigo-600 flex items-center justify-center mb-3">
                <MailOpen className="w-8 h-8" />
              </div>
              <h3 className="text-base font-bold text-slate-800">Chọn một tin nhắn để xem và xử lý</h3>
              <p className="text-xs text-slate-500 max-w-md mt-1 leading-relaxed">
                Bấm vào tin nhắn bên trái để đọc nội dung, ghi chú xử lý nội bộ, đổi trạng thái hoặc trả lời khách qua email.
              </p>
            </div>
          ) : !message ? (
            <div className="flex-1 flex flex-col items-center justify-center gap-3 p-8 text-center text-xs">
              {detailError && !detailLoading ? (
                <>
                  <p className="text-rose-600">{detailError}</p>
                  <button
                    type="button"
                    onClick={() => selectMessage(null)}
                    className="px-3 py-1.5 rounded-xl border border-slate-200 font-bold text-slate-600 hover:border-sky-300 cursor-pointer"
                  >
                    Về danh sách
                  </button>
                </>
              ) : (
                <p className="text-slate-400">Đang tải tin nhắn...</p>
              )}
            </div>
          ) : (
            <>
              {/* Header tin đang chọn */}
              <div className="px-5 py-3.5 border-b border-slate-100 flex flex-wrap items-center justify-between gap-3 bg-slate-50/60">
                <div className="flex items-center gap-3 min-w-0">
                  <button
                    type="button"
                    onClick={() => selectMessage(null)}
                    className="lg:hidden p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 cursor-pointer"
                    aria-label="Về danh sách"
                  >
                    <ArrowLeft className="w-4 h-4" />
                  </button>
                  <div className="w-10 h-10 rounded-full bg-gradient-to-br from-sky-500 to-indigo-600 text-white font-bold text-sm flex items-center justify-center shrink-0">
                    {message.fullName.charAt(0).toUpperCase()}
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <h2 className="text-sm font-bold text-slate-900 truncate">{message.fullName}</h2>
                      <StatusBadge status={message.status} />
                    </div>
                    <p className="text-[11px] text-slate-500 mt-0.5 break-words">
                      {message.email} • {message.phone} • {message.userId ? 'Có tài khoản' : 'Khách vãng lai'}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <a
                    href={mailtoHref}
                    title="Trả lời bằng hộp thư của bạn"
                    aria-label="Mở hộp thư"
                    className="p-2 rounded-xl border border-slate-200 bg-white hover:bg-sky-50 hover:text-sky-600 text-slate-600 transition-colors"
                  >
                    <Mail className="w-4 h-4" />
                  </a>
                  <button
                    type="button"
                    onClick={copyEmail}
                    title="Sao chép email"
                    aria-label="Sao chép email"
                    className="p-2 rounded-xl border border-slate-200 bg-white hover:bg-sky-50 hover:text-sky-600 text-slate-600 transition-colors cursor-pointer"
                  >
                    <Copy className="w-4 h-4" />
                  </button>
                  <a
                    href={`tel:${message.phone}`}
                    title={`Gọi ${message.phone}`}
                    aria-label={`Gọi ${message.phone}`}
                    className="p-2 rounded-xl border border-slate-200 bg-white hover:bg-emerald-50 hover:text-emerald-600 text-slate-600 transition-colors"
                  >
                    <Phone className="w-4 h-4" />
                  </a>
                </div>
              </div>

              {/* Thanh trạng thái */}
              <div className={`px-5 py-2 text-xs flex flex-wrap items-center justify-between gap-2 border-b ${hint.className}`}>
                <span className="flex items-center gap-1.5 font-medium">
                  <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                  {hint.text}
                </span>
                <div className="flex gap-1 bg-white/70 p-1 rounded-xl">
                  {Object.entries(CONTACT_STATUSES).map(([key, v]) => (
                    <button
                      key={key}
                      type="button"
                      onClick={() => changeStatus(key)}
                      aria-pressed={message.status === key}
                      className={`px-2.5 py-1 rounded-lg border text-[11px] font-bold transition-all cursor-pointer ${
                        message.status === key ? v.className : 'border-transparent text-slate-500 hover:text-slate-800'
                      }`}
                    >
                      {v.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Hội thoại: tin của khách, ghi chú nội bộ, email đã gửi */}
              <div className="flex-1 p-5 overflow-y-auto space-y-4 bg-slate-50/50">
                <div className="flex justify-center">
                  <span className="text-[11px] bg-slate-200/80 text-slate-600 px-3 py-1 rounded-full">
                    Chủ đề: {message.topicLabel}
                  </span>
                </div>

                <div className="flex flex-col max-w-[80%] mr-auto items-start">
                  <div className="flex items-center gap-1.5 mb-1 px-1">
                    <span className="text-[11px] font-bold text-slate-700">👤 {message.fullName}</span>
                    <span className="text-[10px] text-slate-400">{formatDateTime(message.createdAt)}</span>
                  </div>
                  <div className="px-4 py-2.5 rounded-2xl rounded-tl-none text-sm leading-relaxed whitespace-pre-line break-words max-w-full shadow-xs bg-white border border-slate-200 text-slate-800">
                    {message.message}
                  </div>
                </div>

                {(detail.replies || []).map((r) => (
                  <div key={r.id} className="flex flex-col max-w-[80%] ml-auto items-end">
                    <div className="flex flex-wrap items-center justify-end gap-1.5 mb-1 px-1">
                      <span className="text-[11px] font-bold text-emerald-700 flex items-center gap-1">
                        <UserCheck className="w-3.5 h-3.5" /> {r.sentBy}
                      </span>
                      <span className="text-[10px] text-slate-400">Email • {formatDateTime(r.sentAt)}</span>
                    </div>
                    <div className="px-4 py-2.5 rounded-2xl rounded-tr-none text-sm leading-relaxed break-words max-w-full shadow-xs bg-emerald-600 text-white">
                      <p className="text-[11px] font-semibold text-emerald-100 mb-1">{r.subject}</p>
                      <p className="whitespace-pre-line">{r.body}</p>
                    </div>
                  </div>
                ))}

                {message.adminNote && (
                  <div className="max-w-[80%] mx-auto px-4 py-2.5 rounded-2xl bg-amber-50 border border-amber-200 text-xs text-amber-900">
                    <p className="flex items-center gap-1.5 font-bold mb-1">
                      <StickyNote className="w-3.5 h-3.5" /> Ghi chú nội bộ
                    </p>
                    <p className="whitespace-pre-line break-words leading-relaxed">{message.adminNote}</p>
                    <p className="text-[10px] text-amber-700/80 mt-1.5">
                      {message.noteUpdatedBy} • {formatDateTime(message.noteUpdatedAt)}
                    </p>
                  </div>
                )}
              </div>

              {/* Khung soạn: trả lời email / ghi chú */}
              <div className="p-3.5 bg-white border-t border-slate-100 space-y-2.5">
                <div className="inline-flex gap-1 bg-slate-100 p-1 rounded-xl text-[11px] font-semibold">
                  {[
                    { key: 'reply', label: 'Trả lời email', Icon: Mail },
                    { key: 'note', label: 'Ghi chú nội bộ', Icon: StickyNote },
                  ].map(({ key, label, Icon }) => (
                    <button
                      key={key}
                      type="button"
                      onClick={() => setComposer(key)}
                      className={`px-3 py-1.5 rounded-lg flex items-center gap-1.5 transition-all cursor-pointer ${
                        composer === key ? 'bg-white text-sky-600 shadow-xs' : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      <Icon className="w-3.5 h-3.5" /> {label}
                    </button>
                  ))}
                </div>

                {composer === 'note' ? (
                  <>
                    <textarea
                      rows={2}
                      value={note}
                      onChange={(e) => setNote(e.target.value)}
                      aria-label="Ghi chú nội bộ"
                      placeholder="Ví dụ: Đã gọi khách, hẹn đổi sách... (khách không thấy)"
                      className="w-full bg-amber-50/40 border border-slate-200 focus:bg-white focus:border-amber-400 rounded-xl px-4 py-2.5 text-sm outline-none transition-all resize-none"
                    />
                    <div className="flex">
                      <button
                        type="button"
                        onClick={saveNote}
                        disabled={savingNote || note.trim() === (message.adminNote || '').trim()}
                        className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-600 disabled:opacity-40 disabled:cursor-not-allowed text-white text-sm font-semibold shadow-sm transition-all cursor-pointer"
                      >
                        <StickyNote className="w-4 h-4" />
                        {savingNote ? 'Đang lưu...' : 'Lưu ghi chú'}
                      </button>
                    </div>
                  </>
                ) : !summary.mailConfigured ? (
                  <p className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-800 leading-relaxed">
                    Chưa cấu hình email gửi đi. Điền Gmail và mật khẩu ứng dụng vào <code>backend/secrets.yml</code> rồi khởi động
                    lại backend, hoặc bấm biểu tượng thư ở góc trên để trả lời bằng hộp thư của bạn.
                  </p>
                ) : (
                  <form onSubmit={sendReply} className="space-y-2.5">
                    <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
                      <span className="text-[11px] font-semibold text-slate-400 shrink-0">Mẫu nhanh:</span>
                      {QUICK_REPLIES.map((qr) => (
                        <button
                          key={qr}
                          type="button"
                          onClick={() => setReply((prev) => ({ ...prev, body: prev.body ? `${prev.body}\n${qr}` : qr }))}
                          className="text-[11px] bg-slate-100 hover:bg-emerald-50 hover:text-emerald-700 text-slate-600 px-2.5 py-1 rounded-full transition-colors shrink-0 cursor-pointer truncate max-w-xs"
                        >
                          {qr}
                        </button>
                      ))}
                    </div>
                    <input
                      type="text"
                      value={reply.subject}
                      onChange={(e) => setReply({ ...reply, subject: e.target.value })}
                      aria-label="Tiêu đề email"
                      placeholder="Tiêu đề email"
                      className="w-full bg-slate-50 border border-slate-200 focus:bg-white focus:border-emerald-500 rounded-xl px-4 py-2 text-xs font-semibold text-slate-700 outline-none transition-all"
                    />
                    <textarea
                      rows={2}
                      value={reply.body}
                      onChange={(e) => {
                        setReply({ ...reply, body: e.target.value });
                        if (replyError) setReplyError('');
                      }}
                      aria-label="Nội dung email"
                      placeholder={`Nhập nội dung trả lời ${message.fullName}...`}
                      className="w-full bg-slate-50 border border-slate-200 focus:bg-white focus:border-emerald-500 rounded-xl px-4 py-2.5 text-sm outline-none transition-all resize-none"
                    />
                    {replyError && <p className="text-[11px] text-rose-600 font-semibold">{replyError}</p>}
                    {/* Nút nằm bên trái: góc phải dưới màn hình có nút nổi "Trợ Lý Quản Trị" che mất */}
                    <div className="flex flex-row-reverse flex-wrap items-center justify-end gap-3">
                      <label className="flex items-center gap-2 text-xs text-slate-600 cursor-pointer select-none">
                        <input
                          type="checkbox"
                          checked={reply.markResolved}
                          onChange={(e) => setReply({ ...reply, markResolved: e.target.checked })}
                          className="w-4 h-4 accent-emerald-600"
                        />
                        Gửi xong đánh dấu "Đã xong"
                      </label>
                      <button
                        type="submit"
                        disabled={sendingReply || !reply.body.trim()}
                        className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-40 disabled:cursor-not-allowed text-white text-sm font-semibold shadow-sm transition-all cursor-pointer"
                      >
                        <Send className="w-4 h-4" />
                        {sendingReply ? 'Đang gửi...' : 'Gửi email'}
                      </button>
                    </div>
                  </form>
                )}
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
