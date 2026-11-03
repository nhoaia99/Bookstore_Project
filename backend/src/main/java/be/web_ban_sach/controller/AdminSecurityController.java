package be.web_ban_sach.controller;

import be.web_ban_sach.dto.response.ApiResponse;
import be.web_ban_sach.entity.IpBlacklist;
import be.web_ban_sach.entity.IpViolation;
import be.web_ban_sach.entity.UserActivityLog;
import be.web_ban_sach.entity.enums.ActivityRole;
import be.web_ban_sach.entity.enums.BanStatus;
import be.web_ban_sach.repository.IpBlacklistRepository;
import be.web_ban_sach.repository.IpViolationRepository;
import be.web_ban_sach.repository.UserActivityLogRepository;
import be.web_ban_sach.security.CustomUserDetails;
import be.web_ban_sach.service.SecurityBanService;
import be.web_ban_sach.service.UserTrackingService;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;

/**
 * Controller quản lý an ninh, IP Blacklist, Rate Limiting & User Tracking cho Quản trị viên (Admin Only).
 */
@RestController
@RequestMapping({"/api/admin/security", "/admin/security"})
@RequiredArgsConstructor
@PreAuthorize("hasRole('ADMIN')")
public class AdminSecurityController {

    private final SecurityBanService securityBanService;
    private final IpBlacklistRepository ipBlacklistRepository;
    private final IpViolationRepository ipViolationRepository;
    private final UserActivityLogRepository userActivityLogRepository;
    private final UserTrackingService userTrackingService;

