import { useEffect } from 'react';

/**
 * Component quản lý nhật ký phiên duyệt web của người dùng.
 * 
 * THEO CHUẨN THIẾT KẾ DATA ENGINEERING & TIẾT KIỆM TÀI NGUYÊN:
 * - Đã loại bỏ việc spam log PAGE_VIEW chung chung (các trang tĩnh/chuyển tab) vào MySQL để tránh tràn dữ liệu.
 * - Hệ thống chỉ tập trung ghi nhận các sự kiện nghiệp vụ có giá trị chuyển đổi cao:
 *   + VIEW_BOOK: Khi người dùng xem chi tiết cuốn sách (+1 điểm sở thích)
 *   + SEARCH: Khi tìm kiếm từ khóa (+2 điểm)
 *   + PREVIEW_SAMPLE: Khi người dùng mở modal đọc thử sách mẫu (+3 điểm)
 *   + WISHLIST: Khi thêm vào danh sách yêu thích (+4 điểm)
 *   + ADD_TO_CART: Khi thêm sách vào giỏ hàng (+5 điểm)
 *   + PURCHASE_SUCCESS: Khi hoàn tất thanh toán thành công (+10 điểm)
 */
export default function UserActivityTracker() {
  return null;
}
