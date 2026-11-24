package be.web_ban_sach.service;

import be.web_ban_sach.entity.Book;
import be.web_ban_sach.entity.BookImage;
import be.web_ban_sach.entity.enums.BookStatus;
import be.web_ban_sach.repository.BookRepository;
import lombok.RequiredArgsConstructor;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;
import org.springframework.transaction.support.TransactionTemplate;

import java.text.Normalizer;
import java.util.*;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

/**
 * Nhận diện khi khách gõ "đặt mua ..." trong khung chat và lập ĐƠN NHÁP (sách + số lượng).
 * Chatbot KHÔNG tự tạo đơn: đơn nháp được gửi về giao diện thành phiếu xác nhận,
 * khách bấm "Xác nhận đặt hàng" thì frontend gọi POST /api/orders/checkout như trang thanh toán.
 */
@Service
@RequiredArgsConstructor
public class ChatOrderIntentService {

    private static final Logger log = LoggerFactory.getLogger(ChatOrderIntentService.class);

    /** Số lượng tối đa mỗi cuốn khi đặt qua chat */
    private static final int MAX_QUANTITY = 20;

    /** Cụm từ chắc chắn là muốn đặt hàng (so khớp trên chuỗi đã bỏ dấu) */
    private static final Pattern STRONG_ORDER = Pattern.compile(
            "\\b(dat mua|dat hang|dat cuon|dat quyen|dat sach|dat giup|dat cho (minh|toi|em)|mua ngay|chot don|len don|tao don)\\b");

    /** Cụm từ có thể là muốn mua, nhưng cần loại câu hỏi ("nên mua cuốn nào?") */
    private static final Pattern WEAK_ORDER = Pattern.compile(
            "\\b(lay cho (minh|toi|em)|cho (minh|toi|em) (mua|lay)|(minh|toi|em) (muon |can |se )?(mua|lay)|mua (cuon|quyen|sach|\\d+))\\b");

    /** Câu hỏi cách mua → để AI trả lời, không lập đơn */
    private static final Pattern HOW_TO = Pattern.compile(
            "\\b(lam sao|the nao|nhu nao|cach (dat|mua)|o dau|huong dan)\\b");

    /** Dấu hiệu câu hỏi chọn sách ("mua cuốn nào", "mua gì") */
    private static final Pattern QUESTION = Pattern.compile("(\\?|\\b(nao|gi|khong|chua)\\b)");

    /** Khách nhắc tới cuốn vừa nói ("cuốn này", "quyển đó"...) */
    private static final Pattern DEICTIC = Pattern.compile(
            "\\b(cuon|quyen|sach) (nay|do|kia|vua roi)\\b|\\bno\\b");

    private static final Pattern QTY_DIGIT = Pattern.compile("\\b(\\d{1,2})\\s*(cuon|quyen|ban|cai|bo|sach)\\b");
    private static final Pattern QTY_WORD = Pattern.compile(
            "\\b(mot|hai|ba|bon|nam|sau|bay|tam|chin|muoi)\\s+(cuon|quyen|ban|cai|bo)\\b");
    private static final Map<String, Integer> NUMBER_WORDS = Map.of(
            "mot", 1, "hai", 2, "ba", 3, "bon", 4, "nam", 5,
            "sau", 6, "bay", 7, "tam", 8, "chin", 9, "muoi", 10);

    private static final String[][] ORDINALS = {
            {"dau tien", "thu nhat", "cuon 1", "quyen 1", "cuon dau", "quyen dau"},
            {"thu hai", "cuon 2", "quyen 2"},
            {"thu ba", "cuon 3", "quyen 3"},
            {"thu tu", "cuon 4", "quyen 4"}
    };

    private final BookRepository bookRepository;
    private final TransactionTemplate transactionTemplate;

    /**
     * Kết quả xử lý một câu muốn đặt mua.
     *
     * @param reply      câu bot trả lời
     * @param draftItems các dòng của đơn nháp (rỗng nếu chưa xác định được sách)
     * @param candidates thẻ sách để khách chọn khi chưa rõ cuốn nào (có thể rỗng)
     */
    public record OrderIntentResult(String reply, List<Map<String, Object>> draftItems,
                                    List<Map<String, Object>> candidates) {
    }

