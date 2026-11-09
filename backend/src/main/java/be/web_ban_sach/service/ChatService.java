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
import org.springframework.http.client.SimpleClientHttpRequestFactory;
import org.springframework.stereotype.Service;
import org.springframework.transaction.support.TransactionTemplate;
import org.springframework.web.client.HttpServerErrorException;
import org.springframework.web.client.RestTemplate;

import java.time.Duration;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;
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

    // Cache vector sách: parse JSON một lần, chỉ parse lại khi embedding đổi
    private final Map<Long, String> rawCache = new ConcurrentHashMap<>();
    private final Map<Long, List<Double>> vectorCache = new ConcurrentHashMap<>();

    private record BookSimilarity(Book book, double similarity) {}

    private record Retrieval(String context, List<Map<String, Object>> books) {}

    private List<Double> getBookVector(Book book) {
        String raw = book.getEmbedding();
        if (!raw.equals(rawCache.get(book.getId()))) {
            vectorCache.put(book.getId(), VectorUtils.parseVectorJson(raw, objectMapper));
            rawCache.put(book.getId(), raw);
        }
        return vectorCache.get(book.getId());
    }

    public Map<String, Object> processUserQuery(String userMessage) {
        long t0 = System.currentTimeMillis();
        List<Double> queryVector = geminiEmbeddingService.getEmbedding(userMessage);
        long t1 = System.currentTimeMillis();

        Retrieval retrieval = transactionTemplate.execute(status -> {
            List<Book> allBooks = bookRepository.findAll();
            List<BookSimilarity> relevantBooks = new ArrayList<>();

            if (queryVector != null && !queryVector.isEmpty()) {
                for (Book book : allBooks) {
                    if (book.getEmbedding() != null && !book.getEmbedding().isBlank()) {
                        List<Double> bookVector = getBookVector(book);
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

            StringBuilder context = new StringBuilder("Danh sách sách hiện có tại cửa hàng:\n");
            List<Map<String, Object>> dtos = new ArrayList<>();

            for (Book b : top) {
                String desc = b.getDescription() != null ? b.getDescription() : "Chưa có mô tả";
                if (desc.length() > 300) {
                    desc = desc.substring(0, 300) + "...";
                }
                context.append(String.format("- %s | %s VNĐ | %s\n",
                        b.getTitle(),
                        b.getSalePrice() != null ? b.getSalePrice().toPlainString() : "Đang cập nhật",
                        desc));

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
        long t2 = System.currentTimeMillis();

        String prompt = retrieval.context()
                + "\nCâu hỏi của khách hàng: \"" + userMessage + "\"\n"
                + "Nhiệm vụ: Bạn là nhân viên tư vấn bán hàng AI của BookStore. "
                + "Trả lời thân thiện, lịch sự, tối đa 3 câu, không liệt kê dài dòng và không lặp lại giá. "
                + "CHỈ gợi ý các cuốn sách có trong danh sách trên, nhắc tên sách kèm một ý ngắn vì sao phù hợp.";

        String aiReply = callGeminiGenerateContent(prompt);
        long t3 = System.currentTimeMillis();

        log.info("Chat timing: embed={}ms, db+search={}ms, llm={}ms", t1 - t0, t2 - t1, t3 - t2);

        Map<String, Object> result = new HashMap<>();
        result.put("reply", aiReply);
        result.put("books", retrieval.books());
        return result;
    }

    private String callGeminiGenerateContent(String prompt) {
        SimpleClientHttpRequestFactory factory = new SimpleClientHttpRequestFactory();
        factory.setConnectTimeout(Duration.ofSeconds(5));
        factory.setReadTimeout(Duration.ofSeconds(15));
        RestTemplate restTemplate = new RestTemplate(factory);

        String url = "https://generativelanguage.googleapis.com/v1beta/models/" + chatModel
                + ":generateContent?key=" + geminiApiKey;

        Map<String, Object> requestBody = Map.of(
                "contents", List.of(Map.of("parts", List.of(Map.of("text", prompt)))),
                "generationConfig", Map.of("maxOutputTokens", 400, "temperature", 0.4));
        HttpHeaders headers = new HttpHeaders();
        headers.setContentType(MediaType.APPLICATION_JSON);
        HttpEntity<Map<String, Object>> entity = new HttpEntity<>(requestBody, headers);

        for (int attempt = 1; attempt <= 2; attempt++) {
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
                log.warn("Gemini lỗi {} (lần {}/2), thử lại...", e.getStatusCode(), attempt);
                try {
                    Thread.sleep(1000L);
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