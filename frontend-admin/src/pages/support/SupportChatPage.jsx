import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  MessageSquare,
  Bot,
  UserCheck,
  Clock,
  Send,
  Trash2,
  RefreshCw,
  Search,
  AlertCircle,
  Sparkles,
  Headphones,
  CheckCircle2,
  BookOpen,
} from 'lucide-react';
import supportChatService from '../../services/supportChatService';

const QUICK_REPLIES = [
  'Chào bạn! Mình là nhân viên tư vấn của BookStore, mình có thể hỗ trợ gì cho bạn ạ?',
  'Dạ sản phẩm này hiện vẫn đang còn hàng tại kho, bạn có thể đặt mua ngay trên web nhé!',
  'Bạn vui lòng cho mình xin Mã đơn hàng hoặc Số điện thoại đặt hàng để mình kiểm tra giúp bạn nhé.',
];

const formatRemaining = (expiresAtIso, nowMs) => {
  if (!expiresAtIso) return '--:--';
  const diffSec = Math.max(0, Math.floor((new Date(expiresAtIso).getTime() - nowMs) / 1000));
  const mins = Math.floor(diffSec / 60);
  const secs = diffSec % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
};

const formatTime = (iso) => {
  if (!iso) return '';
  try {
    return new Date(iso).toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
  } catch {
    return '';
  }
};

const formatPrice = (price) =>
  price != null ? Number(price).toLocaleString('vi-VN') + ' đ' : 'Đang cập nhật';

