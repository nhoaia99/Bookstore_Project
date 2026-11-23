package be.web_ban_sach.controller;

import be.web_ban_sach.security.CustomUserDetails;
import be.web_ban_sach.service.ChatService;
import be.web_ban_sach.service.SupportChatSessionService;
import be.web_ban_sach.service.SupportChatSessionService.SupportSession;
import lombok.RequiredArgsConstructor;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.servlet.mvc.method.annotation.SseEmitter;

import java.util.HashMap;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping({"/api/chat", "/api/v1/chat"})
@RequiredArgsConstructor
public class ChatController {

    private final ChatService chatService;
    private final SupportChatSessionService supportSessionService;

    public record ChatRequest(
            String sessionId,
            String customerName,
            String customerEmail,
            String message,
            List<ChatService.HistoryItem> history
    ) {}

    public record RequestStaffBody(
            String sessionId,
            String customerName,
            String customerEmail
    ) {}

    @PostMapping
    public ResponseEntity<Map<String, Object>> chatWithAI(
            @RequestBody ChatRequest request,
            @AuthenticationPrincipal CustomUserDetails userDetails) {
        String message = request.message();
        if (message == null || message.trim().isEmpty()) {
            return ResponseEntity.badRequest().body(Map.<String, Object>of("error", "Tin nhắn không được để trống!"));
        }
        return ResponseEntity.ok(chatService.processUserQuery(
                request.sessionId(),
                request.customerName(),
                request.customerEmail(),
                message.trim(),
                request.history(),
                userDetails != null ? userDetails.getId() : null
        ));
    }

    @PostMapping(value = "/stream", produces = MediaType.TEXT_EVENT_STREAM_VALUE)
    public SseEmitter chatStream(
            @RequestBody ChatRequest request,
            @AuthenticationPrincipal CustomUserDetails userDetails) {
        String message = request.message();
        SseEmitter emitter = new SseEmitter(60_000L);
        if (message == null || message.trim().isEmpty() || message.length() > 500) {
            emitter.completeWithError(new IllegalArgumentException("Tin nhắn không hợp lệ"));
            return emitter;
        }
        chatService.streamChat(
                request.sessionId(),
                request.customerName(),
                request.customerEmail(),
                message.trim(),
                request.history(),
                // Khách đã đăng nhập xác định bằng token (không tin customerEmail do trình duyệt gửi)
                userDetails != null ? userDetails.getId() : null,
                emitter
        );
        return emitter;
    }

    /**
     * Khách hàng lấy trạng thái phiên chat và các tin nhắn mới từ Nhân viên hỗ trợ.
     */
    @GetMapping("/session/{sessionId}")
    public ResponseEntity<Map<String, Object>> getClientSession(@PathVariable String sessionId) {
        SupportSession session = supportSessionService.getSession(sessionId, false);
        if (session == null) {
            return ResponseEntity.ok(Map.of(
                    "exists", false,
                    "mode", "AI_BOT",
                    "messages", List.of()
            ));
        }
        Map<String, Object> res = new HashMap<>();
        res.put("exists", true);
        res.put("sessionId", session.getSessionId());
        res.put("mode", session.getMode().name());
        res.put("assignedStaff", session.getAssignedStaff());
        res.put("expiresAt", session.getExpiresAt());
        res.put("messages", session.getMessages());
        return ResponseEntity.ok(res);
    }

    /**
     * Khách hàng bấm nút "Gặp nhân viên tư vấn" trên khung chat.
     */
    @PostMapping("/request-staff")
    public ResponseEntity<Map<String, Object>> requestStaff(@RequestBody RequestStaffBody body) {
        SupportSession session = supportSessionService.requestStaffSupport(
                body.sessionId(),
                body.customerName(),
                body.customerEmail()
        );
        return ResponseEntity.ok(Map.of(
                "sessionId", session.getSessionId(),
                "mode", session.getMode().name(),
                "messages", session.getMessages()
        ));
    }
}
