import apiClient from './apiClient';

const contactService = {
  /**
   * Gửi tin nhắn Liên hệ & Góp ý.
   * @param {{ fullName: string, email: string, phone: string, topic: string, message: string, website?: string }} payload
   */
  async sendMessage(payload) {
    const res = await apiClient.post('/v1/contact', payload);
    return res?.data;
  },
};

export default contactService;
