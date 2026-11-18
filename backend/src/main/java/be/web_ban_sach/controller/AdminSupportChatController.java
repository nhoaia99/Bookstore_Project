package be.web_ban_sach.controller;

import be.web_ban_sach.dto.response.ApiResponse;
import be.web_ban_sach.security.CustomUserDetails;
import be.web_ban_sach.service.SupportChatSessionService;
import be.web_ban_sach.service.SupportChatSessionService.SupportSession;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.HashMap;
import java.util.List;
import java.util.Map;

/**
 * Controller quản lý các phiên chat của người dùng với AI và hỗ trợ trực tiếp (Live Chat Takeover)
 * dành cho Quản trị viên (ADMIN) và Nhân viên (STAFF).
 */
@RestController
@RequestMapping({"/api/admin/support", "/api/v1/admin/support"})
@RequiredArgsConstructor
@PreAuthorize("hasAnyRole('ADMIN', 'STAFF')")
public class AdminSupportChatController {

    private final SupportChatSessionService supportService;

    public record StaffReplyRequest(String text) {}
    public record TtlConfigRequest(int ttlMinutes) {}

    /**
     * Lấy danh sách tất cả phiên chat đang hoạt động kèm cấu hình TTL.
     */
    @GetMapping("/sessions")
    public ResponseEntity<ApiResponse<Map<String, Object>>> listSessions() {
        List<SupportSession> sessions = supportService.listActiveSessions();
        Map<String, Object> data = new HashMap<>();
        data.put("ttlMinutes", supportService.getTtlMinutes());
        data.put("sessions", sessions);
        return ResponseEntity.ok(ApiResponse.success("Lấy danh sách phiên chat thành công!", data));
    }

    /**
     * Xem chi tiết một phiên chat và đánh dấu đã đọc.
     */
    @GetMapping("/sessions/{sessionId}")
    public ResponseEntity<ApiResponse<SupportSession>> getSession(@PathVariable String sessionId) {
        SupportSession session = supportService.getSession(sessionId, true);
        if (session == null) {
            return ResponseEntity.status(404).body(ApiResponse.error("Phiên chat không tồn tại hoặc đã tự động xóa."));
        }
        return ResponseEntity.ok(ApiResponse.success("Lấy chi tiết phiên chat thành công!", session));
    }

    /**
     * Nhân viên / Admin bấm nút "Tiếp nhận hỗ trợ" để nhảy vào chat trực tiếp (tạm dừng AI).
     */
    @PostMapping("/sessions/{sessionId}/takeover")
    public ResponseEntity<ApiResponse<SupportSession>> takeoverSession(
            @PathVariable String sessionId,
            @AuthenticationPrincipal CustomUserDetails currentUser) {
        String staffName = resolveStaffName(currentUser);
        SupportSession session = supportService.takeoverSession(sessionId, staffName);
        if (session == null) {
            return ResponseEntity.status(404).body(ApiResponse.error("Phiên chat không tồn tại hoặc đã hết hạn."));
        }
        return ResponseEntity.ok(ApiResponse.success("Đã tiếp nhận hỗ trợ phiên chat!", session));
    }

    /**
     * Nhân viên / Admin trả quyền trả lời tự động về lại cho AI Bot.
     */
    @PostMapping("/sessions/{sessionId}/release")
    public ResponseEntity<ApiResponse<SupportSession>> releaseSession(
            @PathVariable String sessionId,
            @AuthenticationPrincipal CustomUserDetails currentUser) {
        String staffName = resolveStaffName(currentUser);
        SupportSession session = supportService.releaseToAi(sessionId, staffName);
        if (session == null) {
            return ResponseEntity.status(404).body(ApiResponse.error("Phiên chat không tồn tại hoặc đã hết hạn."));
        }
        return ResponseEntity.ok(ApiResponse.success("Đã chuyển phiên chat về chế độ AI tự động!", session));
    }

    /**
     * Nhân viên / Admin gửi tin nhắn hỗ trợ trực tiếp vào đoạn chat của khách hàng.
     */
    @PostMapping("/sessions/{sessionId}/reply")
    public ResponseEntity<ApiResponse<SupportSession>> replyToCustomer(
            @PathVariable String sessionId,
            @RequestBody StaffReplyRequest request,
            @AuthenticationPrincipal CustomUserDetails currentUser) {
        if (request == null || request.text() == null || request.text().isBlank()) {
            return ResponseEntity.badRequest().body(ApiResponse.error("Nội dung tin nhắn không được để trống."));
        }
        String staffName = resolveStaffName(currentUser);
        SupportSession session = supportService.sendStaffMessage(sessionId, staffName, request.text());
        if (session == null) {
            return ResponseEntity.status(404).body(ApiResponse.error("Phiên chat không tồn tại hoặc đã hết hạn."));
        }
        return ResponseEntity.ok(ApiResponse.success("Đã gửi tin nhắn hỗ trợ!", session));
    }

    /**
     * Xóa thủ công một phiên chat.
     */
    @DeleteMapping("/sessions/{sessionId}")
    public ResponseEntity<ApiResponse<Void>> deleteSession(@PathVariable String sessionId) {
        supportService.deleteSession(sessionId);
        return ResponseEntity.ok(ApiResponse.success("Đã xóa phiên chat thành công!", null));
    }

    /**
     * Cập nhật thời gian tự xóa (TTL tính bằng phút).
     */
    @PutMapping("/settings/ttl")
    public ResponseEntity<ApiResponse<Map<String, Object>>> updateTtl(@RequestBody TtlConfigRequest request) {
        supportService.setTtlMinutes(request.ttlMinutes());
        return ResponseEntity.ok(ApiResponse.success(
                "Đã cập nhật thời gian tự xóa thành " + supportService.getTtlMinutes() + " phút!",
                Map.of("ttlMinutes", supportService.getTtlMinutes())
        ));
    }

    private String resolveStaffName(CustomUserDetails currentUser) {
        if (currentUser != null && currentUser.getUser() != null) {
            String fullName = currentUser.getUser().getFullName();
            if (fullName != null && !fullName.isBlank()) {
                return fullName;
            }
            return currentUser.getUsername();
        }
        return "Nhân viên hỗ trợ";
    }
}
