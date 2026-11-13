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
import java.util.regex.Pattern;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class ChatService {

    private static final Logger log = LoggerFactory.getLogger(ChatService.class);
    private static final String FALLBACK =
            "Dạ, hiện tại trợ lý đang bận một chút, bạn vui lòng thử lại sau ít phút nhé!";
    private static final int MAX_HISTORY = 6;
    private static final int MAX_HISTORY_TEXT = 400;

    private static final String SYSTEM_PROMPT =
            "Bạn là trợ lý AI thân thiện của cửa hàng sách BookStore, trò chuyện như một cộng sự thực sự. "
                    + "Luôn trả lời bằng tiếng Việt, tự nhiên, ngắn gọn (tối đa 3 câu; có thể 4 đến 5 câu khi khách hỏi chi tiết về một cuốn), nhớ ngữ cảnh các câu trước. "
                    + "Bạn chào hỏi và trò chuyện bình thường về mọi chủ đề, không cần nhắc đến sách nếu khách không hỏi. "
                    + "Bạn KHÔNG có dữ liệu thời gian thực (thời tiết, giá vàng, tin tức, tỷ số): nếu được hỏi, hãy nói thật là "
                    + "bạn không xem được thông tin trực tiếp và gợi ý khách tra cứu nguồn phù hợp, tuyệt đối không bịa số liệu. "
                    + "Bạn KHÔNG thể đặt hàng, giữ hàng hay ghi nhận đơn. Nếu khách muốn mua, hãy hướng dẫn bấm vào thẻ sách để mở trang chi tiết và thêm vào giỏ hàng. "
                    + "Khi tin nhắn có phần [Dữ liệu cửa hàng]: chỉ nhắc đến các cuốn sách trong đó, giá phải đúng như danh sách, "
                    + "không bịa sách, giá hay nội dung; thiếu thông tin thì nói chưa có thông tin. "
                    + "Nếu khách hỏi cuốn nào rẻ nhất, nên mua cuốn nào, hãy chọn rõ ràng một cuốn kèm lý do ngắn. "
                    + "Nếu khách hỏi muốn biết thêm về cuốn nào, hãy đưa thông tin cuốn đó và gửi kèm thẻ sách. "
                    + "Nếu là gợi ý sách mới thì nêu tên sách kèm một ý ngắn vì sao phù hợp, không cần liệt kê giá vì giao diện đã hiện thẻ sách.";

    // Câu hỏi nối tiếp về các sách vừa gợi ý
    private static final Pattern FOLLOW_UP = Pattern.compile(
            "(rẻ nhất|đắt nhất|rẻ hơn|đắt hơn|cuốn nào|quyển nào|nên mua|nên chọn|nên đọc|so sánh|"
                    + "cuốn đầu|cuốn thứ|cuốn cuối|cuốn này|cuốn đó|quyển đó|quyển này|giá bao nhiêu|bao nhiêu tiền|"
                    + "tóm tắt|nội dung|tác giả|khác nhau|chọn giúp|chọn cho)");

    // Có từ khóa tìm sách thì hạ ngưỡng
    private static final Pattern BOOK_WORDS = Pattern.compile(
            "(sách|truyện|tiểu thuyết|cuốn|quyển|tìm|gợi ý|giới thiệu|đọc|mua)");

    private final BookRepository bookRepository;
    private final GeminiEmbeddingService geminiEmbeddingService;
    private final ObjectMapper objectMapper;
    private final TransactionTemplate transactionTemplate;

    @Value("${gemini.api.key}")
    private String geminiApiKey;

    @Value("${gemini.api.chat-model:gemini-3.8-flash}")
    private String chatModel;

    // Điểm tương đồng cao nhất phải >= ngưỡng mới coi là tìm sách (xem log "Top similarity" để chỉnh)
    @Value("${chat.book-intent-threshold:0.62}")
    private double bookIntentThreshold;

    // Ngưỡng thấp hơn khi câu có từ khóa tìm sách
    @Value("${chat.book-intent-threshold-keyword:0.5}")
    private double bookIntentThresholdKeyword;

    private final ExecutorService executor = Executors.newCachedThreadPool();
    private final HttpClient httpClient = HttpClient.newBuilder()
            .connectTimeout(Duration.ofSeconds(5)).build();

    private final Map<Long, String> rawCache = new ConcurrentHashMap<>();
    private final Map<Long, List<Double>> vectorCache = new ConcurrentHashMap<>();
    private final Map<String, List<Double>> queryCache = new ConcurrentHashMap<>();

    private record BookSimilarity(Book book, double similarity) {}

    /** role: "user" hoặc "bot"; bookIds: sách bot đã gợi ý trong tin đó. */
    public record HistoryItem(String role, String text, List<Long> bookIds) {}

    /** context: dữ liệu cửa hàng đưa cho AI (có thể rỗng); books: thẻ sách MỚI cần hiển thị (có thể rỗng). */
    public record Retrieval(String context, List<Map<String, Object>> books) {}

    // ===================== Tiện ích =====================

    private List<Double> getBookVector(Book book) {
        String raw = book.getEmbedding();
        if (!raw.equals(rawCache.get(book.getId()))) {
            vectorCache.put(book.getId(), VectorUtils.parseVectorJson(raw, objectMapper));
            rawCache.put(book.getId(), raw);
        }
        return vectorCache.get(book.getId());
    }

    private List<Double> getQueryVector(String text) {
        String key = text.trim().toLowerCase();
        List<Double> cached = queryCache.get(key);
        if (cached != null) return cached;
        List<Double> vec = geminiEmbeddingService.getEmbedding(text);
        if (vec != null && !vec.isEmpty()) {
            if (queryCache.size() > 500) queryCache.clear();
            queryCache.put(key, vec);
        }
        return vec;
    }

    private String truncate(String s, int max) {
        return s.length() > max ? s.substring(0, max) + "..." : s;
    }

    private List<HistoryItem> cleanHistory(List<HistoryItem> history) {
        if (history == null || history.isEmpty()) return List.of();
        List<HistoryItem> valid = history.stream()
                .filter(h -> h != null && h.text() != null && !h.text().isBlank())
                .collect(Collectors.toList());
        return valid.subList(Math.max(0, valid.size() - MAX_HISTORY), valid.size());
    }

    private String lastUserText(List<HistoryItem> history) {
        for (int i = history.size() - 1; i >= 0; i--) {
            if ("user".equals(history.get(i).role())) return history.get(i).text();
        }
        return null;
    }

    private List<Long> lastBotBookIds(List<HistoryItem> history) {
        List<Long> fallback = List.of();
        for (int i = history.size() - 1; i >= 0; i--) {
            HistoryItem h = history.get(i);
            if ("bot".equals(h.role()) && h.bookIds() != null && !h.bookIds().isEmpty()) {
                List<Long> ids = h.bookIds().stream().limit(8).collect(Collectors.toList());
                if (ids.size() > 1) return ids;          // danh sách gợi ý đầy đủ gần nhất
                if (fallback.isEmpty()) fallback = ids;  // tin chỉ có 1 thẻ (focus)
            }
        }
        return fallback;
    }

    /** Câu xã giao ngắn: không cần tìm sách. */
    private boolean looksLikeSmallTalk(String msg) {
        String m = msg.trim().toLowerCase().replaceAll("[!?.,~]+$", "");
        if (m.length() > 25) return false;
        String[] smallTalk = {"hi", "hello", "hey", "alo", "xin chào", "chào", "chào bạn", "ê", "yo",
                "bạn khỏe không", "bạn khoẻ không", "khỏe không", "cảm ơn", "cám ơn", "thanks",
                "thank you", "ok", "oke", "okie", "bạn là ai", "bạn tên gì", "tạm biệt", "bye", "haha", "hihi"};
        for (String s : smallTalk) {
            if (m.equals(s) || m.startsWith(s + " ")) return true;
        }
        return false;
    }

    private String normalize(String s) {
        String n = java.text.Normalizer.normalize(s.toLowerCase(), java.text.Normalizer.Form.NFD)
                .replaceAll("\\p{M}+", "")
                .replace('đ', 'd');
        return n.replaceAll("\\s+", " ").trim();
    }

    private static final String[][] ORDINALS = {
            {"dau tien", "thu nhat", "cuon 1", "quyen 1", "cuon dau", "quyen dau"},
            {"thu hai", "cuon 2", "quyen 2"},
            {"thu ba", "cuon 3", "quyen 3"},
            {"thu tu", "cuon 4", "quyen 4"}
    };

    /** Tìm các sách (trong danh sách vừa gợi ý) mà khách nhắc tên hoặc nhắc thứ tự. */
    private List<Book> findMentioned(List<Long> prevIds, String lowerMsg) {
        String msg = normalize(lowerMsg);
        Map<Long, Book> byId = new HashMap<>();
        for (Book b : bookRepository.findAllById(prevIds)) byId.put(b.getId(), b);

        List<Book> matched = new ArrayList<>();
        for (int i = 0; i < prevIds.size(); i++) {
            Book b = byId.get(prevIds.get(i));
            if (b == null) continue;

            String shortTitle = normalize(b.getTitle().split("[(:\\-–]")[0]);
            boolean byTitle = shortTitle.length() >= 4 && msg.contains(shortTitle);

            boolean byOrdinal = false;
            if (i < ORDINALS.length) {
                for (String o : ORDINALS[i]) {
                    if (msg.contains(o)) { byOrdinal = true; break; }
                }
            }
            if (byTitle || byOrdinal) matched.add(b);
        }
        return matched;
    }

    private String detailLine(Book b) {
        String price = b.getSalePrice() != null ? b.getSalePrice().toPlainString() + " VNĐ" : "đang cập nhật";
        String desc = b.getDescription() != null ? truncate(b.getDescription(), 1500) : "chưa có mô tả";
        return String.format("- %s | giá %s | số trang: %s | năm xuất bản: %s | tồn kho: %s\n  Mô tả: %s\n",
                b.getTitle(), price,
                b.getPages() != null ? b.getPages() : "chưa rõ",
                b.getPublicationYear() != null ? b.getPublicationYear() : "chưa rõ",
                b.getStockQuantity() != null ? b.getStockQuantity() : "chưa rõ",
                desc);
    }

    private String bookLine(Book b, int descMax) {
        String price = b.getSalePrice() != null ? b.getSalePrice().toPlainString() + " VNĐ" : "đang cập nhật";
        String desc = b.getDescription() != null ? truncate(b.getDescription(), descMax) : "chưa có mô tả";
        return String.format("- %s | giá %s | %s\n", b.getTitle(), price, desc);
    }

    private Map<String, Object> toDto(Book b) {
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
        return dto;
    }

    // ===================== Phân loại + tìm sách =====================

    public Retrieval retrieve(String userMessage, List<HistoryItem> history) {
        String lower = userMessage.trim().toLowerCase();

        // 1) Xã giao: không tìm sách
        if (looksLikeSmallTalk(lower)) {
            log.info("Small talk: '{}'", userMessage);
            return new Retrieval("", new ArrayList<>());
        }

        // 1b) Khách nhắc tên/thứ tự một cuốn đã gợi ý: chỉ tập trung vào cuốn đó, hiện lại đúng thẻ cuốn đó
        List<Long> prevIdsFocus = lastBotBookIds(history);
        if (!prevIdsFocus.isEmpty()) {
            Retrieval focusResult = transactionTemplate.execute(status -> {
                List<Book> focused = findMentioned(prevIdsFocus, lower);
                if (focused.isEmpty()) return null;

                StringBuilder ctx = new StringBuilder(
                        "Khách đang hỏi chi tiết về các cuốn sau. Chỉ tập trung vào chúng, dựa vào mô tả bên dưới, "
                                + "không giới thiệu sách khác:\n");
                List<Map<String, Object>> dtos = new ArrayList<>();
                for (Book b : focused) {
                    ctx.append(detailLine(b));
                    dtos.add(toDto(b));
                }
                return new Retrieval(ctx.toString(), dtos);
            });
            if (focusResult != null) {
                log.info("Focus {} cuốn: '{}'", focusResult.books().size(), userMessage);
                return focusResult;
            }
        }

        // 2) Hỏi nối tiếp về sách vừa gợi ý: đưa sách cũ làm dữ liệu, không hiện thẻ mới
        List<Long> prevIds = lastBotBookIds(history);
        if (!prevIds.isEmpty() && lower.length() < 80 && FOLLOW_UP.matcher(lower).find()) {
            log.info("Follow-up về {} sách trước: '{}'", prevIds.size(), userMessage);
            return transactionTemplate.execute(status -> {
                StringBuilder ctx = new StringBuilder("Các sách đã gợi ý cho khách ở lượt trước:\n");
                for (Book b : bookRepository.findAllById(prevIds)) ctx.append(bookLine(b, 150));
                return new Retrieval(ctx.toString(), new ArrayList<>());
            });
        }

        // 3) Tìm sách bằng vector. Câu ngắn thì ghép với câu trước để hiểu ngữ cảnh
        String embedText = userMessage;
        String lastUser = lastUserText(history);
        if (lastUser != null && userMessage.trim().split("\\s+").length < 4) {
            embedText = lastUser + ". " + userMessage;
        }
        List<Double> queryVector = getQueryVector(embedText);
        if (queryVector == null || queryVector.isEmpty()) {
            return new Retrieval("", new ArrayList<>());
        }

        double threshold = BOOK_WORDS.matcher(lower).find() ? bookIntentThresholdKeyword : bookIntentThreshold;

        return transactionTemplate.execute(status -> {
            List<Book> allBooks = bookRepository.findAll();
            List<BookSimilarity> relevant = new ArrayList<>();
            for (Book book : allBooks) {
                if (book.getEmbedding() != null && !book.getEmbedding().isBlank()) {
                    double sim = VectorUtils.cosineSimilarity(queryVector, getBookVector(book));
                    relevant.add(new BookSimilarity(book, sim));
                }
            }
            relevant.sort((a, b) -> Double.compare(b.similarity(), a.similarity()));

            double topSim = relevant.isEmpty() ? 0 : relevant.get(0).similarity();
            log.info("Top similarity cho '{}' = {} (ngưỡng {})", userMessage, topSim, threshold);

            if (relevant.isEmpty() || topSim < threshold) {
                return new Retrieval("", new ArrayList<>());
            }

            List<Book> top = relevant.stream()
                    .filter(r -> r.similarity() >= 0.3)
                    .limit(4)
                    .map(BookSimilarity::book)
                    .collect(Collectors.toList());

            StringBuilder ctx = new StringBuilder("Sách tìm được trong cửa hàng:\n");
            List<Map<String, Object>> dtos = new ArrayList<>();
            for (Book b : top) {
                ctx.append(bookLine(b, 200));
                dtos.add(toDto(b));
            }
            return new Retrieval(ctx.toString(), dtos);
        });
    }

    // ===================== Dựng request Gemini =====================

    private Map<String, Object> buildRequestBody(Retrieval r, String userMessage, List<HistoryItem> history) {
        // Gom thành các lượt xen kẽ user/model, bắt đầu bằng user
        List<String[]> turns = new ArrayList<>();
        for (HistoryItem h : history) {
            String role = "user".equals(h.role()) ? "user" : "model";
            String text = truncate(h.text(), MAX_HISTORY_TEXT);
            addTurn(turns, role, text);
        }
        String current = r.context().isEmpty()
                ? userMessage
                : "[Dữ liệu cửa hàng]\n" + r.context() + "\n[Khách nói]\n" + userMessage;
        addTurn(turns, "user", current);

        List<Map<String, Object>> contents = new ArrayList<>();
        for (String[] t : turns) {
            contents.add(Map.of("role", t[0], "parts", List.of(Map.of("text", t[1]))));
        }

        Map<String, Object> body = new HashMap<>();
        body.put("systemInstruction", Map.of("parts", List.of(Map.of("text", SYSTEM_PROMPT))));
        body.put("contents", contents);
        body.put("generationConfig", Map.of("maxOutputTokens", 1024, "temperature", 0.7));
        return body;
    }

    private void addTurn(List<String[]> turns, String role, String text) {
        if (turns.isEmpty() && role.equals("model")) return; // phải bắt đầu bằng user
        if (!turns.isEmpty() && turns.get(turns.size() - 1)[0].equals(role)) {
            String[] last = turns.get(turns.size() - 1);
            last[1] = last[1] + "\n" + text; // gộp 2 lượt cùng vai
        } else {
            turns.add(new String[]{role, text});
        }
    }

    // ===================== Streaming =====================

    private void sendEvent(SseEmitter emitter, String name, Object data) {
        try {
            emitter.send(SseEmitter.event().name(name).data(objectMapper.writeValueAsString(data)));
        } catch (Exception e) {
            throw new RuntimeException(e);
        }
    }

    public void streamChat(String userMessage, List<HistoryItem> rawHistory, SseEmitter emitter) {
        executor.execute(() -> {
            try {
                long t0 = System.currentTimeMillis();
                List<HistoryItem> history = cleanHistory(rawHistory);
                Retrieval retrieval = retrieve(userMessage, history);
                long t1 = System.currentTimeMillis();

                // 1) Stream câu trả lời trước
                boolean ok = streamGemini(buildRequestBody(retrieval, userMessage, history), emitter);
                if (!ok) sendEvent(emitter, "token", Map.of("t", FALLBACK));

                // 2) Trả lời xong mới hiện thẻ sách (chỉ khi có sách mới)
                if (!retrieval.books().isEmpty()) {
                    sendEvent(emitter, "books", retrieval.books());
                }

                sendEvent(emitter, "done", Map.of());
                emitter.complete();
                log.info("Chat stream: retrieve={}ms, total={}ms, history={}, cards={}",
                        t1 - t0, System.currentTimeMillis() - t0, history.size(), retrieval.books().size());
            } catch (Exception e) {
                log.error("Lỗi stream chat: {}", e.getMessage());
                emitter.completeWithError(e);
            }
        });
    }

    private boolean streamGemini(Map<String, Object> body, SseEmitter emitter) {
        try {
            String url = "https://generativelanguage.googleapis.com/v1beta/models/" + chatModel
                    + ":streamGenerateContent?alt=sse&key=" + geminiApiKey;
            HttpRequest request = HttpRequest.newBuilder(URI.create(url))
                    .timeout(Duration.ofSeconds(30))
                    .header("Content-Type", "application/json")
                    .POST(HttpRequest.BodyPublishers.ofString(objectMapper.writeValueAsString(body)))
                    .build();

            HttpResponse<java.util.stream.Stream<String>> response =
                    httpClient.send(request, HttpResponse.BodyHandlers.ofLines());

            if (response.statusCode() != 200) {
                String err = response.body().limit(20).collect(Collectors.joining("\n"));
                log.warn("Gemini stream trả {}: {}", response.statusCode(), err);
                return false;
            }

            boolean[] gotText = {false};
            response.body().forEach(line -> {
                if (!line.startsWith("data:")) return;
                try {
                    JsonNode node = objectMapper.readTree(line.substring(5).trim());
                    for (JsonNode part : node.path("candidates").path(0).path("content").path("parts")) {
                        String text = part.path("text").asText("");
                        if (!text.isEmpty()) {
                            gotText[0] = true;
                            sendEvent(emitter, "token", Map.of("t", text));
                        }
                    }
                } catch (Exception e) {
                    throw new RuntimeException(e);
                }
            });
            if (!gotText[0]) log.warn("Gemini stream trả 200 nhưng không có chữ (có thể hết token do thinking)");
            return gotText[0];
        } catch (Exception e) {
            log.error("Lỗi Gemini stream: {}", e.getMessage());
            return false;
        }
    }

    // ===================== Không stream =====================

    public Map<String, Object> processUserQuery(String userMessage, List<HistoryItem> rawHistory) {
        List<HistoryItem> history = cleanHistory(rawHistory);
        Retrieval retrieval = retrieve(userMessage, history);
        String reply = callGeminiGenerateContent(buildRequestBody(retrieval, userMessage, history));

        Map<String, Object> result = new HashMap<>();
        result.put("reply", reply);
        result.put("books", retrieval.books());
        return result;
    }

    private String callGeminiGenerateContent(Map<String, Object> body) {
        SimpleClientHttpRequestFactory factory = new SimpleClientHttpRequestFactory();
        factory.setConnectTimeout(Duration.ofSeconds(5));
        factory.setReadTimeout(Duration.ofSeconds(30));
        RestTemplate restTemplate = new RestTemplate(factory);

        String url = "https://generativelanguage.googleapis.com/v1beta/models/" + chatModel
                + ":generateContent?key=" + geminiApiKey;
        HttpHeaders headers = new HttpHeaders();
        headers.setContentType(MediaType.APPLICATION_JSON);
        HttpEntity<Map<String, Object>> entity = new HttpEntity<>(body, headers);

        for (int attempt = 1; attempt <= 2; attempt++) {
            try {
                ResponseEntity<Map> response = restTemplate.postForEntity(url, entity, Map.class);
                if (response.getBody() != null) {
                    List<?> candidates = (List<?>) response.getBody().get("candidates");
                    if (candidates != null && !candidates.isEmpty()) {
                        Map<?, ?> content = (Map<?, ?>) ((Map<?, ?>) candidates.get(0)).get("content");
                        List<?> parts = content == null ? null : (List<?>) content.get("parts");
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