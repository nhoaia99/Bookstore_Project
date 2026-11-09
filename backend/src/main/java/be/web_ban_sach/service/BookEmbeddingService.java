package be.web_ban_sach.service;

import be.web_ban_sach.entity.Book;
import be.web_ban_sach.repository.BookRepository;
import com.fasterxml.jackson.databind.ObjectMapper;
import lombok.RequiredArgsConstructor;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;

import java.util.List;

@Service
@RequiredArgsConstructor
public class BookEmbeddingService {

    private static final Logger log = LoggerFactory.getLogger(BookEmbeddingService.class);

    private final BookRepository bookRepository;
    private final GeminiEmbeddingService geminiEmbeddingService;
    private final ObjectMapper objectMapper;

    public int generateMissingEmbeddings() throws Exception {
        int count = 0;
        for (Book b : bookRepository.findAll()) {
            if (b.getEmbedding() != null && !b.getEmbedding().isBlank()) continue;

            String text = b.getTitle() + ". " + (b.getDescription() != null ? b.getDescription() : "");
            List<Double> vec = geminiEmbeddingService.getEmbedding(text);

            if (vec != null && !vec.isEmpty()) {
                b.setEmbedding(objectMapper.writeValueAsString(vec));
                bookRepository.save(b);
                count++;
                log.info("Đã tạo embedding cho sách ID {}", b.getId());
                Thread.sleep(300);
            } else {
                log.warn("Không tạo được embedding cho sách ID {}", b.getId());
            }
        }
        return count;
    }
}