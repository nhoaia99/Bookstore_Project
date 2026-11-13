
import React, { useState, useRef, useEffect } from 'react';
import adminChatService from '../../services/adminChatService';

export default function AdminChatBot() {
    const [isOpen, setIsOpen] = useState(false);

    const [messages, setMessages] = useState([
        {
            id: 1,
            sender: 'bot',
            text: 'Xin chào Admin! Tôi có thể giúp gì cho bạn về báo cáo doanh thu, tồn kho, sách bán chạy hay đơn hàng?',
        },
    ]);

    const [input, setInput] = useState('');
    const [isLoading, setIsLoading] = useState(false);

    const messagesEndRef = useRef(null);
    const inputRef = useRef(null);

    // Tự động cuộn xuống tin nhắn mới nhất
    useEffect(() => {
        messagesEndRef.current?.scrollIntoView({
            behavior: 'smooth',
        });
    }, [messages, isLoading]);

    // Chuyển lịch sử tin nhắn sang đúng định dạng Backend
    const getHistory = () => {
        return messages
            .filter((msg) => msg.id !== 1 && msg.text?.trim())
            .map((msg) => ({
                role: msg.sender === 'user' ? 'user' : 'model',
                text: msg.text,
            }));
    };

    // Gửi tin nhắn
    const handleSend = async (text = input) => {
        const message = text.trim();

        if (!message || isLoading) return;

        const userMessage = {
            id: Date.now(),
            sender: 'user',
            text: message,
        };

        // Lấy lịch sử trước khi thêm tin nhắn mới
        const history = getHistory();

        setMessages((prev) => [...prev, userMessage]);
        setInput('');
        setIsLoading(true);

        try {
            // Gọi Backend Admin Chat
            const response = await adminChatService.sendMessage(
                message,
                history
            );

            const botReply = {
                id: Date.now() + 1,
                sender: 'bot',
                text:
                    response?.reply ||
                    'Xin lỗi, tôi chưa nhận được phản hồi từ hệ thống.',
            };

            setMessages((prev) => [...prev, botReply]);
        } catch (error) {
            console.error('Admin Chat Error:', error);

            let errorMessage =
                'Không thể kết nối với trợ lý quản trị. Vui lòng thử lại sau.';

            if (error.response?.data?.error) {
                errorMessage = error.response.data.error;
            } else if (error.code === 'ECONNABORTED') {
                errorMessage =
                    'Yêu cầu mất quá nhiều thời gian. Vui lòng thử lại.';
            } else if (!error.response) {
                errorMessage =
                    'Không thể kết nối đến máy chủ. Vui lòng kiểm tra kết nối.';
            }

            setMessages((prev) => [
                ...prev,
                {
                    id: Date.now() + 2,
                    sender: 'bot',
                    text: errorMessage,
                    isError: true,
                },
            ]);
        } finally {
            setIsLoading(false);
            inputRef.current?.focus();
        }
    };

    // Gợi ý nhanh
    const suggestions = [
        {
            label: '💰 Doanh thu hôm nay',
            message: 'Thống kê doanh thu hôm nay',
        },
        {
            label: '📦 Sách sắp hết',
            message: 'Sách nào sắp hết hàng?',
        },
        {
            label: '🔥 Sách bán chạy',
            message: 'Top 5 sách bán chạy nhất',
        },
        {
            label: '📊 Tổng quan bán hàng',
            message: 'Thống kê tổng quan bán hàng tháng này',
        },
    ];

    return (
        <div className="fixed bottom-6 right-6 z-50">

            {/* Nút mở Chat */}
            {!isOpen && (
                <button
                    type="button"
                    onClick={() => setIsOpen(true)}
                    className="flex items-center gap-2.5 bg-slate-900 hover:bg-slate-800 text-white font-medium px-5 py-3 rounded-full shadow-2xl hover:scale-105 transition-all duration-300 cursor-pointer border border-slate-700"
                >
                    <span className="text-xl">📊</span>
                    <span className="text-sm font-semibold">
                        Trợ Lý Quản Trị
                    </span>
                </button>
            )}

            {/* Cửa sổ Chat */}
            {isOpen && (
                <div className="w-[380px] h-[520px] max-h-[80vh] bg-white border border-slate-200 rounded-2xl shadow-2xl flex flex-col overflow-hidden animate-in fade-in slide-in-from-bottom-4 duration-300">

                    {/* Header */}
                    <div className="bg-slate-900 text-white px-4 py-3 flex items-center justify-between shadow-md shrink-0">
                        <div className="flex items-center gap-2.5">
                            <div className="w-9 h-9 bg-slate-700 rounded-xl flex items-center justify-center">
                                <span className="text-lg">📈</span>
                            </div>

                            <div>
                                <div className="font-semibold text-sm">
                                    Trợ Lý Quản Trị
                                </div>
                                <div className="text-[11px] text-slate-400">
                                    Phân tích dữ liệu BookStore
                                </div>
                            </div>
                        </div>

                        <button
                            type="button"
                            onClick={() => setIsOpen(false)}
                            className="text-slate-400 hover:text-white font-bold text-lg px-2 rounded transition-colors cursor-pointer"
                        >
                            ✕
                        </button>
                    </div>

                    {/* Danh sách tin nhắn */}
                    <div className="flex-1 p-4 overflow-y-auto flex flex-col gap-3 bg-slate-50">

                        {messages.map((msg) => (
                            <div
                                key={msg.id}
                                className={`max-w-[88%] px-4 py-2.5 rounded-2xl text-sm leading-relaxed shadow-sm whitespace-pre-wrap break-words ${
                                    msg.sender === 'user'
                                        ? 'bg-slate-900 text-white self-end rounded-br-none'
                                        : msg.isError
                                            ? 'bg-red-50 text-red-700 border border-red-200 self-start rounded-bl-none'
                                            : 'bg-white text-slate-800 border border-slate-200 self-start rounded-bl-none'
                                }`}
                            >
                                {msg.text}
                            </div>
                        ))}

                        {/* Loading */}
                        {isLoading && (
                            <div className="bg-white text-slate-500 border border-slate-200 self-start px-4 py-3 rounded-2xl rounded-bl-none shadow-sm">
                                <div className="flex items-center gap-2">
                                    <div className="flex gap-1">
                                        <span className="w-1.5 h-1.5 bg-slate-400 rounded-full animate-bounce" />
                                        <span className="w-1.5 h-1.5 bg-slate-400 rounded-full animate-bounce [animation-delay:150ms]" />
                                        <span className="w-1.5 h-1.5 bg-slate-400 rounded-full animate-bounce [animation-delay:300ms]" />
                                    </div>
                                    <span className="text-xs">
                                        Đang phân tích dữ liệu...
                                    </span>
                                </div>
                            </div>
                        )}

                        <div ref={messagesEndRef} />
                    </div>

                    {/* Gợi ý nhanh */}
                    <div className="px-3 py-2 bg-slate-100 border-t border-slate-200 shrink-0">
                        <div className="text-[10px] font-semibold text-slate-500 mb-2 uppercase">
                            Gợi ý câu hỏi
                        </div>

                        <div className="flex gap-1.5 overflow-x-auto pb-1">
                            {suggestions.map((item) => (
                                <button
                                    key={item.message}
                                    type="button"
                                    disabled={isLoading}
                                    onClick={() => {
                                        handleSend(item.message);
                                    }}
                                    className="bg-white hover:bg-slate-200 disabled:opacity-50 text-slate-700 px-2.5 py-1.5 rounded-lg border border-slate-300 whitespace-nowrap cursor-pointer transition-colors text-xs shrink-0"
                                >
                                    {item.label}
                                </button>
                            ))}
                        </div>
                    </div>

                    {/* Thanh nhập tin nhắn */}
                    <form
                        onSubmit={(e) => {
                            e.preventDefault();
                            handleSend();
                        }}
                        className="p-3 bg-white border-t border-slate-200 flex items-center gap-2 shrink-0"
                    >
                        <input
                            ref={inputRef}
                            type="text"
                            placeholder="Nhập câu hỏi thống kê..."
                            value={input}
                            onChange={(e) => setInput(e.target.value)}
                            disabled={isLoading}
                            maxLength={500}
                            className="flex-1 min-w-0 bg-slate-100 border border-slate-300 focus:border-slate-900 focus:bg-white text-sm px-3.5 py-2.5 rounded-xl outline-none transition-all disabled:opacity-60"
                        />

                        <button
                            type="submit"
                            disabled={!input.trim() || isLoading}
                            className="bg-slate-900 hover:bg-slate-800 disabled:bg-slate-400 text-white text-sm font-medium px-4 py-2.5 rounded-xl transition-colors shadow-sm cursor-pointer disabled:cursor-not-allowed"
                        >
                            Gửi
                        </button>
                    </form>
                </div>
            )}
        </div>
    );
}
