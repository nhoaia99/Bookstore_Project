package be.web_ban_sach.security;

import be.web_ban_sach.entity.enums.ActivityRole;
import be.web_ban_sach.service.RateLimiterService;
import be.web_ban_sach.service.SecurityBanService;
import be.web_ban_sach.service.UserTrackingService;
import com.fasterxml.jackson.databind.ObjectMapper;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import lombok.RequiredArgsConstructor;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Component;
import org.springframework.util.StringUtils;
import org.springframework.web.filter.OncePerRequestFilter;

import java.io.IOException;
import java.util.HashMap;
import java.util.Map;

/**
 * Filter bảo vệ cửa ngõ đầu tiên của hệ thống:
 * 1. Chặn IP nằm trong Blacklist (HTTP 403 Forbidden).
 * 2. Giới hạn tần suất theo IP: Tối đa 100 req/min (HTTP 429 Too Many Requests + Retry-After).
 * 3. Giới hạn tần suất theo User ID: Tối đa 100 req/min (HTTP 429 Too Many Requests + tạm khóa 60s).
 * 4. Tự động chuyển thông tin ghi log User Activity bất đồng bộ.
 */
@Component
@RequiredArgsConstructor
public class SecurityGatekeeperFilter extends OncePerRequestFilter {

    private static final Logger log = LoggerFactory.getLogger(SecurityGatekeeperFilter.class);

    private final SecurityBanService securityBanService;
    private final RateLimiterService rateLimiterService;
    private final UserTrackingService userTrackingService;
    private final JwtTokenProvider jwtTokenProvider;
    private final ObjectMapper objectMapper = new ObjectMapper();

    @Override
    protected void doFilterInternal(
            HttpServletRequest request,
            HttpServletResponse response,
            FilterChain filterChain
    ) throws ServletException, IOException {

        // 1. Cho phép yêu cầu OPTIONS của CORS đi qua mà không bị tính rate limit
        if ("OPTIONS".equalsIgnoreCase(request.getMethod())) {
            filterChain.doFilter(request, response);
            return;
        }

        String uri = request.getRequestURI();
        // Bỏ qua tài nguyên tĩnh upload, swagger và API tracking phân tích nội bộ (không tính vào rate limit người dùng)
        if (uri.startsWith("/uploads/") || uri.startsWith("/swagger-ui") || uri.startsWith("/v3/api-docs") || uri.contains("/tracking/")) {
            filterChain.doFilter(request, response);
            return;
        }

        String clientIp = resolveClientIp(request);
        String userAgent = request.getHeader("User-Agent");

        // 2. KIỂM TRA BLACKLIST IP ĐẦU NGUỒN (HTTP 403)
        if (securityBanService.isIpBanned(clientIp)) {
            sendErrorResponse(
                    request,
                    response,
                    HttpServletResponse.SC_FORBIDDEN,
                    "Địa chỉ IP (" + clientIp + ") của bạn đã bị khóa do vi phạm tiêu chuẩn bảo mật hệ thống.",
                    null
            );
            return;
        }

        // 3. KIỂM TRA RATE LIMITING CHO IP (TỐI ĐA 100 REQUESTS / PHÚT)
        RateLimiterService.RateLimitResult ipRateResult = rateLimiterService.checkIpRateLimit(clientIp);
        if (!ipRateResult.isAllowed()) {
            // Chỉ ghi nhận vi phạm vào động cơ phạt tự động ở lần đầu tiên chạm ngưỡng trong phút này
            if (ipRateResult.isFirstViolationInWindow()) {
                Long userIdAttempt = extractUserIdFromAuthHeader(request);
                securityBanService.recordViolation(clientIp, uri, request.getMethod(), userIdAttempt, userAgent);
            }

            response.setHeader("Retry-After", String.valueOf(ipRateResult.getRetryAfterSeconds()));
            sendErrorResponse(
                    request,
                    response,
                    429,
                    "Bạn đang thao tác quá nhanh (vượt quá 100 requests/phút). Vui lòng thử lại sau " + ipRateResult.getRetryAfterSeconds() + " giây.",
                    ipRateResult.getRetryAfterSeconds()
            );
            return;
        }

        // 4. KIỂM TRA RATE LIMITING CHO USER ID (TỐI ĐA 100 REQUESTS / PHÚT)
        Long currentUserId = extractUserIdFromAuthHeader(request);
        if (currentUserId != null) {
            RateLimiterService.RateLimitResult userRateResult = rateLimiterService.checkUserRateLimit(currentUserId);
            if (!userRateResult.isAllowed()) {
                response.setHeader("Retry-After", String.valueOf(userRateResult.getRetryAfterSeconds()));
                sendErrorResponse(
                        request,
                        response,
                        429,
                        "Tài khoản của bạn đang gửi yêu cầu quá nhanh. Vui lòng thử lại sau " + userRateResult.getRetryAfterSeconds() + " giây.",
                        userRateResult.getRetryAfterSeconds()
                );
                return;
            }
        }

        // 5. GHI LOG HOẠT ĐỘNG TỰ ĐỘNG BẤT ĐỒNG BỘ (CHO CÁC ACTION QUAN TRỌNG)
        recordAutoActivityLog(request, clientIp, userAgent, currentUserId);

        // Hợp lệ -> Chuyển tiếp vào chuỗi Filter tiếp theo
        filterChain.doFilter(request, response);
    }

