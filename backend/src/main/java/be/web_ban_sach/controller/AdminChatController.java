package be.web_ban_sach.controller;

import be.web_ban_sach.service.AdminChatService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/admin/chat")
@RequiredArgsConstructor
public class AdminChatController {

    private final AdminChatService adminChatService;

    public record Req(String message, List<AdminChatService.HistoryItem> history) {}

    @PostMapping
    public ResponseEntity<Map<String, Object>> chat(@RequestBody Req req) {
        if (req.message() == null || req.message().isBlank() || req.message().length() > 500) {
            return ResponseEntity.badRequest().body(Map.of("error", "Tin nhắn không hợp lệ"));
        }
        return ResponseEntity.ok(Map.of("reply", adminChatService.chat(req.message().trim(), req.history())));
    }
}