    /**
     * Trả về kết quả nếu câu là ý định đặt mua, ngược lại trả về null để chatbot xử lý bình thường.
     *
     * @param recentBookIds các sách bot vừa gợi ý trong vài tin gần nhất (mới nhất trước)
     */
    public OrderIntentResult detect(String userMessage, List<Long> recentBookIds) {
        String msg = normalize(userMessage);
        if (!isOrderIntent(msg)) return null;

        return transactionTemplate.execute(status -> {
            List<Book> books = resolveBooks(msg, recentBookIds);

            if (books.isEmpty()) {
                List<Map<String, Object>> candidates = new ArrayList<>();
                for (Book b : bookRepository.findAllById(recentBookIds)) {
                    if (isOrderable(b)) candidates.add(toDto(b, 1));
                }
                String reply = candidates.isEmpty()
                        ? "Dạ, bạn muốn đặt mua cuốn nào ạ? Bạn nhắn giúp mình tên sách, ví dụ \"Đặt mua Mắt Biếc\" nhé!"
                        : "Dạ, bạn muốn đặt cuốn nào trong các cuốn dưới đây ạ? Bấm \"Đặt mua\" trên thẻ sách là mình lên đơn ngay nhé!";
                log.info("Ý định đặt mua nhưng chưa rõ sách: '{}'", userMessage);
                return new OrderIntentResult(reply, List.of(), candidates);
            }

            List<Book> available = books.stream().filter(this::isOrderable).toList();
            List<Book> soldOut = books.stream().filter(b -> !isOrderable(b)).toList();

            if (available.isEmpty()) {
                String titles = String.join(", ", soldOut.stream().map(Book::getTitle).toList());
                return new OrderIntentResult(
                        "Dạ, rất tiếc cuốn " + titles + " hiện đã hết hàng nên mình chưa lên đơn được. "
                                + "Bạn có muốn mình gợi ý cuốn tương tự không ạ?",
                        List.of(), List.of());
            }

            int quantity = available.size() == 1 ? parseQuantity(msg) : 1;
            List<Map<String, Object>> items = new ArrayList<>();
            for (Book b : available) {
                int stock = b.getStockQuantity() != null ? b.getStockQuantity() : 0;
                items.add(toDto(b, Math.min(quantity, Math.min(stock, MAX_QUANTITY))));
            }

            StringBuilder reply = new StringBuilder(
                    "Dạ, mình đã lên phiếu đặt hàng cho bạn rồi ạ! Bấm \"Đặt nhanh\" để giao về địa chỉ mặc định "
                            + "và trả tiền khi nhận hàng, hoặc \"Thanh toán chi tiết\" để chọn địa chỉ, cách thanh toán, mã giảm giá nhé.");
            if (!soldOut.isEmpty()) {
                reply.append(" (Cuốn ")
                        .append(String.join(", ", soldOut.stream().map(Book::getTitle).toList()))
                        .append(" đã hết hàng nên mình chưa thêm vào đơn.)");
            }
            log.info("Lập đơn nháp qua chat: {} cuốn từ câu '{}'", items.size(), userMessage);
            return new OrderIntentResult(reply.toString(), items, List.of());
        });
    }

    // ===================== Nhận diện =====================

    private boolean isOrderIntent(String msg) {
        if (HOW_TO.matcher(msg).find()) return false;
        if (STRONG_ORDER.matcher(msg).find()) return true;
        return WEAK_ORDER.matcher(msg).find() && !QUESTION.matcher(msg).find();
    }