    /**
     * Chuẩn hóa và bóc tách IP thật từ Client (hỗ trợ cả IPv4 và full IPv6).
     */
    public String resolveClientIp(HttpServletRequest request) {
        String[] headers = {
                "X-Forwarded-For",
                "X-Real-IP",
                "Proxy-Client-IP",
                "WL-Proxy-Client-IP",
                "HTTP_CLIENT_IP",
                "HTTP_X_FORWARDED_FOR"
        };

        for (String header : headers) {
            String ip = request.getHeader(header);
            if (ip != null && !ip.isBlank() && !"unknown".equalsIgnoreCase(ip)) {
                // X-Forwarded-For có thể chứa chuỗi IP ngăn cách bởi dấu phẩy
                if (ip.contains(",")) {
                    ip = ip.split(",")[0].trim();
                }
                return normalizeIp(ip);
            }
        }

        return normalizeIp(request.getRemoteAddr());
    }

    private String normalizeIp(String ip) {
        if (ip == null || ip.isBlank()) return "127.0.0.1";
        String clean = ip.trim();
        if ("0:0:0:0:0:0:0:1".equals(clean) || "::1".equals(clean)) {
            return "127.0.0.1";
        }
        return clean;
    }

    private Long extractUserIdFromAuthHeader(HttpServletRequest request) {
        String bearerToken = request.getHeader("Authorization");
        if (StringUtils.hasText(bearerToken) && bearerToken.startsWith("Bearer ")) {
            String token = bearerToken.substring(7);
            try {
                if (jwtTokenProvider.validateToken(token)) {
                    return jwtTokenProvider.extractUserId(token);
                }
            } catch (Exception ignored) {}
        }
        return null;
    }

    private void recordAutoActivityLog(HttpServletRequest request, String ip, String userAgent, Long userId) {
        String uri = request.getRequestURI();
        String method = request.getMethod();

        // Bỏ qua các API quản trị nội bộ hoặc API tracking chính nó để tránh đệ quy ghi log
        if (uri.contains("/admin/") || uri.contains("/tracking/")) {
            return;
        }

        String sessionId = request.getHeader("X-Session-Id");
        if (!StringUtils.hasText(sessionId)) {
            sessionId = "sess_" + (userId != null ? ("user_" + userId) : ip.replace(":", "_"));
        }

        ActivityRole role = (userId != null) ? ActivityRole.customer : ActivityRole.guest;

        // Lưu ý: Các hành động nghiệp vụ sau đã được các Controller chuyên trách ghi nhận chuẩn xác kèm Domain Entity:
        // - VIEW_BOOK: BookController (kèm ID, tên sách, slug, giá bán)
        // - ADD_TO_CART / REMOVE_FROM_CART: CartController (kèm số lượng, ID sách, tiêu đề)
        // - WISHLIST / REMOVE_WISHLIST: WishlistController (phân biệt chính xác Thêm và Bỏ yêu thích)
        // - WRITE_REVIEW: ReviewController (kèm đánh giá sao, ID sách)
        // - CHECKOUT_START / PURCHASE_SUCCESS: OrderController / PaymentController
        // - LOGIN / LOGOUT / REGISTER / CHANGE_PASSWORD: AuthController

        // TÌM KIẾM SÁCH (SEARCH: +2 điểm)
        // Bỏ qua các yêu cầu gợi ý tự động (Live search autocomplete khi gõ chữ) để tránh ghi trùng log
        boolean isLiveSearch = "true".equalsIgnoreCase(request.getHeader("X-Live-Search"))
                || "true".equalsIgnoreCase(request.getParameter("isSuggest"))
                || "4".equals(request.getParameter("size"));

        if (!isLiveSearch && "GET".equalsIgnoreCase(method) && (uri.contains("/books") || uri.contains("/search"))) {
            String keyword = request.getParameter("keyword");
            if (!StringUtils.hasText(keyword)) keyword = request.getParameter("search");
            if (!StringUtils.hasText(keyword)) keyword = request.getParameter("query");
            if (!StringUtils.hasText(keyword)) keyword = request.getParameter("q");

            if (StringUtils.hasText(keyword)) {
                userTrackingService.logActivityAsync(
                        userId, sessionId, ip, userAgent, role, "SEARCH", null,
                        Map.of("keyword", keyword.trim(), "uri", uri)
                );
            }
        }
    }

    private Long extractIdFromUri(String uri) {
        try {
            String[] parts = uri.split("/");
            for (int i = parts.length - 1; i >= 0; i--) {
                if (parts[i].matches("\\d+")) {
                    return Long.parseLong(parts[i]);
                }
            }
        } catch (Exception ignored) {}
        return null;
    }

    private void sendErrorResponse(
            HttpServletRequest request,
            HttpServletResponse response,
            int statusCode,
            String message,
            Long retryAfterSeconds
    ) throws IOException {
        String origin = request.getHeader("Origin");
        if (StringUtils.hasText(origin)) {
            response.setHeader("Access-Control-Allow-Origin", origin);
            response.setHeader("Access-Control-Allow-Credentials", "true");
            response.setHeader("Access-Control-Allow-Methods", "GET, POST, PUT, PATCH, DELETE, OPTIONS");
            response.setHeader("Access-Control-Allow-Headers", "*");
        }
        response.setStatus(statusCode);
        response.setContentType(MediaType.APPLICATION_JSON_VALUE);
        response.setCharacterEncoding("UTF-8");

        Map<String, Object> body = new HashMap<>();
        body.put("success", false);
        body.put("status", statusCode);
        body.put("message", message);
        body.put("timestamp", System.currentTimeMillis());
        if (retryAfterSeconds != null) {
            body.put("retryAfter", retryAfterSeconds);
        }

        response.getWriter().write(objectMapper.writeValueAsString(body));
    }
}

