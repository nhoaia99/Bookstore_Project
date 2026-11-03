package be.web_ban_sach.service;

import be.web_ban_sach.dto.request.AdminReviewFilterRequest;
import be.web_ban_sach.dto.request.CreateReviewRequest;
import be.web_ban_sach.dto.request.UpdateReviewStatusRequest;
import be.web_ban_sach.dto.response.BookReviewBreakdownResponse;
import be.web_ban_sach.dto.response.PageResponse;
import be.web_ban_sach.dto.response.ReviewResponse;

/**
 * Interface nghiệp vụ đánh giá sách và kiểm duyệt đánh giá từ Quản trị viên.
 */
public interface ReviewService {

    /**
     * Khách hàng gửi bài đánh giá sách (Tự động xác thực đơn hàng đã mua để gắn cờ 'is_verified_purchase').
     */
    ReviewResponse createReview(Long userId, CreateReviewRequest request);

    /**
     * Lấy danh sách đánh giá đã duyệt của sách kèm phân bố số sao 1-5 sao.
     */
    BookReviewBreakdownResponse getBookReviews(Long bookId, int page, int size);

    /**
     * Quản trị viên tra cứu và lọc danh sách đánh giá toàn hệ thống có phân trang.
     */
    PageResponse<ReviewResponse> getAdminReviews(AdminReviewFilterRequest filterRequest);

    /**
     * Quản trị viên phê duyệt hoặc ẩn đánh giá (approved / rejected).
     */
    ReviewResponse updateReviewStatus(Long reviewId, UpdateReviewStatusRequest request);

    /**
     * Quản trị viên xóa vĩnh viễn đánh giá.
     */
    void deleteReview(Long reviewId);
}
