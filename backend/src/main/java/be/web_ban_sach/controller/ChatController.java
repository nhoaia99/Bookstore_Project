package be.web_ban_sach.controller;

import be.web_ban_sach.service.ChatService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.servlet.mvc.method.annotation.SseEmitter;

import java.util.Map;

@RestController
@RequestMapping("/api/chat")
@RequiredArgsConstructor
public class ChatController {

    private final ChatService chatService;

    @PostMapping
    public ResponseEntity<Map<String, Object>> chatWithAI(@RequestBody Map<String, String> requestBody) {
        String message = requestBody.get("message");
        if (message == null || message.trim().isEmpty()) {
            return ResponseEntity.badRequest().body(Map.<String, Object>of("error", "Tin nhắn không được để trống!"));
        }
        return ResponseEntity.ok(chatService.processUserQuery(message.trim()));
    }

    @PostMapping(value = "/stream", produces = MediaType.TEXT_EVENT_STREAM_VALUE)
    public SseEmitter chatStream(@RequestBody Map<String, String> requestBody) {
        String message = requestBody.get("message");
        SseEmitter emitter = new SseEmitter(60_000L);
        if (message == null || message.trim().isEmpty() || message.length() > 500) {
            emitter.completeWithError(new IllegalArgumentException("Tin nhắn không hợp lệ"));
            return emitter;
        }
        chatService.streamChat(message.trim(), emitter);
        return emitter;
    }
}