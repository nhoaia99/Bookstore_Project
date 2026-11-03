package be.web_ban_sach.controller;

import be.web_ban_sach.dto.request.BookFilterRequest;
import be.web_ban_sach.dto.response.ApiResponse;
import be.web_ban_sach.dto.response.BookDetailResponse;
import be.web_ban_sach.dto.response.BookSummaryResponse;
import be.web_ban_sach.dto.response.PageResponse;
import be.web_ban_sach.entity.enums.ActivityRole;
import be.web_ban_sach.entity.enums.BookStatus;
import be.web_ban_sach.security.CustomUserDetails;
import be.web_ban_sach.security.SecurityGatekeeperFilter;
import be.web_ban_sach.service.BookService;
import be.web_ban_sach.service.UserTrackingService;
import jakarta.servlet.http.HttpServletRequest;
import lombok.RequiredArgsConstructor;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

/**
 * Controller công khai tra cứu, lọc và xem chi tiết sách cho khách hàng.
 */
@RestController
@RequestMapping({"/api/books", "/api/v1/books"})
@RequiredArgsConstructor
public class BookController {

    private static final Logger log = LoggerFactory.getLogger(BookController.class);

    private final BookService bookService;
    private final UserTrackingService userTrackingService;
    private final SecurityGatekeeperFilter securityGatekeeperFilter;

    /**
     * API 2. Phân trang và lọc sách đa năng (Dynamic Filter) cho trang Listing.
     * GET /api/books?categorySlug=sach-kinh-te&minPrice=50000&maxPrice=200000&sort=newest&page=0&size=12
     */
    @GetMapping
    public ResponseEntity<ApiResponse<PageResponse<BookSummaryResponse>>> getBooks(
            @ModelAttribute BookFilterRequest filterRequest) {
        // Khách hàng ngoài website chỉ được xem sách đang mở bán (published)
        if (filterRequest.getStatus() == null) {
            filterRequest.setStatus(BookStatus.published);
        }
        PageResponse<BookSummaryResponse> response = bookService.getBooks(filterRequest);
        return ResponseEntity.ok(ApiResponse.success("Lọc danh sách sách thành công!", response));
    }

    /**
     * API 3. Chi tiết sách theo đường dẫn URL Slug.
     * GET /api/books/{slug}
     * Tự động ghi nhận log hành vi VIEW_BOOK (+1 điểm sở thích) ngay tại Server.
     */
    @GetMapping("/{slug}")
    public ResponseEntity<ApiResponse<BookDetailResponse>> getBookBySlug(
            @PathVariable String slug,
            HttpServletRequest servletRequest,
            @AuthenticationPrincipal CustomUserDetails userDetails
    ) {
        BookDetailResponse response = bookService.getBookBySlug(slug);

        if (response != null && response.getId() != null) {
            try {
                String clientIp = securityGatekeeperFilter.resolveClientIp(servletRequest);
                String userAgent = servletRequest.getHeader("User-Agent");
                String sessionId = servletRequest.getHeader("X-Session-Id");
                Long userId = userDetails != null ? userDetails.getId() : null;
                ActivityRole role = (userId != null) ? ActivityRole.customer : ActivityRole.guest;

                userTrackingService.logActivityAsync(
                        userId,
                        sessionId,
                        clientIp,
                        userAgent,
                        role,
                        "VIEW_BOOK",
                        response.getId(),
                        Map.of(
                                "bookId", response.getId(),
                                "title", response.getTitle(),
                                "slug", response.getSlug(),
                                "salePrice", response.getSalePrice() != null ? response.getSalePrice() : 0
                        )
                );
            } catch (Exception ex) {
                log.warn("Không thể ghi log VIEW_BOOK tự động: {}", ex.getMessage());
            }
        }

        return ResponseEntity.ok(ApiResponse.success("Lấy thông tin chi tiết sách thành công!", response));
    }
}
