import apiClient from './apiClient';

const ENDPOINT = '/v1/admin/contact-messages';

export const CONTACT_STATUSES = {
  new: { label: 'Mới', className: 'bg-sky-50 text-sky-700 border-sky-200' },
  processing: { label: 'Đang xử lý', className: 'bg-amber-50 text-amber-700 border-amber-200' },
  resolved: { label: 'Đã xong', className: 'bg-emerald-50 text-emerald-700 border-emerald-200' },
};

const contactAdminService = {
  async list({ status, topic, q, page = 0, size = 15 } = {}) {
    const params = { page, size };
    if (status && status !== 'all') params.status = status;
    if (topic && topic !== 'all') params.topic = topic;
    if (q && q.trim()) params.q = q.trim();
    const res = await apiClient.get(ENDPOINT, { params });
    return res?.data || { content: [], totalElements: 0, totalPages: 0 };
  },

  /** { counts: { new, processing, resolved }, topics: { value: label }, mailConfigured: boolean } */
  async getSummary() {
    const res = await apiClient.get(`${ENDPOINT}/summary`);
    return res?.data || { counts: {}, topics: {}, mailConfigured: false };
  },

  /** { message, replies } */
  async getDetail(id) {
    const res = await apiClient.get(`${ENDPOINT}/${id}`);
    return res?.data;
  },

  async updateStatus(id, status) {
    const res = await apiClient.patch(`${ENDPOINT}/${id}/status`, { status });
    return res?.data;
  },

  async updateNote(id, note) {
    const res = await apiClient.patch(`${ENDPOINT}/${id}/note`, { note });
    return res?.data;
  },

  async sendReply(id, { subject, body, markResolved }) {
    const res = await apiClient.post(`${ENDPOINT}/${id}/reply`, { subject, body, markResolved });
    return res?.data;
  },
};

export default contactAdminService;
