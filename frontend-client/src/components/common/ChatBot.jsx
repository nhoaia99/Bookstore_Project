import React, { useState, useRef, useEffect } from 'react';
import { Link } from 'react-router-dom';
import chatbotLogo from '../../assets/images/chatbot1.png';
import { streamChatMessage } from '../../services/chatService';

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
    const [messages, setMessages] = useState([
        { id: 1, sender: 'bot', text: 'Xin chào! Tôi là trợ lý AI của BookStore 🤖\nBạn cứ thoải mái chào hỏi, trò chuyện, hoặc nhờ mình tìm sách nhé!', books: [] }
    ]);
    const [input, setInput] = useState('');
    const [isLoading, setIsLoading] = useState(false);
    const messagesEndRef = useRef(null);

    useEffect(() => {
        messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }, [messages, isLoading]);

    const handleSend = async () => {
        const currentInput = input.trim();
        if (!currentInput || isLoading) return;

        // Lịch sử gửi lên BE: bỏ lời chào đầu, bỏ tin rỗng, lấy 6 tin gần nhất
        const history = messages
            .filter((m) => m.id !== 1 && m.text)
            .slice(-6)
            .map((m) => ({
                role: m.sender === 'user' ? 'user' : 'bot',
                text: m.text,
                bookIds: (m.books || []).map((b) => b.id)
            }));

        const userMsgId = Date.now();
        const botMsgId = Date.now() + 1;

        setMessages((prev) => [
            ...prev,
            { id: userMsgId, sender: 'user', text: currentInput },
            { id: botMsgId, sender: 'bot', text: '', books: [] }
        ]);

        setInput('');
        setIsLoading(true);

        try {
            await streamChatMessage(currentInput, history, {
                onBooks: (books) => {
                    setMessages((prev) => prev.map((m) => (m.id === botMsgId ? { ...m, books } : m)));
                },
                onToken: (text) => {
                    setMessages((prev) =>
                        prev.map((m) => (m.id === botMsgId ? { ...m, text: m.text + text } : m))
                    );
                }
            });

            setMessages((prev) =>
                prev.map((m) => {
                    if (m.id === botMsgId && !m.text && (!m.books || m.books.length === 0)) {
                        return { ...m, text: 'Xin lỗi, mình chưa nhận được phản hồi phù hợp.' };
                    }
                    return m;
                })
            );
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

    return (
        <div className="fixed bottom-20 right-5 z-50">
            {!isOpen && (
                <button
                    onClick={() => setIsOpen(true)}
                    className="w-14 h-14 bg-indigo-600 hover:bg-indigo-700 rounded-full flex items-center justify-center shadow-xl hover:scale-105 transition-all duration-300 cursor-pointer overflow-hidden p-1 border-2 border-white"
                >
                    <img src={chatbotLogo} alt="Trợ lý AI" className="w-full h-full rounded-full object-cover bg-white" />
                </button>
            )}

            {isOpen && (
                <div className="w-[360px] h-[480px] bg-white border border-slate-200 rounded-2xl shadow-2xl flex flex-col overflow-hidden">
                    <div className="bg-indigo-600 text-white px-4 py-3 flex items-center justify-between shadow-sm">
                        <div className="flex items-center gap-2">
                            <span className="text-lg">🤖</span>
                            <span className="font-semibold text-sm">Trợ Lý Tư Vấn Sách</span>
                        </div>
                        <button
                            onClick={() => setIsOpen(false)}
                            className="text-white/80 hover:text-white font-bold text-lg px-1 rounded transition-colors cursor-pointer"
                        >
                            ✕
                        </button>
                    </div>

                    <div className="flex-1 p-4 overflow-y-auto flex flex-col gap-3 bg-slate-50/50">
                        {messages.map((msg) => (
                            <div
                                key={msg.id}
                                className={`flex flex-col gap-2 max-w-[85%] ${
                                    msg.sender === 'user' ? 'self-end' : 'self-start'
                                }`}
                            >
                                {(msg.text || msg.sender === 'user') && (
                                    <div
                                        className={`px-4 py-2.5 rounded-2xl text-sm leading-relaxed shadow-sm whitespace-pre-line ${
                                            msg.sender === 'user'
                                                ? 'bg-indigo-600 text-white rounded-br-none'
                                                : 'bg-white text-slate-700 border border-slate-100 rounded-bl-none'
                                        }`}
                                    >
                                        {msg.text}
                                    </div>
                                )}

                                {msg.sender === 'bot' && msg.books?.length > 0 && (
                                    <div className="flex flex-col gap-2">
                                        {msg.books.map((book) => (
                                            <Link
                                                key={book.id}
                                                to={`/books/${book.slug}`}
                                                className="flex items-center gap-3 bg-white border border-slate-200 hover:border-indigo-400 rounded-xl p-2 shadow-sm transition-colors"
                                            >
                                                {book.imageUrl ? (
                                                    <img
                                                        src={book.imageUrl}
                                                        alt={book.title}
                                                        className="w-12 h-16 object-cover rounded-md bg-slate-100"
                                                    />
                                                ) : (
                                                    <div className="w-12 h-16 rounded-md bg-slate-100 flex items-center justify-center text-xl">📖</div>
                                                )}
                                                <div className="min-w-0">
                                                    <p className="text-xs font-semibold text-slate-800 line-clamp-2">{book.title}</p>
                                                    <p className="text-xs text-indigo-600 font-medium mt-1">{formatPrice(book.price)}</p>
                                                </div>
                                            </Link>
                                        ))}
                                    </div>
                                )}
                            </div>
                        ))}

                        {isLoading && (
                            <div className="bg-white text-slate-400 border border-slate-100 self-start px-4 py-2.5 rounded-2xl text-sm rounded-bl-none italic shadow-sm">
                                AI đang suy nghĩ...
                            </div>
                        )}
                        <div ref={messagesEndRef} />
                    </div>

                    <div className="p-3 bg-white border-t border-slate-100 flex items-center gap-2">
                        <input
                            type="text"
                            placeholder="Nhập tên sách hoặc chủ đề..."
                            value={input}
                            onChange={(e) => setInput(e.target.value)}
                            onKeyDown={(e) => e.key === 'Enter' && handleSend()}
                            disabled={isLoading}
                            className="flex-1 bg-slate-100 border border-slate-200 focus:border-indigo-500 focus:bg-white text-sm px-3.5 py-2 rounded-xl outline-none transition-all"
                        />
                        <button
                            onClick={handleSend}
                            disabled={isLoading}
                            className="bg-indigo-600 hover:bg-indigo-700 disabled:opacity-60 text-white text-sm font-medium px-4 py-2 rounded-xl transition-colors shadow-sm cursor-pointer"
                        >
                            Gửi
                        </button>
                    </div>
                </div>
            )}
        </div>
    );
}