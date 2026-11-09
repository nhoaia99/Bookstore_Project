package be.web_ban_sach.controller;

import be.web_ban_sach.service.BookEmbeddingService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@RestController
@RequestMapping("/api/admin/embeddings")
@RequiredArgsConstructor
public class EmbeddingAdminController {

    private final BookEmbeddingService bookEmbeddingService;

    @PostMapping("/generate")
    public ResponseEntity<Map<String, Object>> generate() throws Exception {
        int updated = bookEmbeddingService.generateMissingEmbeddings();
        return ResponseEntity.ok(Map.of("updated", updated));
    }
}