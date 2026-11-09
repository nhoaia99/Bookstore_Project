package be.web_ban_sach.service;

import be.web_ban_sach.entity.Book;
import be.web_ban_sach.entity.BookImage;
import be.web_ban_sach.repository.BookRepository;
import be.web_ban_sach.util.VectorUtils;
import com.fasterxml.jackson.databind.JsonNode;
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
import org.springframework.web.servlet.mvc.method.annotation.SseEmitter;

import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.time.Duration;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class ChatService {

    private static final Logger log = LoggerFactory.getLogger(ChatService.class);
    private static final String FALLBACK =
            "Dạ, hiện tại tư vấn viên AI đang bận một chút, bạn có thể tham khảo các sách gợi ý bên dưới nhé!";
    // Độ tương đồng thấp hơn ngưỡng này => coi là trò chuyện chung, không phải tìm sách
    private static final double BOOK_INTENT_THRESHOLD = 0.55;
    private final BookRepository bookRepository;
    private final GeminiEmbeddingService geminiEmbeddingService;
    private final ObjectMapper objectMapper;
    private final TransactionTemplate transactionTemplate;

    @Value("${gemini.api.key}")
    private String geminiApiKey;

    @Value("${gemini.api.chat-model:gemini-3.8-flash}")
    private String chatModel;

    private final ExecutorService executor = Executors.newCachedThreadPool();
    private final HttpClient httpClient = HttpClient.newBuilder()
            .connectTimeout(Duration.ofSeconds(5)).build();

    // Cache vector sách và vector câu hỏi
    private final Map<Long, String> rawCache = new ConcurrentHashMap<>();
    private final Map<Long, List<Double>> vectorCache = new ConcurrentHashMap<>();
    private final Map<String, List<Double>> queryCache = new ConcurrentHashMap<>();

    private record BookSimilarity(Book book, double similarity) {}

    public record Retrieval(String context, List<Map<String, Object>> books) {}

    private List<Double> getBookVector(Book book) {
        String raw = book.getEmbedding();
        if (!raw.equals(rawCache.get(book.getId()))) {
            vectorCache.put(book.getId(), VectorUtils.parseVectorJson(raw, objectMapper));
            rawCache.put(book.getId(), raw);
        }
        return vectorCache.get(book.getId());
    }

    private List<Double> getQueryVector(String message) {
        String key = message.trim().toLowerCase();
        List<Double> cached = queryCache.get(key);
        if (cached != null) return cached;
        List<Double> vec = geminiEmbeddingService.getEmbedding(message);
        if (vec != null && !vec.isEmpty()) {
            if (queryCache.size() > 500) queryCache.clear();
            queryCache.put(key, vec);
        }
        return vec;
    }

    /** Embed câu hỏi + tìm sách liên quan + dựng context/DTO. */
    public Retrieval retrieve(String userMessage) {
        List<Double> queryVector = getQueryVector(userMessage);

        return transactionTemplate.execute(status -> {
            List<Book> allBooks = bookRepository.findAll();
            List<BookSimilarity> relevant = new ArrayList<>();

            if (queryVector != null && !queryVector.isEmpty()) {
                for (Book book : allBooks) {
                    if (book.getEmbedding() != null && !book.getEmbedding().isBlank()) {
                        double sim = VectorUtils.cosineSimilarity(queryVector, getBookVector(book));
                        if (sim > 0.3) relevant.add(new BookSimilarity(book, sim));
                    }
                }
                relevant.sort((a, b) -> Double.compare(b.similarity(), a.similarity()));
            }

            List<Book> top = relevant.stream().limit(4).map(BookSimilarity::book).collect(Collectors.toList());
            if (top.isEmpty()) top = allBooks.stream().limit(4).collect(Collectors.toList());

            StringBuilder context = new StringBuilder("Sách hiện có:\n");
            List<Map<String, Object>> dtos = new ArrayList<>();

            for (Book b : top) {
                String desc = b.getDescription() != null ? b.getDescription() : "Chưa có mô tả";
                if (desc.length() > 200) desc = desc.substring(0, 200) + "...";
                context.append(String.format("- %s: %s\n", b.getTitle(), desc));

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
    }

    private String buildPrompt(Retrieval r, String userMessage) {
        return r.context()
                + "\nKhách hỏi: \"" + userMessage + "\"\n"
                + "Bạn là nhân viên tư vấn của BookStore. Trả lời thân thiện, tối đa 2 câu, "
                + "không liệt kê, không nhắc giá. CHỈ gợi ý sách có trong danh sách trên.";
    }

    private Map<String, Object> buildRequestBody(String prompt) {
        // Nếu model hỗ trợ, thêm "thinkingConfig" vào generationConfig để tắt/giảm suy luận
        return Map.of(
                "contents", List.of(Map.of("parts", List.of(Map.of("text", prompt)))),
                "generationConfig", Map.of("maxOutputTokens", 300, "temperature", 0.4));
    }

    // ===================== Streaming =====================

    public void streamChat(String userMessage, SseEmitter emitter) {
        executor.execute(() -> {
            try {
                long t0 = System.currentTimeMillis();
                Retrieval retrieval = retrieve(userMessage);
                long t1 = System.currentTimeMillis();

                // 1) Gửi thẻ sách ngay
                emitter.send(SseEmitter.event().name("books")
                        .data(objectMapper.writeValueAsString(retrieval.books())));

                // 2) Stream câu trả lời
                boolean ok = streamGemini(buildPrompt(retrieval, userMessage), emitter);
                if (!ok) {
                    emitter.send(SseEmitter.event().name("token")
                            .data(objectMapper.writeValueAsString(Map.of("t", FALLBACK))));
                }
                emitter.send(SseEmitter.event().name("done").data("{}"));
                emitter.complete();
                log.info("Chat stream: retrieve={}ms, total={}ms", t1 - t0, System.currentTimeMillis() - t0);
            } catch (Exception e) {
                log.error("Lỗi stream chat: {}", e.getMessage());
                emitter.completeWithError(e);
            }
        });
    }

    private boolean streamGemini(String prompt, SseEmitter emitter) {
        try {
            String url = "https://generativelanguage.googleapis.com/v1beta/models/" + chatModel
                    + ":streamGenerateContent?alt=sse&key=" + geminiApiKey;
            String json = objectMapper.writeValueAsString(buildRequestBody(prompt));

            HttpRequest request = HttpRequest.newBuilder(URI.create(url))
                    .timeout(Duration.ofSeconds(30))
                    .header("Content-Type", "application/json")
                    .POST(HttpRequest.BodyPublishers.ofString(json))
                    .build();

            HttpResponse<java.util.stream.Stream<String>> response =
                    httpClient.send(request, HttpResponse.BodyHandlers.ofLines());

            if (response.statusCode() != 200) {
                log.warn("Gemini stream trả {}", response.statusCode());
                response.body().close();
                return false;
            }

            boolean[] gotText = {false};
            response.body().forEach(line -> {
                if (!line.startsWith("data:")) return;
                try {
                    JsonNode node = objectMapper.readTree(line.substring(5).trim());
                    String text = node.path("candidates").path(0).path("content")
                            .path("parts").path(0).path("text").asText("");
                    if (!text.isEmpty()) {
                        gotText[0] = true;
                        emitter.send(SseEmitter.event().name("token")
                                .data(objectMapper.writeValueAsString(Map.of("t", text))));
                    }
                } catch (Exception e) {
                    throw new RuntimeException(e);
                }
            });
            return gotText[0];
        } catch (Exception e) {
            log.error("Lỗi Gemini stream: {}", e.getMessage());
            return false;
        }
    }

    // ===================== Không stream (giữ lại) =====================

    public Map<String, Object> processUserQuery(String userMessage) {
        List<Double> queryVector = geminiEmbeddingService.getEmbedding(userMessage);

        Retrieval retrieval = transactionTemplate.execute(status -> {
            List<Book> allBooks = bookRepository.findAll();
            List<BookSimilarity> relevantBooks = new ArrayList<>();

            if (queryVector != null && !queryVector.isEmpty()) {
                for (Book book : allBooks) {
                    if (book.getEmbedding() != null && !book.getEmbedding().isBlank()) {
                        double similarity = VectorUtils.cosineSimilarity(queryVector, getBookVector(book));
                        if (similarity > 0.3) {
                            relevantBooks.add(new BookSimilarity(book, similarity));
                        }
                    }
                }
                relevantBooks.sort((a, b) -> Double.compare(b.similarity(), a.similarity()));
            }

            // Không có sách đủ gần => trò chuyện chung
            boolean bookIntent = !relevantBooks.isEmpty()
                    && relevantBooks.get(0).similarity() >= BOOK_INTENT_THRESHOLD;
            if (!bookIntent) {
                return new Retrieval("", new ArrayList<>());
            }

            List<Book> top = relevantBooks.stream().limit(4).map(BookSimilarity::book).collect(Collectors.toList());

            StringBuilder context = new StringBuilder("Sách hiện có tại cửa hàng:\n");
            List<Map<String, Object>> dtos = new ArrayList<>();
            for (Book b : top) {
                String desc = b.getDescription() != null ? b.getDescription() : "Chưa có mô tả";
                if (desc.length() > 200) desc = desc.substring(0, 200) + "...";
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

        String persona = "Bạn là trợ lý AI thân thiện của cửa hàng sách BookStore. "
                + "Trả lời bằng tiếng Việt, tự nhiên, ngắn gọn (tối đa 3 câu). "
                + "Bạn có thể chào hỏi và trò chuyện bình thường về mọi chủ đề. "
                + "Bạn KHÔNG có dữ liệu thời gian thực (thời tiết, giá vàng, tin tức, tỷ số); "
                + "nếu được hỏi thì nói thật là bạn không xem được thông tin trực tiếp và gợi ý khách tra cứu nguồn phù hợp, không được bịa số liệu. ";

        String prompt;
        if (retrieval.books().isEmpty()) {
            prompt = persona
                    + "Sau khi trả lời, có thể nhẹ nhàng hỏi khách có cần tìm sách gì không (không bắt buộc).\n"
                    + "Khách nói: \"" + userMessage + "\"";
        } else {
            prompt = persona
                    + "Khách đang tìm sách. Chỉ gợi ý các cuốn có trong danh sách dưới đây, nhắc tên sách kèm một ý ngắn vì sao phù hợp, không lặp lại giá.\n"
                    + retrieval.context()
                    + "\nKhách nói: \"" + userMessage + "\"";
        }

        String aiReply = callGeminiGenerateContent(prompt);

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
        HttpHeaders headers = new HttpHeaders();
        headers.setContentType(MediaType.APPLICATION_JSON);
        HttpEntity<Map<String, Object>> entity = new HttpEntity<>(buildRequestBody(prompt), headers);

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
            } catch (Exception e) {
                log.error("Lỗi khi gọi Gemini Generate Content API: {}", e.getMessage());
                break;
            }
        }
        return FALLBACK;
    }
}