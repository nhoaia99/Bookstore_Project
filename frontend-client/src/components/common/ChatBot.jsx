import React, { useState, useRef, useEffect } from 'react';
// Nếu bạn lưu ảnh trong src/assets/images/, hãy import ảnh vào đây:
import chatbotLogo from '../../assets/images/chatbot1.png';

export default function ChatBot() {
    const [isOpen, setIsOpen] = useState(false);
    const [messages, setMessages] = useState([
        { id: 1, sender: 'bot', text: 'Xin chào! Tôi là trợ lý AI. Bạn cần tìm cuốn sách nào hôm nay?' }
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

        // 1. Thêm tin nhắn của user
        const userMsg = { id: Date.now(), sender: 'user', text: input };
        setMessages((prev) => [...prev, userMsg]);
        const currentInput = input;
        setInput('');
        setIsLoading(true);

        // 2. Giả lập gọi API Backend kết nối Vector DB / AI
        setTimeout(() => {
            const botReply = {
                id: Date.now() + 1,
                sender: 'bot',
                text: `(Demo AI) Bạn vừa hỏi: "${currentInput}". Hệ thống Vector DB sẽ trả về gợi ý sách phù hợp ở đây!`
            };
            setMessages((prev) => [...prev, botReply]);
            setIsLoading(false);
        }, 1000);
    };

    return (
        <div className="fixed bottom-20 right-5 z-50">
            {/* Nút bấm mở khung chat */}
            {!isOpen && (
                <button
                    onClick={() => setIsOpen(true)}
                    className="w-14 h-14 bg-indigo-600 hover:bg-indigo-700 rounded-full flex items-center justify-center shadow-xl hover:scale-105 transition-all duration-300 cursor-pointer overflow-hidden p-1 border-2 border-white"
                >
                    <img
                        src={chatbotLogo}
                        alt="Trợ lý AI"
                        className="w-full h-full rounded-full object-cover bg-white"
                    />
                </button>
            )}

            {/* Cửa sổ Chat */}
            {isOpen && (
                <div className="w-[360px] h-[480px] bg-white border border-slate-200 rounded-2xl shadow-2xl flex flex-col overflow-hidden animate-in fade-in slide-in-from-bottom-4 duration-300">
                    {/* Header */}
                    <div className="bg-indigo-600 text-white px-4 py-3 flex items-center justify-between shadow-sm">
                        <div className="flex items-center gap-2">
                            <span className="text-lg">🤖</span>
                            <span className="font-semibold text-sm">Trợ Lý Tư Vấn Sách</span>
                        </div>
                        {/* Nút đóng (thêm cursor-pointer) */}
                        <button
                            onClick={() => setIsOpen(false)}
                            className="text-white/80 hover:text-white font-bold text-lg px-1 rounded transition-colors cursor-pointer"
                        >
                            ✕
                        </button>
                    </div>

                    {/* Danh sách tin nhắn */}
                    <div className="flex-1 p-4 overflow-y-auto flex flex-col gap-3 bg-slate-50/50">
                        {messages.map((msg) => (
                            <div
                                key={msg.id}
                                className={`max-w-[80%] px-4 py-2.5 rounded-2xl text-sm leading-relaxed shadow-sm ${
                                    msg.sender === 'user'
                                        ? 'bg-indigo-600 text-white self-end rounded-br-none'
                                        : 'bg-white text-slate-700 border border-slate-100 self-start rounded-bl-none'
                                }`}
                            >
                                {msg.text}
                            </div>
                        ))}
                        {isLoading && (
                            <div className="bg-white text-slate-400 border border-slate-100 self-start px-4 py-2.5 rounded-2xl text-sm rounded-bl-none italic shadow-sm">
                                AI đang suy nghĩ...
                            </div>
                        )}
                        <div ref={messagesEndRef} />
                    </div>

                    {/* Thanh nhập tin nhắn */}
                    <div className="p-3 bg-white border-t border-slate-100 flex items-center gap-2">
                        <input
                            type="text"
                            placeholder="Nhập tên sách hoặc chủ đề..."
                            value={input}
                            onChange={(e) => setInput(e.target.value)}
                            onKeyDown={(e) => e.key === 'Enter' && handleSend()}
                            className="flex-1 bg-slate-100 border border-slate-200 focus:border-indigo-500 focus:bg-white text-sm px-3.5 py-2 rounded-xl outline-none transition-all"
                        />
                        {/* Nút Gửi (thêm cursor-pointer) */}
                        <button
                            onClick={handleSend}
                            className="bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-medium px-4 py-2 rounded-xl transition-colors shadow-sm cursor-pointer"
                        >
                            Gửi
                        </button>
                    </div>
                </div>
            )}
        </div>
    );
}