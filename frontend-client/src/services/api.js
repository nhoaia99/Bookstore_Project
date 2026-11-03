import apiClient from './apiClient';

// Tái xuất apiClient làm api mặc định để tương thích với các module hiện có
export default apiClient;
export * from './apiClient';