    /**
     * Xác định sách khách muốn đặt, theo thứ tự ưu tiên:
     * 1. Sách vừa gợi ý mà khách nhắc tên hoặc thứ tự ("cuốn thứ hai")
     * 2. Tên sách (bất kỳ cuốn nào trong cửa hàng) xuất hiện trong câu
     * 3. "Cuốn này / cuốn đó" hoặc không nhắc tên mà bot vừa gợi ý đúng 1 cuốn → cuốn đó
     */
    private List<Book> resolveBooks(String msg, List<Long> recentBookIds) {
        List<Book> recent = new ArrayList<>();
        Map<Long, Book> byId = new HashMap<>();
        for (Book b : bookRepository.findAllById(recentBookIds)) byId.put(b.getId(), b);
        for (Long id : recentBookIds) {
            if (byId.containsKey(id)) recent.add(byId.get(id));
        }

        // 1. Nhắc tên / thứ tự trong các sách vừa gợi ý
        List<Book> mentioned = new ArrayList<>();
        for (int i = 0; i < recent.size(); i++) {
            Book b = recent.get(i);
            boolean byOrdinal = false;
            if (i < ORDINALS.length) {
                for (String o : ORDINALS[i]) {
                    if (msg.contains(o)) {
                        byOrdinal = true;
                        break;
                    }
                }
            }
            if (titleMentioned(b, msg) || byOrdinal) mentioned.add(b);
        }
        if (!mentioned.isEmpty()) return mentioned;

        // 2. Tên sách bất kỳ trong cửa hàng (ưu tiên tên dài hơn để "Clean Code" không lẫn với sách ngắn hơn)
        List<Book> byTitle = new ArrayList<>();
        for (Book b : bookRepository.findAll()) {
            if (titleMentioned(b, msg)) byTitle.add(b);
        }
        if (!byTitle.isEmpty()) {
            byTitle.sort(Comparator.comparingInt((Book b) -> shortTitle(b).length()).reversed());
            List<Book> result = new ArrayList<>();
            for (Book b : byTitle) {
                // bỏ cuốn có tên nằm trọn trong tên cuốn đã chọn (vd "Clean" trong "Clean Code")
                boolean covered = result.stream().anyMatch(r -> shortTitle(r).contains(shortTitle(b)));
                if (!covered) result.add(b);
            }
            return result;
        }

        // 3. "Cuốn này" hoặc bot vừa gợi ý đúng 1 cuốn
        if (!recent.isEmpty() && (DEICTIC.matcher(msg).find() || recent.size() == 1)) {
            return List.of(recent.get(0));
        }
        return List.of();
    }

    private boolean titleMentioned(Book b, String msg) {
        String full = normalize(b.getTitle());
        String shortT = shortTitle(b);
        return (shortT.length() >= 4 && msg.contains(shortT)) || (full.length() >= 4 && msg.contains(full));
    }

    /** Phần tên chính trước dấu ( : - , ví dụ "Clean Code: A Handbook..." → "clean code" */
    private String shortTitle(Book b) {
        return normalize(b.getTitle().split("[(:\\-–]")[0]);
    }

    private int parseQuantity(String msg) {
        Matcher digit = QTY_DIGIT.matcher(msg);
        if (digit.find()) return clampQuantity(Integer.parseInt(digit.group(1)));
        Matcher word = QTY_WORD.matcher(msg);
        if (word.find()) return clampQuantity(NUMBER_WORDS.getOrDefault(word.group(1), 1));
        return 1;
    }

    private int clampQuantity(int q) {
        return Math.max(1, Math.min(q, MAX_QUANTITY));
    }

    private boolean isOrderable(Book b) {
        return b.getStatus() == BookStatus.published
                && b.getStockQuantity() != null && b.getStockQuantity() > 0;
    }

    private Map<String, Object> toDto(Book b, int quantity) {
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
        dto.put("originalPrice", b.getOriginalPrice());
        dto.put("imageUrl", thumb);
        dto.put("stock", b.getStockQuantity());
        dto.put("quantity", quantity);
        return dto;
    }

    private static String normalize(String s) {
        String n = Normalizer.normalize(s.toLowerCase(), Normalizer.Form.NFD)
                .replaceAll("\\p{M}+", "")
                .replace('đ', 'd');
        return n.replaceAll("[^a-z0-9?]+", " ").replaceAll("\\s+", " ").trim();
    }
}
