package be.web_ban_sach.controller;

import be.web_ban_sach.dto.request.CreateReviewRequest;
import be.web_ban_sach.dto.response.ApiResponse;
import be.web_ban_sach.dto.response.BookReviewBreakdownResponse;
import be.web_ban_sach.dto.response.ReviewResponse;
import be.web_ban_sach.entity.enums.ActivityRole;
import be.web_ban_sach.security.CustomUserDetails;
import be.web_ban_sach.service.ReviewService;
import be.web_ban_sach.service.UserTrackingService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

/**
 * Controller phục vụ gửi đánh giá sách từ Khách hàng và xem danh sách đánh giá công khai.
 */
@RestController
@RequestMapping({"/api/reviews", "/api/v1/reviews"})
@RequiredArgsConstructor
public class ReviewController {

    private final ReviewService reviewService;
    private final UserTrackingService userTrackingService;

    /**
     * API 1.1. Khách hàng gửi bài đánh giá sách (chấm 1-5 sao, viết nhận xét).
     * Tự động kiểm tra đơn hàng đã mua để gắn cờ 'is_verified_purchase = true'.
     * POST /api/reviews
     */
    @PostMapping
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<ApiResponse<ReviewResponse>> createReview(
            @AuthenticationPrincipal CustomUserDetails userDetails,
            @Valid @RequestBody CreateReviewRequest request) {
        ReviewResponse response = reviewService.createReview(userDetails.getId(), request);
        userTrackingService.logActivityAsync(
                userDetails.getId(), null, null, null, ActivityRole.customer,
                "WRITE_REVIEW", request.getBookId(),
                Map.of("bookId", request.getBookId(), "rating", request.getRating(), "reviewId", response.getId() != null ? response.getId() : 0)
        );
        return ResponseEntity
                .status(HttpStatus.CREATED)
                .body(ApiResponse.success("Gửi đánh giá sách thành công!", response));
    }

    /**
     * Xem danh sách đánh giá đã duyệt của sách kèm bảng phân bố số sao 1-5 sao.
     * GET /api/reviews/book/{bookId}?page=0&size=5
     */
    @GetMapping("/book/{bookId}")
    public ResponseEntity<ApiResponse<BookReviewBreakdownResponse>> getBookReviews(
            @PathVariable Long bookId,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "5") int size) {
        BookReviewBreakdownResponse response = reviewService.getBookReviews(bookId, page, size);
        return ResponseEntity.ok(ApiResponse.success("Lấy danh sách đánh giá thành công!", response));
    }
}
