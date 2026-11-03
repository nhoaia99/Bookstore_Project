package be.web_ban_sach.controller;

import be.web_ban_sach.dto.request.AdminReviewFilterRequest;
import be.web_ban_sach.dto.request.UpdateReviewStatusRequest;
import be.web_ban_sach.dto.response.ApiResponse;
import be.web_ban_sach.dto.response.PageResponse;
import be.web_ban_sach.dto.response.ReviewResponse;
import be.web_ban_sach.entity.enums.ActivityRole;
import be.web_ban_sach.security.CustomUserDetails;
import be.web_ban_sach.service.ReviewService;
import be.web_ban_sach.service.UserTrackingService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

/**
 * Controller kiểm duyệt và quản lý đánh giá của người dùng dành cho Quản trị viên & Nhân viên.
 */
@RestController
@RequestMapping({"/api/admin/reviews", "/api/v1/admin/reviews"})
@RequiredArgsConstructor
@PreAuthorize("hasAnyRole('ADMIN', 'STAFF')")
public class AdminReviewController {

    private final ReviewService reviewService;
    private final UserTrackingService userTrackingService;

    /**
     * API 1.2.1. Quản trị viên xem và lọc danh sách đánh giá toàn hệ thống có phân trang.
     * GET /api/admin/reviews?status=approved&rating=5&page=0&size=10
     */
    @GetMapping
    public ResponseEntity<ApiResponse<PageResponse<ReviewResponse>>> getAdminReviews(
            @ModelAttribute AdminReviewFilterRequest filterRequest) {
        PageResponse<ReviewResponse> response = reviewService.getAdminReviews(filterRequest);
        return ResponseEntity.ok(ApiResponse.success("Lấy danh sách đánh giá quản trị thành công!", response));
    }

    /**
     * API 1.2.2. Quản trị viên / Nhân viên duyệt hoặc từ chối đánh giá (approved / rejected / pending).
     * PATCH /api/admin/reviews/{id}/status
     */
    @PatchMapping("/{id}/status")
    public ResponseEntity<ApiResponse<ReviewResponse>> updateReviewStatus(
            @AuthenticationPrincipal CustomUserDetails currentUser,
            @PathVariable Long id,
            @Valid @RequestBody UpdateReviewStatusRequest request) {
        ReviewResponse response = reviewService.updateReviewStatus(id, request);

        ActivityRole role = (currentUser != null && currentUser.getAuthorities().stream().anyMatch(a -> a.getAuthority().equals("ROLE_ADMIN")))
                ? ActivityRole.admin : ActivityRole.staff;
        String statusStr = request.getStatus() != null ? request.getStatus().name() : "";
        String action = "REJECT_REVIEW";
        if ("approved".equalsIgnoreCase(statusStr)) action = "APPROVE_REVIEW";
        else if ("pending".equalsIgnoreCase(statusStr)) action = "RESET_REVIEW_PENDING";

        userTrackingService.logActivityAsync(
                currentUser != null ? currentUser.getId() : null, null, "127.0.0.1", "Admin Panel", role,
                action, id,
                Map.of("reviewId", id, "status", statusStr)
        );
        return ResponseEntity.ok(ApiResponse.success("Cập nhật trạng thái đánh giá thành công!", response));
    }

    /**
     * API Xóa vĩnh viễn đánh giá.
     * DELETE /api/admin/reviews/{id}
     */
    @DeleteMapping("/{id}")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<ApiResponse<Void>> deleteReview(
            @AuthenticationPrincipal CustomUserDetails currentUser,
            @PathVariable Long id) {
        reviewService.deleteReview(id);
        userTrackingService.logActivityAsync(
                currentUser != null ? currentUser.getId() : null, null, "127.0.0.1", "Admin Panel", ActivityRole.admin,
                "DELETE_REVIEW", id,
                Map.of("reviewId", id)
        );
        return ResponseEntity.ok(ApiResponse.successMessage("Đã xóa đánh giá thành công!"));
    }
}
