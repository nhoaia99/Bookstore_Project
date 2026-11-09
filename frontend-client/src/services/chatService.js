import apiClient from './apiClient';

export const sendChatMessage = async (message) => {
    const res = await apiClient.post('/chat', { message }, { timeout: 60000 });
    // Interceptor có thể đã trả thẳng body (res = { reply, books }),
    // hoặc trả nguyên response axios (res.data = { reply, books })
    return res?.data?.reply !== undefined ? res.data : res;
};