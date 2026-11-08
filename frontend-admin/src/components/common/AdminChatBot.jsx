import React, { useState, useRef, useEffect } from 'react';

export default function AdminChatBot() {
    const [isOpen, setIsOpen] = useState(false);
    const [messages, setMessages] = useState([
        { id: 1, sender: 'bot', text: 'Xin chào Admin! Tôi có thể giúp gì cho bạn về báo cáo doanh thu, tồn kho hay đơn hàng hôm nay?' }
    ]);
    const [input, setInput] = useState('');
    const [isLoading, setIsLoading] = useState(false);
    const messagesEndRef = useRef(null);

    // Tự động cuộn xuống tin nhắn mới nhất
    useEffect(() => {
        messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }, [messages, isLoading]);

    const handleSend = () => {
        if (!input.trim()) return;

        // 1. Thêm tin nhắn của admin
        const userMsg = { id: Date.now(), sender: 'user', text: input };
        setMessages((prev) => [...prev, userMsg]);
        const currentInput = input;
        setInput('');
        setIsLoading(true);

        // 2. Giả lập gọi API Backend phân tích dữ liệu Admin
        setTimeout(() => {
            const botReply = {
                id: Date.now() + 1,
                sender: 'bot',
                text: `(Báo cáo AI) Đã tiếp nhận yêu cầu: "${currentInput}". Hệ thống đang tổng hợp dữ liệu từ cơ sở dữ liệu doanh thu...`
            };
            setMessages((prev) => [...prev, botReply]);
            setIsLoading(false);
        }, 1000);
    };

    return (
        <div className="fixed bottom-6 right-6 z-50">
            {/* Nút bấm mở khung chat Admin */}
            {!isOpen && (
                <button
                    onClick={() => setIsOpen(true)}
                    className="flex items-center gap-2.5 bg-slate-900 hover:bg-slate-800 text-white font-medium px-5 py-3 rounded-full shadow-2xl hover:scale-105 transition-all duration-300 cursor-pointer border border-slate-700"
                >
                    <span className="text-xl">📊</span>
                    <span className="text-sm font-semibold">Trợ Lý Quản Trị</span>
                </button>
            )}

            {/* Cửa sổ Chat Admin */}
            {isOpen && (
                <div className="w-[380px] h-[500px] bg-white border border-slate-200 rounded-2xl shadow-2xl flex flex-col overflow-hidden animate-in fade-in slide-in-from-bottom-4 duration-300">
                    {/* Header */}
                    <div className="bg-slate-900 text-white px-4 py-3 flex items-center justify-between shadow-md">
                        <div className="flex items-center gap-2">
                            <span className="text-lg">📈</span>
                            <span className="font-semibold text-sm">Trợ Lý Thống Kê & Doanh Thu</span>
                        </div>
                        <button
                            onClick={() => setIsOpen(false)}
                            className="text-slate-400 hover:text-white font-bold text-lg px-1 rounded transition-colors cursor-pointer"
                        >
                            ✕
                        </button>
                    </div>

                    {/* Danh sách tin nhắn */}
                    <div className="flex-1 p-4 overflow-y-auto flex flex-col gap-3 bg-slate-50">
                        {messages.map((msg) => (
                            <div
                                key={msg.id}
                                className={`max-w-[85%] px-4 py-2.5 rounded-2xl text-sm leading-relaxed shadow-sm ${
                                    msg.sender === 'user'
                                        ? 'bg-slate-900 text-white self-end rounded-br-none'
                                        : 'bg-white text-slate-800 border border-slate-200 self-start rounded-bl-none'
                                }`}
                            >
                                {msg.text}
                            </div>
                        ))}
                        {isLoading && (
                            <div className="bg-white text-slate-400 border border-slate-200 self-start px-4 py-2.5 rounded-2xl text-sm rounded-bl-none italic shadow-sm">
                                Đang truy xuất dữ liệu hệ thống...
                            </div>
                        )}
                        <div ref={messagesEndRef} />
                    </div>

                    {/* Gợi ý nhanh cho Admin */}
                    <div className="px-3 py-2 bg-slate-100 border-t border-slate-200 flex gap-1.5 overflow-x-auto text-xs">
                        <button
                            onClick={() => setInput("Thống kê doanh thu hôm nay")}
                            className="bg-white hover:bg-slate-200 text-slate-700 px-2.5 py-1 rounded-lg border border-slate-300 whitespace-nowrap cursor-pointer transition-colors"
                        >
                            💰 Doanh thu hôm nay
                        </button>
                        <button
                            onClick={() => setInput("Sách sắp hết hàng")}
                            className="bg-white hover:bg-slate-200 text-slate-700 px-2.5 py-1 rounded-lg border border-slate-300 whitespace-nowrap cursor-pointer transition-colors"
                        >
                            📦 Sách sắp hết
                        </button>
                    </div>

                    {/* Thanh nhập tin nhắn */}
                    <div className="p-3 bg-white border-t border-slate-200 flex items-center gap-2">
                        <input
                            type="text"
                            placeholder="Nhập câu hỏi thống kê..."
                            value={input}
                            onChange={(e) => setInput(e.target.value)}
                            onKeyDown={(e) => e.key === 'Enter' && handleSend()}
                            className="flex-1 bg-slate-100 border border-slate-300 focus:border-slate-900 focus:bg-white text-sm px-3.5 py-2 rounded-xl outline-none transition-all"
                        />
                        <button
                            onClick={handleSend}
                            className="bg-slate-900 hover:bg-slate-800 text-white text-sm font-medium px-4 py-2 rounded-xl transition-colors shadow-sm cursor-pointer"
                        >
                            Gửi
                        </button>
                    </div>
                </div>
            )}
        </div>
    );
}