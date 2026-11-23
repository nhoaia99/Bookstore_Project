package be.web_ban_sach.controller;

import be.web_ban_sach.dto.response.ApiResponse;
import be.web_ban_sach.dto.response.RecommendationSectionResponse;
import be.web_ban_sach.security.CustomUserDetails;
import be.web_ban_sach.service.RecommendationService;
import jakarta.servlet.http.HttpServletRequest;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

/**
 * API gợi ý sách dựa trên hoạt động của khách hàng.
 */
@RestController
@RequiredArgsConstructor
public class RecommendationController {

    private final RecommendationService recommendationService;

    /**
     * Các khối gợi ý cho trang chủ.
     * GET /api/v1/recommendations/me
     * - Đã đăng nhập: dựa trên lịch sử của tài khoản.
     * - Khách vãng lai: dựa trên header X-Session-Id (frontend-client đã tự gửi header này).
     */
    @GetMapping({"/api/v1/recommendations/me", "/api/recommendations/me"})
    public ResponseEntity<ApiResponse<List<RecommendationSectionResponse>>> getMyRecommendations(
            HttpServletRequest request,
            @AuthenticationPrincipal CustomUserDetails userDetails
    ) {
        Long userId = userDetails != null ? userDetails.getId() : null;
        String sessionId = request.getHeader("X-Session-Id");
        List<RecommendationSectionResponse> sections = recommendationService.getRecommendations(userId, sessionId);
        return ResponseEntity.ok(ApiResponse.success("Lấy gợi ý sách thành công!", sections));
    }

    /**
     * Sách liên quan cho trang chi tiết sách: người mua cũng mua, cùng tác giả, cùng thể loại.
     * GET /api/v1/books/{bookId}/similar
     */
    @GetMapping({"/api/v1/books/{bookId:\\d+}/similar", "/api/books/{bookId:\\d+}/similar"})
    public ResponseEntity<ApiResponse<List<RecommendationSectionResponse>>> getSimilarBooks(@PathVariable Long bookId) {
        return ResponseEntity.ok(ApiResponse.success("Lấy sách liên quan thành công!",
                recommendationService.getSimilarBooks(bookId)));
    }

    /**
     * Quản trị: tính lại ngay độ giống Jaccard giữa các sách (bình thường job tự chạy lúc 2:30 sáng).
     * POST /api/v1/admin/recommendations/similarity/rebuild
     */
    @PostMapping({"/api/v1/admin/recommendations/similarity/rebuild", "/api/admin/recommendations/similarity/rebuild"})
    public ResponseEntity<ApiResponse<Map<String, Integer>>> rebuildSimilarity() {
        int pairs = recommendationService.rebuildBookSimilarity();
        return ResponseEntity.ok(ApiResponse.success("Đã tính lại độ giống nhau giữa các sách!", Map.of("pairs", pairs)));
    }
}
