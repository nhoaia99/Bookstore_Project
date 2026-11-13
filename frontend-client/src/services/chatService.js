import apiClient from './apiClient';

const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:8080/api';

// Bản không stream (dự phòng)
export const sendChatMessage = async (message, history = []) => {
    const res = await apiClient.post('/chat', { message, history }, { timeout: 60000 });
    return res?.data?.reply !== undefined ? res.data : res;
};

// Bản stream. history: [{ role: 'user' | 'bot', text, bookIds }]
export const streamChatMessage = async (message, history, { onBooks, onToken, onDone }) => {
    const response = await fetch(`${API_BASE}/chat/stream`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'text/event-stream' },
        body: JSON.stringify({ message, history }),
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