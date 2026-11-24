import apiClient, { getAccessToken } from './apiClient';

const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:8080/api';
const SESSION_KEY = 'bookstore_chat_session_id';

export const getOrCreateChatSessionId = () => {
    try {
        let id = localStorage.getItem(SESSION_KEY);
        if (!id) {
            id = 'sess_' + Date.now().toString(36) + '_' + Math.random().toString(36).substring(2, 7);
            localStorage.setItem(SESSION_KEY, id);
        }
        return id;
    } catch {
        return 'guest_default';
    }
};

export const resetChatSessionId = () => {
    try {
        const id = 'sess_' + Date.now().toString(36) + '_' + Math.random().toString(36).substring(2, 7);
        localStorage.setItem(SESSION_KEY, id);
        return id;
    } catch {
        return 'guest_default';
    }
};

export const getCurrentCustomerInfo = () => {
    try {
        const rawUser = localStorage.getItem('bookstore_user') || localStorage.getItem('user');
        if (rawUser) {
            const parsed = JSON.parse(rawUser);
            const userObj = parsed?.user || parsed;
            return {
                customerName: userObj?.fullName || userObj?.username || userObj?.name || null,
                customerEmail: userObj?.email || null,
            };
        }
    } catch {
        /* ignore */
    }
    return { customerName: null, customerEmail: null };
};

// Bản không stream (dự phòng)
export const sendChatMessage = async (message, history = []) => {
    const sessionId = getOrCreateChatSessionId();
    const { customerName, customerEmail } = getCurrentCustomerInfo();
    const res = await apiClient.post(
        '/chat',
        { sessionId, customerName, customerEmail, message, history },
        { timeout: 60000 }
    );
    return res?.data?.reply !== undefined ? res.data : res;
};

// Lấy trạng thái phiên chat & tin nhắn từ nhân viên hỗ trợ
export const fetchChatSessionState = async (sessionId) => {
    const response = await fetch(`${API_BASE}/chat/session/${encodeURIComponent(sessionId)}`);
    if (!response.ok) return null;
    return response.json();
};

// Yêu cầu gặp nhân viên tư vấn trực tiếp
export const requestStaffSupportApi = async () => {
    const sessionId = getOrCreateChatSessionId();
    const { customerName, customerEmail } = getCurrentCustomerInfo();
    const response = await fetch(`${API_BASE}/chat/request-staff`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ sessionId, customerName, customerEmail }),
    });
    if (!response.ok) throw new Error('Không thể gửi yêu cầu hỗ trợ');
    return response.json();
};

// Bản stream. history: [{ role: 'user' | 'bot', text, bookIds }]
export const streamChatMessage = async (
    message,
    history,
    { onBooks, onToken, onStaffMode, onOrderDraft, onOrders, onDone }
) => {
    const sessionId = getOrCreateChatSessionId();
    const { customerName, customerEmail } = getCurrentCustomerInfo();

    // Gửi kèm token để backend biết khách đã đăng nhập (dùng cho tra cứu đơn hàng qua chat)
    const headers = { 'Content-Type': 'application/json', Accept: 'text/event-stream' };
    const token = getAccessToken();
    if (token) headers.Authorization = `Bearer ${token}`;

    const response = await fetch(`${API_BASE}/chat/stream`, {
        method: 'POST',
        headers,
        body: JSON.stringify({ sessionId, customerName, customerEmail, message, history }),
    });
    if (!response.ok || !response.body) {
        throw new Error(`Chat stream lỗi: ${response.status}`);
    }

    const reader = response.body.getReader();
    const decoder = new TextDecoder('utf-8');
    let buffer = '';

    const handleEvent = (raw) => {
        let event = 'message';
        let data = '';
        raw.split('\n').forEach((line) => {
            if (line.startsWith('event:')) event = line.slice(6).trim();
            else if (line.startsWith('data:')) data += line.slice(5).trim();
        });
        if (!data) return;
        const parsed = JSON.parse(data);
        if (event === 'books') onBooks?.(parsed);
        else if (event === 'token') onToken?.(parsed.t);
        else if (event === 'staff_mode') onStaffMode?.(parsed);
        else if (event === 'order_draft') onOrderDraft?.(parsed);
        else if (event === 'orders') onOrders?.(parsed);
        else if (event === 'done') onDone?.();
    };

    while (true) {
        const { value, done } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        const parts = buffer.split('\n\n');
        buffer = parts.pop();
        parts.forEach(handleEvent);
    }
    onDone?.();
};
