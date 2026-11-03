package be.web_ban_sach.controller;

import be.web_ban_sach.dto.request.TrackingEventRequest;
import be.web_ban_sach.dto.response.ApiResponse;
import be.web_ban_sach.entity.enums.ActivityRole;
import be.web_ban_sach.security.CustomUserDetails;
import be.web_ban_sach.security.SecurityGatekeeperFilter;
import be.web_ban_sach.service.UserTrackingService;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping({"/api/v1/tracking", "/api/tracking"})
@RequiredArgsConstructor
public class TrackingController {

    private final UserTrackingService userTrackingService;
    private final SecurityGatekeeperFilter securityGatekeeperFilter;

    /**
     * API tiếp nhận sự kiện hành vi từ Frontend (Client):
     * PAGE_VIEW, SEARCH, VIEW_BOOK, ADD_TO_CART, REMOVE_FROM_CART, CLICK_BANNER, PREVIEW_SAMPLE...
     */
    @PostMapping("/event")
    public ResponseEntity<ApiResponse<Void>> recordEvent(
            @Valid @RequestBody TrackingEventRequest request,
            HttpServletRequest servletRequest,
            @AuthenticationPrincipal CustomUserDetails userDetails
    ) {
        String clientIp = securityGatekeeperFilter.resolveClientIp(servletRequest);
        String userAgent = servletRequest.getHeader("User-Agent");

        Long userId = userDetails != null ? userDetails.getId() : null;
        ActivityRole role = ActivityRole.guest;
        if (userDetails != null) {
            String roleName = userDetails.getRoleName();
            if ("ADMIN".equalsIgnoreCase(roleName)) role = ActivityRole.admin;
            else if ("STAFF".equalsIgnoreCase(roleName)) role = ActivityRole.staff;
            else role = ActivityRole.customer;
        }

        userTrackingService.recordClientEvent(request, clientIp, userAgent, userId, role);
        return ResponseEntity.ok(ApiResponse.success("Ghi nhận hành vi thành công!", null));
    }

    /**
     * API chuyên biệt ghi nhận hành vi đọc thử sách mẫu (+3 điểm Implicit Feedback)
     * POST /api/v1/tracking/preview-sample/{bookId}
     */
    @PostMapping({"/preview-sample/{bookId}", "/sample/{bookId}"})
    public ResponseEntity<ApiResponse<Void>> recordPreviewSample(
            @PathVariable Long bookId,
            HttpServletRequest servletRequest,
            @AuthenticationPrincipal CustomUserDetails userDetails
    ) {
        String clientIp = securityGatekeeperFilter.resolveClientIp(servletRequest);
        String userAgent = servletRequest.getHeader("User-Agent");
        String sessionId = servletRequest.getHeader("X-Session-Id");

        Long userId = userDetails != null ? userDetails.getId() : null;
        ActivityRole role = ActivityRole.guest;
        if (userDetails != null) {
            String roleName = userDetails.getRoleName();
            if ("ADMIN".equalsIgnoreCase(roleName)) role = ActivityRole.admin;
            else if ("STAFF".equalsIgnoreCase(roleName)) role = ActivityRole.staff;
            else role = ActivityRole.customer;
        }

        userTrackingService.logActivityAsync(
                userId, sessionId, clientIp, userAgent, role, "PREVIEW_SAMPLE", bookId,
                java.util.Map.of("bookId", bookId, "action", "READ_SAMPLE")
        );
        return ResponseEntity.ok(ApiResponse.success("Ghi nhận đọc thử sách thành công!", null));
    }
}