export default function SupportChatPage() {
  const [sessions, setSessions] = useState([]);
  const [ttlMinutes, setTtlMinutes] = useState(30);
  const [selectedId, setSelectedId] = useState(null);
  const [selectedSession, setSelectedSession] = useState(null);
  const [filterMode, setFilterMode] = useState('ALL'); // ALL | WAITING_STAFF | HUMAN_TAKEOVER | AI_BOT
  const [searchKeyword, setSearchKeyword] = useState('');
  const [replyText, setReplyText] = useState('');
  const [isSending, setIsSending] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [nowMs, setNowMs] = useState(Date.now());

  const messagesEndRef = useRef(null);

  // Đồng hồ đếm ngược mỗi giây
  useEffect(() => {
    const timer = setInterval(() => setNowMs(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);

  const fetchAllSessions = useCallback(async () => {
    try {
      const data = await supportChatService.listSessions();
      const list = Array.isArray(data?.sessions) ? data.sessions : [];
      setSessions(list);
      if (data?.ttlMinutes) {
        setTtlMinutes(data.ttlMinutes);
      }

      if (selectedId) {
        const found = list.find((s) => s.sessionId === selectedId);
        if (found) {
          setSelectedSession(found);
        } else {
          setSelectedId(null);
          setSelectedSession(null);
        }
      }
    } catch (err) {
      console.error('Lỗi tải danh sách phiên hỗ trợ:', err);
    } finally {
      setIsLoading(false);
    }
  }, [selectedId]);

  // Tự động làm mới danh sách mỗi 2.5 giây
  useEffect(() => {
    fetchAllSessions();
    const interval = setInterval(fetchAllSessions, 2500);
    return () => clearInterval(interval);
  }, [fetchAllSessions]);

  // Cuộn xuống cuối khi có tin nhắn mới trong phiên đang chọn
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [selectedSession?.messages?.length, selectedId]);

  const handleSelectSession = async (session) => {
    setSelectedId(session.sessionId);
    setSelectedSession(session);
    try {
      const detail = await supportChatService.getSession(session.sessionId);
      if (detail) {
        setSelectedSession(detail);
        setSessions((prev) =>
          prev.map((s) => (s.sessionId === detail.sessionId ? detail : s))
        );
      }
    } catch (err) {
      console.error('Lỗi lấy chi tiết phiên chat:', err);
    }
  };

  const handleTakeover = async () => {
    if (!selectedId) return;
    try {
      const updated = await supportChatService.takeoverSession(selectedId);
      if (updated) {
        setSelectedSession(updated);
        fetchAllSessions();
      }
    } catch (err) {
      console.error('Lỗi tiếp nhận hỗ trợ:', err);
    }
  };

  const handleReleaseToAi = async () => {
    if (!selectedId) return;
    try {
      const updated = await supportChatService.releaseSession(selectedId);
      if (updated) {
        setSelectedSession(updated);
        fetchAllSessions();
      }
    } catch (err) {
      console.error('Lỗi chuyển lại cho AI:', err);
    }
  };

  const handleSendReply = async (customText) => {
    const textToSend = (customText ?? replyText).trim();
    if (!selectedId || !textToSend || isSending) return;
    setIsSending(true);
    try {
      const updated = await supportChatService.replyToSession(selectedId, textToSend);
      if (updated) {
        setSelectedSession(updated);
        if (customText === undefined) setReplyText('');
        fetchAllSessions();
      }
    } catch (err) {
      console.error('Lỗi gửi tin nhắn hỗ trợ:', err);
    } finally {
      setIsSending(false);
    }
  };

  const handleDeleteSession = async (sessionId) => {
    if (!sessionId) return;
    try {
      await supportChatService.deleteSession(sessionId);
      if (selectedId === sessionId) {
        setSelectedId(null);
        setSelectedSession(null);
      }
      fetchAllSessions();
    } catch (err) {
      console.error('Lỗi xóa phiên chat:', err);
    }
  };

  const handleTtlChange = async (e) => {
    const newTtl = Number(e.target.value);
    setTtlMinutes(newTtl);
    try {
      await supportChatService.updateTtl(newTtl);
      fetchAllSessions();
    } catch (err) {
      console.error('Lỗi cập nhật TTL:', err);
    }
  };

  const filteredSessions = sessions.filter((s) => {
    if (filterMode !== 'ALL' && s.mode !== filterMode) return false;
    if (searchKeyword.trim()) {
      const kw = searchKeyword.toLowerCase();
      const matchName = (s.customerName || '').toLowerCase().includes(kw);
      const matchId = (s.sessionId || '').toLowerCase().includes(kw);
      const matchEmail = (s.customerEmail || '').toLowerCase().includes(kw);
      return matchName || matchId || matchEmail;
    }
    return true;
  });

  const waitingCount = sessions.filter((s) => s.mode === 'WAITING_STAFF').length;
  const takeoverCount = sessions.filter((s) => s.mode === 'HUMAN_TAKEOVER').length;
  const aiCount = sessions.filter((s) => s.mode === 'AI_BOT').length;

  const renderModeBadge = (mode) => {
    if (mode === 'WAITING_STAFF') {
      return (
        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold bg-amber-100 text-amber-800 border border-amber-300 animate-pulse">
          <AlertCircle className="w-3 h-3" /> Chờ nhân viên
        </span>
      );
    }
    if (mode === 'HUMAN_TAKEOVER') {
      return (
        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-100 text-emerald-800 border border-emerald-300">
          <UserCheck className="w-3 h-3" /> Đang hỗ trợ
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold bg-indigo-50 text-indigo-700 border border-indigo-200">
        <Bot className="w-3 h-3" /> AI tự động
      </span>
    );
  };

  return (
    <div className="space-y-5">
      {/* HEADER BAR */}
      <div className="bg-white rounded-2xl border border-slate-200/90 p-5 shadow-xs flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div>
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-indigo-600 to-sky-500 text-white flex items-center justify-center shadow-sm">
              <Headphones className="w-5 h-5" />
            </div>
            <div>
              <h1 className="text-xl font-bold text-slate-900">
                Giám Sát Chat AI & Hỗ Trợ Trực Tiếp
              </h1>
              <p className="text-xs text-slate-500 mt-0.5">
                Theo dõi các cuộc hội thoại của khách hàng với Trợ lý AI và nhảy vào tư vấn trực tiếp khi cần.
              </p>
            </div>
          </div>
        </div>

        {/* Thống kê nhanh & Cấu hình TTL tự xóa */}
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-2 bg-slate-50 border border-slate-200/80 rounded-xl px-3 py-2 text-xs">
            <span className="text-slate-500">Đang hoạt động:</span>
            <span className="font-bold text-slate-800">{sessions.length}</span>
            <span className="text-slate-300">|</span>
            <span className="text-amber-600 font-semibold">Chờ NV: {waitingCount}</span>
            <span className="text-slate-300">|</span>
            <span className="text-emerald-600 font-semibold">NV hỗ trợ: {takeoverCount}</span>
            <span className="text-slate-300">|</span>
            <span className="text-indigo-600 font-semibold">AI: {aiCount}</span>
          </div>

          <div className="flex items-center gap-2 bg-indigo-50/70 border border-indigo-200 rounded-xl px-3 py-1.5 text-xs">
            <Clock className="w-4 h-4 text-indigo-600" />
            <span className="text-slate-700 font-medium">Tự động xóa sau:</span>
            <select
              value={ttlMinutes}
              onChange={handleTtlChange}
              className="bg-white border border-indigo-200 rounded-lg px-2 py-1 font-semibold text-indigo-700 outline-none cursor-pointer"
            >
              <option value={5}>5 phút</option>
              <option value={15}>15 phút</option>
              <option value={30}>30 phút</option>
              <option value={60}>60 phút</option>
            </select>
          </div>

          <button
            type="button"
            onClick={fetchAllSessions}
            className="p-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-600 transition-colors cursor-pointer"
            title="Làm mới danh sách"
          >
            <RefreshCw className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* MAIN 2-COLUMN WORKSPACE */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 h-[calc(100vh-220px)] min-h-[560px]">
        {/* CỘT TRÁI: DANH SÁCH PHIÊN CHAT */}
        <div className="lg:col-span-4 bg-white rounded-2xl border border-slate-200/90 shadow-xs flex flex-col overflow-hidden">
          {/* Tìm kiếm & Lọc */}
          <div className="p-3.5 border-b border-slate-100 space-y-2.5">
            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchKeyword}
                onChange={(e) => setSearchKeyword(e.target.value)}
                placeholder="Tìm theo tên khách, mã phiên..."
                className="w-full pl-9 pr-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:border-sky-500 outline-none"
              />
            </div>

            <div className="grid grid-cols-4 gap-1 bg-slate-100 p-1 rounded-xl text-[11px] font-semibold">
              {[
                { key: 'ALL', label: `Tất cả (${sessions.length})` },
                { key: 'WAITING_STAFF', label: `Chờ (${waitingCount})` },
                { key: 'HUMAN_TAKEOVER', label: `Hỗ trợ (${takeoverCount})` },
                { key: 'AI_BOT', label: `AI (${aiCount})` },
              ].map((tab) => (
                <button
                  key={tab.key}
                  type="button"
                  onClick={() => setFilterMode(tab.key)}
                  className={`py-1.5 rounded-lg transition-all cursor-pointer truncate ${
                    filterMode === tab.key
                      ? 'bg-white text-sky-600 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          {/* Danh sách phiên */}
          <div className="flex-1 overflow-y-auto divide-y divide-slate-100">
            {isLoading ? (
              <div className="p-8 text-center text-xs text-slate-400">
                Đang tải danh sách hội thoại...
              </div>
            ) : filteredSessions.length === 0 ? (
              <div className="p-8 text-center space-y-2">
                <MessageSquare className="w-10 h-10 text-slate-300 mx-auto" />
                <p className="text-sm font-semibold text-slate-600">
                  Chưa có cuộc trò chuyện nào
                </p>
                <p className="text-xs text-slate-400 leading-relaxed">
                  Khi khách hàng nhắn tin với Chatbot AI ở trang chủ, cuộc hội thoại sẽ hiển thị trực tiếp tại đây và tự xóa sau {ttlMinutes} phút không hoạt động.
                </p>
              </div>
            ) : (
              filteredSessions.map((session) => {
                const isSelected = session.sessionId === selectedId;
                const lastMsg =
                  session.messages && session.messages.length > 0
                    ? session.messages[session.messages.length - 1]
                    : null;
                const remainingStr = formatRemaining(session.expiresAt, nowMs);

                return (
                  <div
                    key={session.sessionId}
                    onClick={() => handleSelectSession(session)}
                    className={`p-3.5 transition-colors cursor-pointer hover:bg-slate-50 ${
                      isSelected ? 'bg-sky-50/80 border-l-4 border-l-sky-600' : ''
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <p className="text-sm font-bold text-slate-800 truncate">
                            {session.customerName}
                          </p>
                          {session.unreadByStaff > 0 && (
                            <span className="px-1.5 py-0.5 text-[10px] font-bold bg-rose-500 text-white rounded-full">
                              {session.unreadByStaff} mới
                            </span>
                          )}
                        </div>
                        <p className="text-[11px] text-slate-400 truncate">
                          ID: {session.sessionId}
                        </p>
                      </div>
                      {renderModeBadge(session.mode)}
                    </div>

                    {lastMsg && (
                      <p className="text-xs text-slate-600 line-clamp-1 mt-2">
                        <span className="font-semibold text-slate-700">
                          {lastMsg.sender === 'user'
                            ? 'Khách: '
                            : lastMsg.sender === 'staff'
                            ? 'NV: '
                            : lastMsg.sender === 'bot'
                            ? 'AI: '
                            : ''}
                        </span>
                        {lastMsg.text}
                      </p>
                    )}

                    <div className="flex items-center justify-between mt-2.5 text-[11px] text-slate-400">
                      <span>Cập nhật: {formatTime(session.lastActiveAt)}</span>
                      <span className="inline-flex items-center gap-1 text-amber-600 font-medium bg-amber-50 px-2 py-0.5 rounded-md">
                        <Clock className="w-3 h-3" /> Tự xóa: {remainingStr}
                      </span>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* CỘT PHẢI: KHUNG XEM LỊCH SỬ CHAT & HỖ TRỢ TRỰC TIẾP */}
        <div className="lg:col-span-8 bg-white rounded-2xl border border-slate-200/90 shadow-xs flex flex-col overflow-hidden">
          {!selectedSession ? (
            <div className="flex-1 flex flex-col items-center justify-center p-8 text-center">
              <div className="w-16 h-16 rounded-2xl bg-indigo-50 text-indigo-600 flex items-center justify-center mb-3">
                <Sparkles className="w-8 h-8" />
              </div>
              <h3 className="text-base font-bold text-slate-800">
                Chọn một cuộc trò chuyện để xem hoặc hỗ trợ trực tiếp
              </h3>
              <p className="text-xs text-slate-500 max-w-md mt-1 leading-relaxed">
                Bạn có thể theo dõi toàn bộ nội dung AI tư vấn cho khách hàng theo thời gian thực. Bấm vào bất kỳ phiên chat nào bên trái để nhảy vào nhắn tin trực tiếp với khách hàng.
              </p>
            </div>
          ) : (
            <>
              {/* Header phiên đang chọn */}
              <div className="px-5 py-3.5 border-b border-slate-100 flex flex-wrap items-center justify-between gap-3 bg-slate-50/60">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-10 h-10 rounded-full bg-gradient-to-br from-sky-500 to-indigo-600 text-white font-bold text-sm flex items-center justify-center shrink-0">
                    {(selectedSession.customerName || 'K').charAt(0).toUpperCase()}
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <h2 className="text-sm font-bold text-slate-900 truncate">
                        {selectedSession.customerName}
                      </h2>
                      {renderModeBadge(selectedSession.mode)}
                    </div>
                    <div className="flex items-center gap-3 text-[11px] text-slate-500 mt-0.5">
                      <span>Mã phiên: {selectedSession.sessionId}</span>
                      {selectedSession.customerEmail && (
                        <span>• {selectedSession.customerEmail}</span>
                      )}
                      <span className="text-amber-600 font-semibold">
                        • Tự xóa sau: {formatRemaining(selectedSession.expiresAt, nowMs)}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Các nút điều khiển chế độ AI / Nhân viên */}
                <div className="flex items-center gap-2">
                  {selectedSession.mode !== 'HUMAN_TAKEOVER' ? (
                    <button
                      type="button"
                      onClick={handleTakeover}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold bg-emerald-600 hover:bg-emerald-700 text-white shadow-sm transition-all cursor-pointer"
                    >
                      <UserCheck className="w-4 h-4" />
                      Tiếp Nhận Hỗ Trợ Trực Tiếp
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={handleReleaseToAi}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold bg-indigo-600 hover:bg-indigo-700 text-white shadow-sm transition-all cursor-pointer"
                    >
                      <Bot className="w-4 h-4" />
                      Giao Lại Cho AI Tự Động
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => handleDeleteSession(selectedSession.sessionId)}
                    className="p-2 rounded-xl border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-600 transition-colors cursor-pointer"
                    title="Xóa phiên chat này ngay lập tức"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {/* Thanh trạng thái hướng dẫn */}
              <div
                className={`px-5 py-2 text-xs flex items-center justify-between border-b ${
                  selectedSession.mode === 'HUMAN_TAKEOVER'
                    ? 'bg-emerald-50/80 text-emerald-800 border-emerald-100'
                    : selectedSession.mode === 'WAITING_STAFF'
                    ? 'bg-amber-50 text-amber-800 border-amber-200'
                    : 'bg-indigo-50/60 text-indigo-800 border-indigo-100'
                }`}
              >
                <span className="flex items-center gap-1.5 font-medium">
                  <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                  {selectedSession.mode === 'HUMAN_TAKEOVER'
                    ? `Đang ở chế độ Nhân viên hỗ trợ (${selectedSession.assignedStaff || 'Admin'}). AI đã tạm dừng để bạn trò chuyện trực tiếp với khách.`
                    : selectedSession.mode === 'WAITING_STAFF'
                    ? 'Khách hàng đang yêu cầu gặp nhân viên! Hãy bấm "Tiếp Nhận Hỗ Trợ" hoặc nhắn tin bên dưới để phản hồi ngay.'
                    : 'Trợ lý AI đang tự động trả lời khách hàng. Nếu bạn gửi tin nhắn bên dưới, hệ thống sẽ tự động chuyển quyền sang cho bạn.'}
                </span>
              </div>

              {/* Danh sách tin nhắn */}
              <div className="flex-1 p-5 overflow-y-auto space-y-4 bg-slate-50/50">
                {(selectedSession.messages || []).map((msg) => {
                  if (msg.sender === 'system') {
                    return (
                      <div key={msg.id} className="flex justify-center my-2">
                        <span className="text-[11px] bg-slate-200/80 text-slate-600 px-3 py-1 rounded-full">
                          {msg.text} • {formatTime(msg.timestamp)}
                        </span>
                      </div>
                    );
                  }

                  const isCustomer = msg.sender === 'user';
                  const isStaff = msg.sender === 'staff';
                  const isBot = msg.sender === 'bot';

                  return (
                    <div
                      key={msg.id}
                      className={`flex flex-col max-w-[80%] ${
                        isCustomer ? 'mr-auto items-start' : 'ml-auto items-end'
                      }`}
                    >
                      <div className="flex items-center gap-1.5 mb-1 px-1">
                        {isCustomer && (
                          <span className="text-[11px] font-bold text-slate-700">
                            👤 {msg.senderName || selectedSession.customerName}
                          </span>
                        )}
                        {isBot && (
                          <span className="text-[11px] font-bold text-indigo-600 flex items-center gap-1">
                            <Bot className="w-3.5 h-3.5" /> Trợ lý AI Gemini
                          </span>
                        )}
                        {isStaff && (
                          <span className="text-[11px] font-bold text-emerald-700 flex items-center gap-1">
                            <UserCheck className="w-3.5 h-3.5" /> {msg.senderName || 'Nhân viên hỗ trợ'}
                          </span>
                        )}
                        <span className="text-[10px] text-slate-400">
                          {formatTime(msg.timestamp)}
                        </span>
                      </div>

                      <div
                        className={`px-4 py-2.5 rounded-2xl text-sm leading-relaxed whitespace-pre-line shadow-xs ${
                          isCustomer
                            ? 'bg-white border border-slate-200 text-slate-800 rounded-tl-none'
                            : isStaff
                            ? 'bg-emerald-600 text-white rounded-tr-none'
                            : 'bg-indigo-50 border border-indigo-200 text-slate-800 rounded-tr-none'
                        }`}
                      >
                        {msg.text}
                      </div>

                      {/* Thẻ sách mà AI đã gợi ý trong tin nhắn */}
                      {msg.books && msg.books.length > 0 && (
                        <div className="mt-2 grid grid-cols-1 sm:grid-cols-2 gap-2 w-full">
                          {msg.books.map((b) => (
                            <div
                              key={b.id}
                              className="flex items-center gap-2.5 bg-white border border-indigo-100 rounded-xl p-2 shadow-2xs"
                            >
                              {b.imageUrl ? (
                                <img
                                  src={b.imageUrl}
                                  alt={b.title}
                                  className="w-10 h-14 object-cover rounded-md bg-slate-100 shrink-0"
                                />
                              ) : (
                                <div className="w-10 h-14 rounded-md bg-slate-100 flex items-center justify-center shrink-0">
                                  <BookOpen className="w-4 h-4 text-slate-400" />
                                </div>
                              )}
                              <div className="min-w-0">
                                <p className="text-xs font-semibold text-slate-800 line-clamp-1">
                                  {b.title}
                                </p>
                                <p className="text-[11px] font-bold text-indigo-600 mt-0.5">
                                  {formatPrice(b.price)}
                                </p>
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  );
                })}
                <div ref={messagesEndRef} />
              </div>

              {/* Câu trả lời nhanh + Khung nhập tin nhắn */}
              <div className="p-3.5 bg-white border-t border-slate-100 space-y-2.5">
                <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
                  <span className="text-[11px] font-semibold text-slate-400 shrink-0">
                    Mẫu nhanh:
                  </span>
                  {QUICK_REPLIES.map((qr, idx) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => handleSendReply(qr)}
                      disabled={isSending}
                      className="text-[11px] bg-slate-100 hover:bg-emerald-50 hover:text-emerald-700 text-slate-600 px-2.5 py-1 rounded-full transition-colors shrink-0 cursor-pointer truncate max-w-xs"
                    >
                      {qr}
                    </button>
                  ))}
                </div>

                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    value={replyText}
                    onChange={(e) => setReplyText(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' && !e.shiftKey) {
                        e.preventDefault();
                        handleSendReply();
                      }
                    }}
                    placeholder="Nhập tin nhắn hỗ trợ trực tiếp cho khách hàng (Enter để gửi)..."
                    className="flex-1 bg-slate-50 border border-slate-200 focus:bg-white focus:border-emerald-500 rounded-xl px-4 py-2.5 text-sm outline-none transition-all"
                  />
                  <button
                    type="button"
                    onClick={() => handleSendReply()}
                    disabled={isSending || !replyText.trim()}
                    className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-40 text-white text-sm font-semibold shadow-sm transition-all cursor-pointer"
                  >
                    <Send className="w-4 h-4" />
                    Gửi
                  </button>
                </div>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
