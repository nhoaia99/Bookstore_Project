
import apiClient from './apiClient';

/**
 * Gửi tin nhắn đến AI trợ lý quản trị.
 *
 * Backend:
 * POST /api/admin/chat
 *
 * Request:
 * {
 *   message: string,
 *   history: [{ role: 'user' | 'model', text: string }]
 * }
 *
 * Response:
 * {
 *   reply: string
 * }
 */
const adminChatService = {
    sendMessage: async (message, history = []) => {
        const response = await apiClient.post(
            '/admin/chat',
            {
                message: message.trim(),
                history: history.map((item) => ({
                    role: item.role,
                    text: item.text,
                })),
            },
            {
                timeout: 120000,
            }
        );

        // Hỗ trợ cả Axios response thông thường
        // và trường hợp apiClient đã unwrap response.data.
        const data = response?.data ?? response;

        const reply = typeof data === 'string'
            ? data
            : data?.reply;

        if (typeof reply !== 'string' || !reply.trim()) {
            console.error('Admin Chat response không hợp lệ:', response);

            throw new Error(
                'Backend không trả về nội dung phản hồi hợp lệ.'
            );
        }

        return {
            reply: reply.trim(),
        };
    },
};

export default adminChatService;
