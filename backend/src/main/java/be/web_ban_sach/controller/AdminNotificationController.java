package be.web_ban_sach.controller;

import be.web_ban_sach.dto.response.ApiResponse;
import be.web_ban_sach.dto.response.PageResponse;
import be.web_ban_sach.service.AdminNotificationService;
import be.web_ban_sach.service.AdminNotificationService.AdminNotification;
import lombok.RequiredArgsConstructor;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.servlet.mvc.method.annotation.SseEmitter;

import java.util.Map;

/**
 * Thông báo hệ thống cho Quản trị viên & Nhân viên (chuông thông báo ở frontend-admin).
 */
@RestController
@RequestMapping({"/api/admin/notifications", "/api/v1/admin/notifications"})
@RequiredArgsConstructor
@PreAuthorize("hasAnyRole('ADMIN', 'STAFF')")
public class AdminNotificationController {

    private final AdminNotificationService notificationService;

    /**
     * Danh sách thông báo mới nhất trước.
     * GET /api/v1/admin/notifications?type=order&unreadOnly=true&page=0&size=10
     */
    @GetMapping
    public ResponseEntity<ApiResponse<PageResponse<AdminNotification>>> list(
            @RequestParam(required = false) String type,
            @RequestParam(defaultValue = "false") boolean unreadOnly,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size) {
        return ResponseEntity.ok(ApiResponse.success("Lấy danh sách thông báo thành công!",
                notificationService.list(type, unreadOnly, page, size)));
    }

    /** GET /api/v1/admin/notifications/unread-count */
    @GetMapping("/unread-count")
    public ResponseEntity<ApiResponse<Map<String, Long>>> unreadCount() {
        return ResponseEntity.ok(ApiResponse.success("Lấy số thông báo chưa đọc thành công!",
                Map.of("unreadCount", notificationService.countUnread())));
    }

    /** PATCH /api/v1/admin/notifications/{id}/read */
    @PatchMapping("/{id:\\d+}/read")
    public ResponseEntity<ApiResponse<Map<String, Long>>> markRead(@PathVariable Long id) {
        notificationService.markRead(id);
        return ResponseEntity.ok(ApiResponse.success("Đã đánh dấu đã đọc!",
                Map.of("unreadCount", notificationService.countUnread())));
    }

    /** PATCH /api/v1/admin/notifications/read-all */
    @PatchMapping("/read-all")
    public ResponseEntity<ApiResponse<Map<String, Long>>> markAllRead() {
        notificationService.markAllRead();
        return ResponseEntity.ok(ApiResponse.success("Đã đánh dấu tất cả là đã đọc!", Map.of("unreadCount", 0L)));
    }

    /**
     * Luồng SSE nhận thông báo realtime. Các sự kiện: ready, notification, read, read_all.
     * GET /api/v1/admin/notifications/stream (gửi kèm header Authorization)
     */
    @GetMapping(value = "/stream", produces = MediaType.TEXT_EVENT_STREAM_VALUE)
    public SseEmitter stream() {
        return notificationService.subscribe();
    }
}
