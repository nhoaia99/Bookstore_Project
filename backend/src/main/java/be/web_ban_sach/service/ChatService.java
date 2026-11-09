package be.web_ban_sach.service;

import be.web_ban_sach.entity.Book;
import be.web_ban_sach.entity.BookImage;
import be.web_ban_sach.repository.BookRepository;
import be.web_ban_sach.util.VectorUtils;
import com.fasterxml.jackson.databind.ObjectMapper;
import lombok.RequiredArgsConstructor;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpEntity;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.stereotype.Service;
import org.springframework.transaction.support.TransactionTemplate;
import org.springframework.web.client.HttpServerErrorException;
import org.springframework.web.client.RestTemplate;

import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class ChatService {

    private static final Logger log = LoggerFactory.getLogger(ChatService.class);

    private final BookRepository bookRepository;
    private final GeminiEmbeddingService geminiEmbeddingService;
    private final ObjectMapper objectMapper;
    private final TransactionTemplate transactionTemplate;

    @Value("${gemini.api.key}")
    private String geminiApiKey;

    @Value("${gemini.api.chat-model:gemini-3.8-flash}")
    private String chatModel;

    private record BookSimilarity(Book book, double similarity) {}

    private record Retrieval(String context, List<Map<String, Object>> books) {}

    public Map<String, Object> processUserQuery(String userMessage) {
        List<Double> queryVector = geminiEmbeddingService.getEmbedding(userMessage);

        Retrieval retrieval = transactionTemplate.execute(status -> {
            List<Book> allBooks = bookRepository.findAll();
            List<BookSimilarity> relevantBooks = new ArrayList<>();

            if (queryVector != null && !queryVector.isEmpty()) {
                for (Book book : allBooks) {
                    if (book.getEmbedding() != null && !book.getEmbedding().isBlank()) {
                        List<Double> bookVector = VectorUtils.parseVectorJson(book.getEmbedding(), objectMapper);
                        double similarity = VectorUtils.cosineSimilarity(queryVector, bookVector);
                        if (similarity > 0.3) {
                            relevantBooks.add(new BookSimilarity(book, similarity));
                        }
                    }
                }
                relevantBooks.sort((a, b) -> Double.compare(b.similarity(), a.similarity()));
            }

            List<Book> top = relevantBooks.stream()
                    .limit(4)
                    .map(BookSimilarity::book)
                    .collect(Collectors.toList());
            if (top.isEmpty()) {
                top = allBooks.stream().limit(4).collect(Collectors.toList());
            }

            StringBuilder context = new StringBuilder("Danh sách sản phẩm sách hiện có tại cửa hàng:\n");
            List<Map<String, Object>> dtos = new ArrayList<>();

            for (Book b : top) {
                context.append(String.format("- Tên sách: %s | Giá bán: %s VNĐ | Mô tả: %s\n",
                        b.getTitle(),
                        b.getSalePrice() != null ? b.getSalePrice().toPlainString() : "Đang cập nhật",
                        b.getDescription() != null ? b.getDescription() : "Chưa có mô tả"));

                String thumb = null;
                if (b.getImages() != null && !b.getImages().isEmpty()) {
                    thumb = b.getImages().stream()
                            .filter(img -> Boolean.TRUE.equals(img.getIsPrimary()))
                            .findFirst()
                            .map(BookImage::getImageUrl)
                            .orElse(b.getImages().get(0).getImageUrl());
                }

                Map<String, Object> dto = new HashMap<>();
                dto.put("id", b.getId());
                dto.put("title", b.getTitle());
                dto.put("slug", b.getSlug());
                dto.put("price", b.getSalePrice());
                dto.put("imageUrl", thumb);
                dtos.add(dto);
            }
            return new Retrieval(context.toString(), dtos);
        });

        String prompt = retrieval.context()
                + "\nCâu hỏi của khách hàng: \"" + userMessage + "\"\n"
                + "Nhiệm vụ: Bạn là nhân viên tư vấn bán hàng AI của BookStore. Hãy trả lời thân thiện, lịch sự, ngắn gọn và CHỈ gợi ý các cuốn sách có trong danh sách trên dựa đúng nhu cầu của khách.";

        String aiReply = callGeminiGenerateContent(prompt);

        Map<String, Object> result = new HashMap<>();
        result.put("reply", aiReply);
        result.put("books", retrieval.books());
        return result;
    }

    private String callGeminiGenerateContent(String prompt) {
        RestTemplate restTemplate = new RestTemplate();
        String url = "https://generativelanguage.googleapis.com/v1beta/models/" + chatModel
                + ":generateContent?key=" + geminiApiKey;

        Map<String, Object> requestBody = Map.of(
                "contents", List.of(Map.of("parts", List.of(Map.of("text", prompt)))));
        HttpHeaders headers = new HttpHeaders();
        headers.setContentType(MediaType.APPLICATION_JSON);
        HttpEntity<Map<String, Object>> entity = new HttpEntity<>(requestBody, headers);

        for (int attempt = 1; attempt <= 3; attempt++) {
            try {
                ResponseEntity<Map> response = restTemplate.postForEntity(url, entity, Map.class);
                if (response.getBody() != null) {
                    List<?> candidates = (List<?>) response.getBody().get("candidates");
                    if (candidates != null && !candidates.isEmpty()) {
                        Map<?, ?> content = (Map<?, ?>) ((Map<?, ?>) candidates.get(0)).get("content");
                        List<?> parts = (List<?>) content.get("parts");
                        if (parts != null && !parts.isEmpty()) {
                            return (String) ((Map<?, ?>) parts.get(0)).get("text");
                        }
                    }
                }
                break;
            } catch (HttpServerErrorException e) {
                log.warn("Gemini lỗi {} (lần {}/3), thử lại...", e.getStatusCode(), attempt);
                try {
                    Thread.sleep(1000L * attempt);
                } catch (InterruptedException ie) {
                    Thread.currentThread().interrupt();
                    break;
                }
            } catch (Exception e) {
                log.error("Lỗi khi gọi Gemini Generate Content API: {}", e.getMessage());
                break;
            }
        }
        return "Dạ, hiện tại tư vấn viên AI đang bận một chút, bạn có thể tham khảo các sách gợi ý bên dưới nhé!";
    }
}