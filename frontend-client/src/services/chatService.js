import apiClient from './apiClient';

// BE trả về: { reply: string, books: [{ id, title, slug, price, imageUrl }] }
export const sendChatMessage = async (message) => {
    const res = await apiClient.post('/chat', { message });
    return res.data;
};