package be.web_ban_sach.controller;

import be.web_ban_sach.dto.response.ApiResponse;
import be.web_ban_sach.dto.response.PageResponse;
import be.web_ban_sach.security.CustomUserDetails;
import be.web_ban_sach.service.ContactMessageService;
import be.web_ban_sach.service.ContactMessageService.ContactMessage;
import be.web_ban_sach.service.ContactMessageService.ContactMessageDetail;
import jakarta.servlet.http.HttpServletRequest;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.util.StringUtils;
import org.springframework.web.bind.annotation.*;

import java.util.LinkedHashMap;
import java.util.Map;

/**
 * Liên hệ & Góp ý: khách gửi tin nhắn (công khai) và admin / nhân viên xử lý, trả lời.
 */
@RestController
@RequiredArgsConstructor
public class ContactController {

    private final ContactMessageService contactService;

    public record ContactRequest(String fullName, String email, String phone, String topic, String message,
                                 String website) {
    }

    public record StatusRequest(String status) {
    }

    public record NoteRequest(String note) {
    }

    public record ReplyRequest(String subject, String body, Boolean markResolved) {
    }

    // ===================== Khách =====================

    /**
     * Khách gửi liên hệ (không cần đăng nhập; nếu có token thì gắn với tài khoản).
     * POST /api/v1/contact
     */
    @PostMapping({"/api/contact", "/api/v1/contact"})
    public ResponseEntity<ApiResponse<Map<String, Object>>> submit(
            @AuthenticationPrincipal CustomUserDetails currentUser,
            @RequestBody ContactRequest request,
            HttpServletRequest httpRequest) {
        // Ô "website" bị ẩn trên form: người thật không điền, bot tự điền → giả vờ thành công, không lưu
        if (StringUtils.hasText(request.website())) {
            return ResponseEntity.status(HttpStatus.CREATED)
                    .body(ApiResponse.success("Gửi tin nhắn thành công!", Map.of()));
        }
        ContactMessage saved = contactService.submit(request.fullName(), request.email(), request.phone(),
                request.topic(), request.message(),
                currentUser != null ? currentUser.getId() : null,
                httpRequest.getRemoteAddr());
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.success("Gửi tin nhắn thành công!", Map.of("id", saved.id())));
    }

    // ===================== Admin & nhân viên =====================

    /** GET /api/v1/admin/contact-messages?status=new&topic=...&q=...&page=0&size=15 */
    @GetMapping({"/api/admin/contact-messages", "/api/v1/admin/contact-messages"})
    @PreAuthorize("hasAnyRole('ADMIN', 'STAFF')")
    public ResponseEntity<ApiResponse<PageResponse<ContactMessage>>> list(
            @RequestParam(required = false) String status,
            @RequestParam(required = false) String topic,
            @RequestParam(required = false) String q,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "15") int size) {
        return ResponseEntity.ok(ApiResponse.success("Lấy danh sách liên hệ thành công!",
                contactService.list(status, topic, q, page, size)));
    }

    /** Số tin theo trạng thái, danh sách chủ đề và email gửi đi đã cấu hình chưa */
    @GetMapping({"/api/admin/contact-messages/summary", "/api/v1/admin/contact-messages/summary"})
    @PreAuthorize("hasAnyRole('ADMIN', 'STAFF')")
    public ResponseEntity<ApiResponse<Map<String, Object>>> summary() {
        Map<String, Object> data = new LinkedHashMap<>();
        data.put("counts", contactService.countByStatus());
        data.put("topics", ContactMessageService.TOPICS);
        data.put("mailConfigured", contactService.isMailConfigured());
        return ResponseEntity.ok(ApiResponse.success("OK", data));
    }

    @GetMapping({"/api/admin/contact-messages/{id:\\d+}", "/api/v1/admin/contact-messages/{id:\\d+}"})
    @PreAuthorize("hasAnyRole('ADMIN', 'STAFF')")
    public ResponseEntity<ApiResponse<ContactMessageDetail>> detail(@PathVariable Long id) {
        return ResponseEntity.ok(ApiResponse.success("OK", contactService.getDetail(id)));
    }

    @PatchMapping({"/api/admin/contact-messages/{id:\\d+}/status", "/api/v1/admin/contact-messages/{id:\\d+}/status"})
    @PreAuthorize("hasAnyRole('ADMIN', 'STAFF')")
    public ResponseEntity<ApiResponse<ContactMessage>> updateStatus(@PathVariable Long id, @RequestBody StatusRequest request) {
        return ResponseEntity.ok(ApiResponse.success("Đã cập nhật trạng thái!",
                contactService.updateStatus(id, request.status())));
    }

    @PatchMapping({"/api/admin/contact-messages/{id:\\d+}/note", "/api/v1/admin/contact-messages/{id:\\d+}/note"})
    @PreAuthorize("hasAnyRole('ADMIN', 'STAFF')")
    public ResponseEntity<ApiResponse<ContactMessage>> updateNote(
            @AuthenticationPrincipal CustomUserDetails currentUser,
            @PathVariable Long id,
            @RequestBody NoteRequest request) {
        return ResponseEntity.ok(ApiResponse.success("Đã lưu ghi chú!",
                contactService.updateNote(id, request.note(), displayName(currentUser))));
    }

    /** Gửi email trả lời khách từ hệ thống (cần cấu hình spring.mail trong secrets.yml) */
    @PostMapping({"/api/admin/contact-messages/{id:\\d+}/reply", "/api/v1/admin/contact-messages/{id:\\d+}/reply"})
    @PreAuthorize("hasAnyRole('ADMIN', 'STAFF')")
    public ResponseEntity<ApiResponse<ContactMessageDetail>> reply(
            @AuthenticationPrincipal CustomUserDetails currentUser,
            @PathVariable Long id,
            @RequestBody ReplyRequest request) {
        return ResponseEntity.ok(ApiResponse.success("Đã gửi email trả lời cho khách!",
                contactService.sendReply(id, request.subject(), request.body(),
                        Boolean.TRUE.equals(request.markResolved()), displayName(currentUser))));
    }

    private static String displayName(CustomUserDetails user) {
        if (user == null) return "Không rõ";
        return StringUtils.hasText(user.getFullName()) ? user.getFullName() : user.getUsername();
    }
}
