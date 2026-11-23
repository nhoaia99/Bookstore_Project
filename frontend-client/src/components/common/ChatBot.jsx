import React, { useState, useRef, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import chatbotLogo from '../../assets/images/chatbot1.png';
import {
    streamChatMessage,
    getOrCreateChatSessionId,
    resetChatSessionId,
    fetchChatSessionState,
    requestStaffSupportApi
} from '../../services/chatService';
import ChatOrderCard from './ChatOrderCard';
import ChatOrderStatus from './ChatOrderStatus';

const STORAGE_KEY = 'bookstore_chat_messages';
const MAX_STORED = 60;

const WELCOME = {
    id: 1,
    sender: 'bot',
    text: 'Xin chào! Tôi là trợ lý AI của BookStore 🤖\nBạn cứ thoải mái chào hỏi, trò chuyện, hoặc nhờ mình tìm sách nhé!',
    books: []
};

const SUGGESTIONS = [
    'Gợi ý sách hay để đọc',
    'Tìm sách về lập trình',
    'Sách thiếu nhi bán chạy',
    'Tra cứu đơn hàng của tôi'
];

const loadMessages = () => {
    try {
        const saved = JSON.parse(localStorage.getItem(STORAGE_KEY));
        if (Array.isArray(saved) && saved.length > 0) return saved;
    } catch {
        /* bỏ qua dữ liệu hỏng */
    }
    return [WELCOME];
};

const formatPrice = (price) =>
    price != null ? Number(price).toLocaleString('vi-VN') + ' đ' : 'Đang cập nhật';

const getErrorText = (error) => {
    const raw = `${error?.message || ''} ${error?.originalError?.message || ''}`.toLowerCase();
    if (raw.includes('timeout')) {
        return 'Trợ lý đang phản hồi chậm hơn bình thường. Bạn vui lòng thử lại sau ít phút nhé!';
    }
    if (error?.status === 0 || raw.includes('network') || raw.includes('failed to fetch') || raw.includes('kết nối')) {
        return 'Không kết nối được tới máy chủ. Bạn vui lòng kiểm tra mạng và thử lại nhé!';
    }
    return 'Xin lỗi, hệ thống đang bận. Bạn vui lòng thử lại sau nhé!';
};

export default function ChatBot() {
    const [isOpen, setIsOpen] = useState(false);
    const [isVisible, setIsVisible] = useState(false);
    const [messages, setMessages] = useState(loadMessages);
    const [input, setInput] = useState('');
    const [isLoading, setIsLoading] = useState(false);
    const [sessionMode, setSessionMode] = useState('AI_BOT'); // AI_BOT | WAITING_STAFF | HUMAN_TAKEOVER
    const [assignedStaff, setAssignedStaff] = useState(null);

    const messagesEndRef = useRef(null);
    const scrollRef = useRef(null);
    const textareaRef = useRef(null);
    const closeTimerRef = useRef(null);

    // Lưu lịch sử mỗi khi messages đổi (bỏ tin bot rỗng đang chờ stream)
    useEffect(() => {
        try {
            const toSave = messages
                .filter((m) => m.sender === 'user' || m.text || (m.books && m.books.length > 0))
                .slice(-MAX_STORED);
            localStorage.setItem(STORAGE_KEY, JSON.stringify(toSave));
        } catch {
            /* đầy bộ nhớ thì bỏ qua */
        }
    }, [messages]);

    // Đồng bộ tin nhắn từ Nhân viên hỗ trợ khi mở khung chat
    useEffect(() => {
        if (!isOpen) return;

        const syncWithServer = async () => {
            if (isLoading) return;
            try {
                const sessionId = getOrCreateChatSessionId();
                const state = await fetchChatSessionState(sessionId);
                if (!state || !state.exists) return;

                setSessionMode(state.mode || 'AI_BOT');
                setAssignedStaff(state.assignedStaff || null);

                if (Array.isArray(state.messages) && state.messages.length > 0) {
                    setMessages((prev) => {
                        // Ghép các tin nhắn từ nhân viên (staff) hoặc hệ thống (system) chưa có ở client
                        const existingServerIds = new Set(prev.filter((m) => m.serverId).map((m) => m.serverId));
                        const newItems = [];

                        state.messages.forEach((srvMsg) => {
                            if (srvMsg.sender === 'staff' || srvMsg.sender === 'system') {
                                if (!existingServerIds.has(srvMsg.id)) {
                                    newItems.push({
                                        id: 'srv_' + srvMsg.id,
                                        serverId: srvMsg.id,
                                        sender: srvMsg.sender,
                                        senderName: srvMsg.senderName,
                                        text: srvMsg.text,
                                        books: srvMsg.books || []
                                    });
                                }
                            }
                        });

                        if (newItems.length === 0) return prev;
                        return [...prev, ...newItems];
                    });
                }
            } catch {
                /* bỏ qua lỗi mạng khi poll */
            }
        };

        syncWithServer();
        const timer = setInterval(syncWithServer, 2500);
        return () => clearInterval(timer);
    }, [isOpen, isLoading]);

    // Cuộn mượt khi có tin mới / stream token
    useEffect(() => {
        messagesEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
    }, [messages]);

    // Cuộn tức thì khi mở panel (không animate cuộn gây giật)
    useEffect(() => {
        if (isOpen) {
            const el = scrollRef.current;
            if (el) el.scrollTop = el.scrollHeight;
        }
    }, [isOpen]);

    // Animation mở/đóng panel (scale + opacity, gốc góc dưới-phải)
    const openChat = useCallback(() => {
        clearTimeout(closeTimerRef.current);
        setIsOpen(true);
        requestAnimationFrame(() => requestAnimationFrame(() => setIsVisible(true)));
    }, []);

    const closeChat = useCallback(() => {
        setIsVisible(false);
        closeTimerRef.current = setTimeout(() => setIsOpen(false), 220);
    }, []);

    useEffect(() => () => clearTimeout(closeTimerRef.current), []);

    // Textarea tự giãn theo nội dung
    const autoResize = () => {
        const el = textareaRef.current;
        if (!el) return;
        el.style.height = 'auto';
        el.style.height = Math.min(el.scrollHeight, 96) + 'px';
    };

    const handleClear = () => {
        if (isLoading) return;
        resetChatSessionId();
        setSessionMode('AI_BOT');
        setAssignedStaff(null);
        setMessages([WELCOME]);
        try {
            localStorage.removeItem(STORAGE_KEY);
        } catch {
            /* bỏ qua */
        }
    };

    const handleRequestStaff = async () => {
        if (sessionMode === 'WAITING_STAFF' || sessionMode === 'HUMAN_TAKEOVER') return;
        try {
            const res = await requestStaffSupportApi();
            setSessionMode(res.mode || 'WAITING_STAFF');
            if (Array.isArray(res.messages)) {
                const lastSys = [...res.messages].reverse().find((m) => m.sender === 'system');
                if (lastSys) {
                    setMessages((prev) => [
                        ...prev,
                        {
                            id: 'srv_' + lastSys.id,
                            serverId: lastSys.id,
                            sender: 'system',
                            text: lastSys.text
                        }
                    ]);
                }
            }
        } catch (err) {
            console.error('Lỗi gọi nhân viên:', err);
        }
    };

    const sendMessage = async (rawText) => {
        const currentInput = rawText.trim();
        if (!currentInput || isLoading) return;

        // Lịch sử gửi lên BE: bỏ lời chào đầu, bỏ tin hệ thống/rỗng, lấy 6 tin gần nhất
        const history = messages
            .filter((m) => m.id !== 1 && m.text && (m.sender === 'user' || m.sender === 'bot'))
            .slice(-6)
            .map((m) => ({
                role: m.sender === 'user' ? 'user' : 'bot',
                text: m.text,
                bookIds: [...(m.orderDraft?.items || []), ...(m.books || [])].map((b) => b.id)
            }));

        const userMsgId = Date.now();
        const botMsgId = Date.now() + 1;

        const isStaffActive = sessionMode === 'HUMAN_TAKEOVER';

        setMessages((prev) => [
            ...prev,
            { id: userMsgId, sender: 'user', text: currentInput },
            ...(isStaffActive ? [] : [{ id: botMsgId, sender: 'bot', text: '', books: [] }])
        ]);

        setInput('');
        if (textareaRef.current) textareaRef.current.style.height = 'auto';
        setIsLoading(true);

        try {
            let switchedToStaff = isStaffActive;

            await streamChatMessage(currentInput, history, {
                onBooks: (books) => {
                    setMessages((prev) => prev.map((m) => (m.id === botMsgId ? { ...m, books } : m)));
                },
                onToken: (text) => {
                    setMessages((prev) =>
                        prev.map((m) => (m.id === botMsgId ? { ...m, text: m.text + text } : m))
                    );
                },
                onOrders: (orders) => {
                    setMessages((prev) => prev.map((m) => (m.id === botMsgId ? { ...m, orders } : m)));
                },
                onOrderDraft: (draft) => {
                    setMessages((prev) =>
                        prev.map((m) =>
                            m.id === botMsgId ? { ...m, orderDraft: { items: draft.items || [], status: 'draft' } } : m
                        )
                    );
                },
                onStaffMode: (info) => {
                    switchedToStaff = true;
                    setSessionMode('HUMAN_TAKEOVER');
                    if (info?.staffName) setAssignedStaff(info.staffName);
                    // Xóa bong bóng chờ của AI vì nhân viên sẽ trả lời trực tiếp
                    setMessages((prev) => prev.filter((m) => m.id !== botMsgId));
                }
            });

            if (!switchedToStaff) {
                setMessages((prev) =>
                    prev.map((m) => {
                        if (m.id === botMsgId && !m.text && (!m.books || m.books.length === 0)) {
                            return { ...m, text: 'Xin lỗi, mình chưa nhận được phản hồi phù hợp.' };
                        }
                        return m;
                    })
                );
            }
        } catch (error) {
            console.error('Lỗi chatbot:', error);
            setMessages((prev) =>
                prev.map((m) =>
                    m.id === botMsgId && !m.text ? { ...m, text: getErrorText(error) } : m
                )
            );
        } finally {
            setIsLoading(false);
        }
    };

    // Cập nhật trạng thái phiếu đặt hàng trong tin nhắn (đã đặt / đã hủy) để lưu lại khi tải lại trang
    const updateOrderDraft = (msgId, patch) => {
        setMessages((prev) =>
            prev.map((m) => (m.id === msgId ? { ...m, orderDraft: { ...m.orderDraft, ...patch } } : m))
        );
    };

    const handleSend = () => sendMessage(input);

    const handleKeyDown = (e) => {
        if (e.key === 'Enter' && !e.shiftKey) {
            e.preventDefault();
            sendMessage(input);
        }
    };

    const showSuggestions = messages.length === 1 && messages[0]?.id === 1 && !isLoading;

    return (
        <div className="fixed bottom-20 right-5 z-50">
            {/* Keyframes & reduced-motion */}
            <style>{`
                @keyframes cb-fade-in { from { opacity: 0; transform: translateY(8px); } to { opacity: 1; transform: translateY(0); } }
                @keyframes cb-dot { 0%, 80%, 100% { transform: scale(0.6); opacity: .4; } 40% { transform: scale(1); opacity: 1; } }
                @media (prefers-reduced-motion: reduce) {
                    .cb-panel, .cb-msg, .cb-book { animation: none !important; transition: none !important; }
                    .cb-dot { animation: none !important; }
                }
            `}</style>

            {!isOpen && (
                <button
                    onClick={openChat}
                    aria-label="Mở trợ lý AI"
                    className="w-14 h-14 bg-indigo-600 hover:bg-indigo-700 rounded-full flex items-center justify-center shadow-xl hover:scale-105 active:scale-95 transition-all duration-300 cursor-pointer overflow-hidden p-1 border-2 border-white"
                >
                    <img src={chatbotLogo} alt="Trợ lý AI" className="w-full h-full rounded-full object-cover bg-white" />
                    <span className="absolute top-0 right-0 w-3.5 h-3.5 bg-emerald-400 border-2 border-white rounded-full" />
                </button>
            )}

            {isOpen && (
                <div
                    className={`cb-panel w-[calc(100vw-2.5rem)] max-w-[370px] h-[min(580px,74vh)] bg-white border border-slate-200 rounded-2xl shadow-2xl flex flex-col overflow-hidden origin-bottom-right transition-all duration-200 ease-out ${
                        isVisible ? 'opacity-100 scale-100 translate-y-0' : 'opacity-0 scale-90 translate-y-3'
                    }`}
                >
                    {/* Header gradient */}
                    <div
                        className={`text-white px-4 py-3 flex items-center justify-between shadow-sm transition-colors ${
                            sessionMode === 'HUMAN_TAKEOVER'
                                ? 'bg-gradient-to-r from-emerald-600 to-teal-600'
                                : sessionMode === 'WAITING_STAFF'
                                ? 'bg-gradient-to-r from-amber-500 to-orange-500'
                                : 'bg-gradient-to-r from-indigo-600 via-indigo-500 to-violet-500'
                        }`}
                    >
                        <div className="flex items-center gap-2.5 min-w-0">
                            <div className="relative shrink-0">
                                <img
                                    src={chatbotLogo}
                                    alt="Trợ lý AI"
                                    className="w-9 h-9 rounded-full object-cover bg-white/90 ring-2 ring-white/40"
                                />
                                <span className="absolute -bottom-0.5 -right-0.5 w-3 h-3 bg-emerald-400 border-2 border-white rounded-full" />
                            </div>
                            <div className="leading-tight truncate">
                                <p className="font-semibold text-sm truncate">
                                    {sessionMode === 'HUMAN_TAKEOVER'
                                        ? assignedStaff || 'Nhân Viên Tư Vấn'
                                        : 'Trợ Lý Tư Vấn Sách'}
                                </p>
                                <p className="text-[11px] text-white/85 flex items-center gap-1 truncate">
                                    <span className="w-1.5 h-1.5 bg-emerald-300 rounded-full inline-block shrink-0" />
                                    {sessionMode === 'HUMAN_TAKEOVER'
                                        ? 'Đang hỗ trợ trực tiếp'
                                        : sessionMode === 'WAITING_STAFF'
                                        ? 'Đang kết nối nhân viên...'
                                        : 'AI tự động 24/7'}
                                </p>
                            </div>
                        </div>
                        <div className="flex items-center gap-1 shrink-0">
                            {sessionMode === 'AI_BOT' && (
                                <button
                                    onClick={handleRequestStaff}
                                    title="Yêu cầu gặp nhân viên hỗ trợ trực tiếp"
                                    className="text-[11px] font-medium bg-white/20 hover:bg-white/30 text-white px-2 py-1 rounded-lg transition-colors cursor-pointer"
                                >
                                    🙋 Gặp NV
                                </button>
                            )}
                            <button
                                onClick={handleClear}
                                disabled={isLoading}
                                aria-label="Xóa cuộc trò chuyện"
                                title="Tạo phiên trò chuyện mới"
                                className="text-white/80 hover:text-white hover:bg-white/10 text-xs px-2 py-1.5 rounded-lg transition-colors cursor-pointer disabled:opacity-50"
                            >
                                🗑
                            </button>
                            <button
                                onClick={closeChat}
                                aria-label="Đóng trò chuyện"
                                className="text-white/80 hover:text-white hover:bg-white/10 font-bold text-lg w-7 h-7 rounded-lg transition-colors cursor-pointer"
                            >
                                ✕
                            </button>
                        </div>
                    </div>

                    {/* Khu tin nhắn */}
                    <div
                        ref={scrollRef}
                        className="flex-1 p-4 overflow-y-auto flex flex-col gap-3 bg-gradient-to-b from-slate-50 to-slate-100/60 scroll-smooth"
                    >
                        {messages.map((msg) => {
                            if (msg.sender === 'system') {
                                return (
                                    <div key={msg.id} className="cb-msg self-center my-1 max-w-[92%]">
                                        <span className="inline-block text-[11px] text-slate-500 bg-slate-200/70 px-3 py-1 rounded-full text-center">
                                            {msg.text}
                                        </span>
                                    </div>
                                );
                            }

                            const isUser = msg.sender === 'user';
                            const isStaff = msg.sender === 'staff';
                            // Tin bot rỗng đang chờ stream đầu tiên → hiển thị dấu 3 chấm
                            const isTyping = !isUser && !isStaff && isLoading && !msg.text && (!msg.books || msg.books.length === 0);
                            const isLast = msg === messages[messages.length - 1];

                            if (isTyping && isLast) {
                                return (
                                    <div key={msg.id} className="cb-msg self-start flex items-end gap-2 max-w-[85%]">
                                        <img src={chatbotLogo} alt="" className="w-7 h-7 rounded-full object-cover bg-white border border-slate-200" />
                                        <div className="bg-white border border-slate-100 rounded-2xl rounded-bl-none px-4 py-3 shadow-sm flex items-center gap-1.5">
                                            {[0, 1, 2].map((i) => (
                                                <span
                                                    key={i}
                                                    className="cb-dot w-2 h-2 bg-indigo-400 rounded-full"
                                                    style={{ animation: `cb-dot 1.2s ${i * 0.15}s infinite ease-in-out` }}
                                                />
                                            ))}
                                        </div>
                                    </div>
                                );
                            }

                            return (
                                <div
                                    key={msg.id}
                                    className={`cb-msg flex flex-col gap-1.5 max-w-[85%] ${isUser ? 'self-end items-end' : 'self-start items-start'}`}
                                    style={{ animation: 'cb-fade-in 0.25s ease-out both' }}
                                >
                                    {isStaff && (
                                        <span className="text-[10px] font-semibold text-emerald-700 ml-9">
                                            👨‍💼 {msg.senderName || 'Nhân viên hỗ trợ'}
                                        </span>
                                    )}
                                    {(msg.text || isUser) && (
                                        <div className={`flex items-end gap-2 ${isUser ? 'flex-row-reverse' : ''}`}>
                                            {!isUser && (
                                                isStaff ? (
                                                    <div className="w-7 h-7 rounded-full bg-emerald-600 text-white text-xs font-bold flex items-center justify-center shrink-0 shadow-xs">
                                                        NV
                                                    </div>
                                                ) : (
                                                    <img
                                                        src={chatbotLogo}
                                                        alt=""
                                                        className="w-7 h-7 rounded-full object-cover bg-white border border-slate-200 shrink-0"
                                                    />
                                                )
                                            )}
                                            <div
                                                className={`px-4 py-2.5 rounded-2xl text-sm leading-relaxed whitespace-pre-line ${
                                                    isUser
                                                        ? 'bg-gradient-to-br from-indigo-600 to-indigo-500 text-white rounded-br-none shadow-md shadow-indigo-200'
                                                        : isStaff
                                                        ? 'bg-emerald-50 text-slate-800 border border-emerald-200 rounded-bl-none shadow-sm'
                                                        : 'bg-white text-slate-700 border border-slate-100 rounded-bl-none shadow-sm'
                                                }`}
                                            >
                                                {msg.text}
                                            </div>
                                        </div>
                                    )}

                                    {!isUser && msg.books?.length > 0 && (
                                        <div className="flex flex-col gap-2 w-full">
                                            {msg.books.map((book) => (
                                                <div
                                                    key={book.id}
                                                    className="cb-book flex items-center gap-2 bg-white border border-slate-200 hover:border-indigo-400 hover:shadow-md rounded-xl p-2 shadow-sm transition-all duration-200"
                                                >
                                                    <Link to={`/books/${book.slug}`} className="flex items-center gap-3 flex-1 min-w-0">
                                                        {book.imageUrl ? (
                                                            <img
                                                                src={book.imageUrl}
                                                                alt={book.title}
                                                                className="w-12 h-16 object-cover rounded-md bg-slate-100 shrink-0"
                                                            />
                                                        ) : (
                                                            <div className="w-12 h-16 rounded-md bg-slate-100 flex items-center justify-center text-xl shrink-0">📖</div>
                                                        )}
                                                        <div className="min-w-0">
                                                            <p className="text-xs font-semibold text-slate-800 line-clamp-2">{book.title}</p>
                                                            <p className="text-xs text-indigo-600 font-medium mt-1">{formatPrice(book.price)}</p>
                                                        </div>
                                                    </Link>
                                                    {!isStaff && (
                                                        <button
                                                            type="button"
                                                            onClick={() => sendMessage(`Đặt mua ${book.title}`)}
                                                            disabled={isLoading}
                                                            className="shrink-0 text-[11px] font-bold text-indigo-600 bg-indigo-50 hover:bg-indigo-100 px-2.5 py-1.5 rounded-lg transition-colors cursor-pointer disabled:opacity-50"
                                                        >
                                                            Đặt mua
                                                        </button>
                                                    )}
                                                </div>
                                            ))}
                                        </div>
                                    )}

                                    {/* Kết quả tra cứu đơn hàng */}
                                    {!isUser && msg.orders?.length > 0 && <ChatOrderStatus orders={msg.orders} />}

                                    {/* Phiếu đặt hàng khi khách gõ "đặt mua ..." */}
                                    {!isUser && msg.orderDraft && (
                                        <ChatOrderCard
                                            draft={msg.orderDraft}
                                            onUpdate={(patch) => updateOrderDraft(msg.id, patch)}
                                            onOpenCheckout={closeChat}
                                        />
                                    )}
                                </div>
                            );
                        })}

                        {/* Gợi ý nhanh khi chỉ có lời chào */}
                        {showSuggestions && (
                            <div className="cb-msg flex flex-wrap gap-2 self-start max-w-[85%]" style={{ animation: 'cb-fade-in 0.35s ease-out both' }}>
                                {SUGGESTIONS.map((s) => (
                                    <button
                                        key={s}
                                        onClick={() => sendMessage(s)}
                                        className="text-xs bg-white border border-indigo-200 text-indigo-600 hover:bg-indigo-50 hover:border-indigo-400 px-3 py-1.5 rounded-full transition-all duration-200 cursor-pointer shadow-sm"
                                    >
                                        {s}
                                    </button>
                                ))}
                            </div>
                        )}
                        <div ref={messagesEndRef} />
                    </div>

                    {/* Ô nhập */}
                    <div className="p-3 bg-white border-t border-slate-100 flex items-end gap-2">
                        <textarea
                            ref={textareaRef}
                            rows={1}
                            placeholder={
                                sessionMode === 'HUMAN_TAKEOVER'
                                    ? 'Nhập tin nhắn cho nhân viên tư vấn...'
                                    : 'Nhập tên sách hoặc chủ đề...'
                            }
                            value={input}
                            onChange={(e) => {
                                setInput(e.target.value);
                                autoResize();
                            }}
                            onKeyDown={handleKeyDown}
                            disabled={isLoading}
                            aria-label="Nội dung tin nhắn"
                            className="flex-1 resize-none bg-slate-100 border border-slate-200 focus:border-indigo-500 focus:bg-white focus:ring-2 focus:ring-indigo-100 text-sm px-3.5 py-2.5 rounded-xl outline-none transition-all max-h-24 leading-snug placeholder:text-slate-400 disabled:opacity-60"
                        />
                        <button
                            onClick={handleSend}
                            disabled={isLoading || !input.trim()}
                            aria-label="Gửi tin nhắn"
                            className="shrink-0 w-10 h-10 flex items-center justify-center bg-gradient-to-br from-indigo-600 to-indigo-500 hover:from-indigo-700 hover:to-indigo-600 disabled:opacity-40 disabled:cursor-not-allowed text-white rounded-xl transition-all duration-200 shadow-md shadow-indigo-200 hover:shadow-lg active:scale-95 cursor-pointer"
                        >
                            <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" className="w-5 h-5">
                                <path d="M3.478 2.405a.75.75 0 00-.926.94l2.432 7.905H13.5a.75.75 0 010 1.5H4.984l-2.432 7.905a.75.75 0 00.926.94 60.519 60.519 0 0018.445-8.986.75.75 0 000-1.218A60.517 60.517 0 003.478 2.405z" />
                            </svg>
                        </button>
                    </div>
                </div>
            )}
        </div>
    );
}
