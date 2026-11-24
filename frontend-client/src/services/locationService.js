/**
 * Dữ liệu địa giới hành chính Việt Nam SAU sắp xếp 01/07/2025 (34 tỉnh/thành, không còn cấp quận/huyện):
 * Tỉnh/Thành phố → Phường/Xã/Đặc khu. Nguồn: https://provinces.open-api.vn (API v2, miễn phí, cho phép CORS).
 * Kết quả được lưu tạm trong bộ nhớ + sessionStorage để không gọi lại nhiều lần.
 */
const BASE_URL = 'https://provinces.open-api.vn/api/v2';
const CACHE_PREFIX = 'vn_location_v2:';

const memoryCache = new Map();

const fetchJsonCached = async (path) => {
  const key = CACHE_PREFIX + path;
  if (memoryCache.has(key)) return memoryCache.get(key);

  try {
    const saved = sessionStorage.getItem(key);
    if (saved) {
      const parsed = JSON.parse(saved);
      memoryCache.set(key, parsed);
      return parsed;
    }
  } catch {
    /* bỏ qua lỗi sessionStorage */
  }

  const response = await fetch(BASE_URL + path);
  if (!response.ok) throw new Error(`Không tải được dữ liệu địa chỉ (${response.status})`);
  const data = await response.json();

  memoryCache.set(key, data);
  try {
    sessionStorage.setItem(key, JSON.stringify(data));
  } catch {
    /* đầy bộ nhớ thì bỏ qua */
  }
  return data;
};

export const locationService = {
  /** Danh sách 34 tỉnh/thành: [{ code, name }] */
  getProvinces: async () => {
    const data = await fetchJsonCached('/?depth=1');
    return (Array.isArray(data) ? data : []).map((p) => ({ code: p.code, name: p.name }));
  },

  /** Danh sách phường/xã của một tỉnh: [{ code, name }] */
  getWards: async (provinceCode) => {
    if (!provinceCode) return [];
    const data = await fetchJsonCached(`/p/${provinceCode}?depth=2`);
    return (data?.wards || []).map((w) => ({ code: w.code, name: w.name }));
  },
};

export default locationService;