    /**
     * 1. Lấy danh sách IP trong Blacklist có phân trang và lọc theo trạng thái.
     */
    @GetMapping("/blacklist")
    public ResponseEntity<ApiResponse<Page<IpBlacklist>>> getBlacklist(
            @RequestParam(required = false) String ip,
            @RequestParam(required = false) BanStatus status,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "15") int size
    ) {
        Pageable pageable = PageRequest.of(page, size);
        Page<IpBlacklist> result;
        if (ip != null && !ip.isBlank() && status != null) {
            result = ipBlacklistRepository.findByIpAddressContainingAndBanStatus(ip.trim(), status, pageable);
        } else if (ip != null && !ip.isBlank()) {
            result = ipBlacklistRepository.findByIpAddressContaining(ip.trim(), pageable);
        } else if (status != null) {
            result = ipBlacklistRepository.findByBanStatus(status, pageable);
        } else {
            result = ipBlacklistRepository.findAllByOrderByUpdatedAtDesc(pageable);
        }
        return ResponseEntity.ok(ApiResponse.success("Lấy danh sách Blacklist thành công!", result));
    }

    /**
     * 2. Thêm hoặc cập nhật IP vào Blacklist thủ công.
     */
    @PostMapping("/blacklist")
    public ResponseEntity<ApiResponse<IpBlacklist>> addIpToBlacklist(
            @AuthenticationPrincipal CustomUserDetails currentUser,
            @RequestBody Map<String, Object> payload
    ) {
        String ipAddress = (String) payload.get("ipAddress");
        String statusStr = (String) payload.getOrDefault("banStatus", "temp_banned");
        Integer hours = payload.containsKey("hours") ? Integer.parseInt(payload.get("hours").toString()) : 24;
        String reason = (String) payload.getOrDefault("reason", "Khóa thủ công bởi quản trị viên");

        BanStatus status = "permanently_banned".equalsIgnoreCase(statusStr)
                ? BanStatus.permanently_banned
                : BanStatus.temp_banned;

        IpBlacklist saved = securityBanService.addIpToBlacklist(ipAddress, status, hours, reason);
        Long userId = currentUser != null ? currentUser.getId() : null;
        userTrackingService.logActivityAsync(
                userId, null, "127.0.0.1", "Admin Dashboard", ActivityRole.admin,
                "BAN_IP", null, Map.of("ipAddress", ipAddress, "banStatus", statusStr, "reason", reason)
        );
        return ResponseEntity.ok(ApiResponse.success("Đã lưu IP vào danh sách hạn chế thành công!", saved));
    }

    /**
     * 3. Mở khóa (Unban) IP thủ công.
     */
    @PatchMapping("/blacklist/{ip}/unban")
    public ResponseEntity<ApiResponse<IpBlacklist>> unbanIp(
            @AuthenticationPrincipal CustomUserDetails currentUser,
            @PathVariable String ip) {
        IpBlacklist unbanned = securityBanService.unbanIp(ip);
        Long userId = currentUser != null ? currentUser.getId() : null;
        userTrackingService.logActivityAsync(
                userId, null, "127.0.0.1", "Admin Dashboard", ActivityRole.admin,
                "UNBAN_IP", null, Map.of("ipAddress", ip, "action", "Mở khóa truy cập IP")
        );
        return ResponseEntity.ok(ApiResponse.success("Đã mở khóa IP " + ip + " thành công!", unbanned));
    }

    /**
     * 4. Nâng mức phạt khóa vĩnh viễn (Permanent Ban).
     */
    @PatchMapping("/blacklist/{ip}/permanent")
    public ResponseEntity<ApiResponse<IpBlacklist>> permanentBanIp(
            @AuthenticationPrincipal CustomUserDetails currentUser,
            @PathVariable String ip,
            @RequestBody(required = false) Map<String, String> body
    ) {
        String reason = body != null ? body.get("reason") : "Quản trị viên khóa vĩnh viễn thủ công";
        IpBlacklist banned = securityBanService.permanentBanIp(ip, reason);
        Long userId = currentUser != null ? currentUser.getId() : null;
        userTrackingService.logActivityAsync(
                userId, null, "127.0.0.1", "Admin Dashboard", ActivityRole.admin,
                "PERMANENT_BAN_IP", null, Map.of("ipAddress", ip, "reason", reason)
        );
        return ResponseEntity.ok(ApiResponse.success("Đã khóa vĩnh viễn IP " + ip, banned));
    }

    /**
     * 5. Lấy danh sách lịch sử vi phạm (Ip Violations) có phân trang.
     */
    @GetMapping("/violations")
    public ResponseEntity<ApiResponse<Page<IpViolation>>> getViolations(
            @RequestParam(required = false) String ip,
            @RequestParam(required = false) String violationType,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE_TIME) LocalDateTime fromDate,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE_TIME) LocalDateTime toDate,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size
    ) {
        Pageable pageable = PageRequest.of(page, size);
        Page<IpViolation> result = ipViolationRepository.findByFilters(ip, violationType, fromDate, toDate, pageable);
        return ResponseEntity.ok(ApiResponse.success("Lấy lịch sử vi phạm thành công!", result));
    }

    /**
     * 6. Lấy nhật ký hoạt động người dùng & quản trị viên (Tracking & Audit Logs) có phân trang và lọc theo Role.
     */
    @GetMapping("/tracking-logs")
    public ResponseEntity<ApiResponse<Page<UserActivityLog>>> getTrackingLogs(
            @RequestParam(required = false) String ip,
            @RequestParam(required = false) Long userId,
            @RequestParam(required = false) ActivityRole role,
            @RequestParam(required = false) String actionType,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE_TIME) LocalDateTime fromDate,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE_TIME) LocalDateTime toDate,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size
    ) {
        Pageable pageable = PageRequest.of(page, size);
        Page<UserActivityLog> result = userActivityLogRepository.findByFilters(ip, userId, role, actionType, fromDate, toDate, pageable);
        return ResponseEntity.ok(ApiResponse.success("Lấy nhật ký hoạt động thành công!", result));
    }

    /**
     * Dọn dẹp thủ công các log cũ hơn N ngày (Data Retention Policy)
     */
    @PostMapping("/tracking-logs/cleanup")
    public ResponseEntity<ApiResponse<Map<String, Object>>> cleanupOldLogs(
            @AuthenticationPrincipal CustomUserDetails currentUser,
            @RequestParam(defaultValue = "30") int days
    ) {
        int deleted = userTrackingService.manualCleanupOldLogs(days);
        Long userId = currentUser != null ? currentUser.getId() : null;
        userTrackingService.logActivityAsync(
                userId, null, "127.0.0.1", "Admin Dashboard", ActivityRole.admin,
                "CLEANUP_TRACKING_LOGS", null,
                Map.of("deletedCount", deleted, "retentionDays", days)
        );
        return ResponseEntity.ok(ApiResponse.success(
                "Đã dọn dẹp thành công " + deleted + " logs cũ hơn " + days + " ngày!",
                Map.of("deletedCount", deleted, "retentionDays", days)
        ));
    }

    /**
     * 7. Requirement 6: Tổng hợp điểm sở thích tương tác (Recommendation Matrix) của User trong N ngày qua.
     */
    @GetMapping("/recommendations/user/{userId}")
    public ResponseEntity<ApiResponse<Map<String, Object>>> getUserPreferences(
            @PathVariable Long userId,
            @RequestParam(defaultValue = "30") int days
    ) {
        Map<String, Object> preferences = userTrackingService.getUserPreferences(userId, days);
        return ResponseEntity.ok(ApiResponse.success("Tính toán ma trận sở thích thành công!", preferences));
    }

    /**
     * Danh sách người dùng có tương tác gần đây phục vụ tra cứu nhanh gợi ý
     */
    @GetMapping("/recommendations/active-users")
    public ResponseEntity<ApiResponse<List<Map<String, Object>>>> getActiveUsersSummary() {
        return ResponseEntity.ok(ApiResponse.success("Lấy danh sách người dùng tương tác thành công!",
                userTrackingService.getActiveUsersSummary()));
    }

    /**
     * 8. Thống kê nhanh tổng quan bảo mật (Sub-KPIs).
     */
    @GetMapping("/stats")
    public ResponseEntity<ApiResponse<Map<String, Object>>> getSecurityStats() {
        long tempBanned = ipBlacklistRepository.countByBanStatus(BanStatus.temp_banned);
        long permanentlyBanned = ipBlacklistRepository.countByBanStatus(BanStatus.permanently_banned);
        long totalViolationsToday = ipBlacklistRepository.sumTotalViolationsToday();

        return ResponseEntity.ok(ApiResponse.success("Lấy thống kê bảo mật thành công!", Map.of(
                "totalBanned", tempBanned + permanentlyBanned,
                "tempBanned", tempBanned,
                "permanentlyBanned", permanentlyBanned,
                "violationsToday", totalViolationsToday
        )));
    }
}
