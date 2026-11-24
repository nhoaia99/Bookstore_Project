package be.web_ban_sach.service;

import be.web_ban_sach.dto.response.OrderDetailResponse;
import be.web_ban_sach.dto.response.OrderItemResponse;
import be.web_ban_sach.dto.response.OrderSummaryResponse;
import be.web_ban_sach.dto.response.PageResponse;
import be.web_ban_sach.entity.enums.OrderStatus;
import be.web_ban_sach.entity.enums.PaymentMethod;
import be.web_ban_sach.entity.enums.PaymentStatus;
import lombok.RequiredArgsConstructor;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;
import org.springframework.util.StringUtils;

import java.text.Normalizer;
import java.time.format.DateTimeFormatter;
import java.util.*;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

/**
 * Tra cứu đơn hàng qua khung chat ("đơn của mình tới đâu rồi?", "kiểm tra đơn ORD-...").
 *
 * Bảo mật: chat là API công khai và email khách do trình duyệt gửi lên nên KHÔNG được tin.
 * - Khách đã đăng nhập: nhận diện bằng token (userId lấy ở Controller), chỉ xem được đơn của chính mình.
 * - Khách vãng lai: bắt buộc nhắn kèm MÃ ĐƠN + SỐ ĐIỆN THOẠI đặt hàng (giống trang Tra cứu đơn).
 */
@Service
@RequiredArgsConstructor
public class ChatOrderLookupService {

    private static final Logger log = LoggerFactory.getLogger(ChatOrderLookupService.class);

    /** Số đơn gần nhất hiển thị khi khách không nói mã đơn */
    private static final int RECENT_LIMIT = 3;

    /** Câu hỏi về đơn hàng (so khớp trên chuỗi đã bỏ dấu) */
    private static final Pattern LOOKUP_INTENT = Pattern.compile(
            "\\b(don hang|don cua (minh|toi|em)|don (minh|toi|em) (dat|mua)|ma don|kiem tra don|tra cuu don|xem don"
                    + "|tinh trang don|trang thai don|don (toi|den) dau|don giao (toi|den) dau|giao (toi|den) dau"
                    + "|bao gio (giao|nhan duoc|toi)|da giao chua|ship (toi|den) dau|don .{0,20}(chua giao|chua nhan|o dau))\\b");

    /** Mã đơn dạng ORD-20261123-84661 */
    private static final Pattern ORDER_CODE = Pattern.compile("\\b(ord-\\d{8}-\\d+)\\b", Pattern.CASE_INSENSITIVE);
    private static final Pattern PHONE = Pattern.compile("(?<!\\d)(0\\d{9}|\\+84\\d{9})(?!\\d)");

    private static final DateTimeFormatter DATE_FORMAT = DateTimeFormatter.ofPattern("dd/MM/yyyy HH:mm");

    private final OrderService orderService;

    /**
     * @param reply  câu bot trả lời
     * @param orders thẻ đơn hàng hiển thị trong chat (có thể rỗng)
     */
    public record LookupResult(String reply, List<Map<String, Object>> orders) {
    }

    /**
     * Trả về kết quả nếu câu là hỏi về đơn hàng, ngược lại null để chatbot xử lý bình thường.
     *
     * @param userId ID khách đã đăng nhập (lấy từ token), null nếu là khách vãng lai
     */
    public LookupResult detect(String userMessage, Long userId) {
        String msg = normalize(userMessage);
        Matcher codeMatcher = ORDER_CODE.matcher(userMessage);
        String orderCode = codeMatcher.find() ? codeMatcher.group(1).toUpperCase() : null;

        if (orderCode == null && !LOOKUP_INTENT.matcher(msg).find()) return null;

        log.info("Tra cứu đơn qua chat: code={}, loggedIn={}", orderCode, userId != null);
        return userId != null ? lookupForUser(userId, orderCode) : lookupForGuest(userMessage, orderCode);
    }

    // ===================== Khách đã đăng nhập =====================

    private LookupResult lookupForUser(Long userId, String orderCode) {
        if (orderCode != null) {
            try {
                OrderDetailResponse order = orderService.getOrderDetailByIdOrCode(userId, orderCode, false);
                return new LookupResult(describe(order), List.of(toCard(order)));
            } catch (RuntimeException e) {
                return new LookupResult("Dạ, mình không tìm thấy đơn " + orderCode + " trong tài khoản của bạn. "
                        + "Bạn kiểm tra lại mã đơn giúp mình nhé, hoặc nhắn \"đơn hàng của tôi\" để xem các đơn gần đây.",
                        List.of());
            }
        }

        PageResponse<OrderSummaryResponse> page = orderService.getMyOrders(userId, null, 0, RECENT_LIMIT);
        List<OrderSummaryResponse> recent = page != null && page.getContent() != null ? page.getContent() : List.of();
        if (recent.isEmpty()) {
            return new LookupResult("Dạ, tài khoản của bạn chưa có đơn hàng nào. "
                    + "Bạn cần mình gợi ý vài cuốn sách hay không ạ?", List.of());
        }

        List<Map<String, Object>> cards = new ArrayList<>();
        for (OrderSummaryResponse summary : recent) {
            try {
                cards.add(toCard(orderService.getOrderDetailByIdOrCode(userId, summary.getOrderCode(), false)));
            } catch (RuntimeException e) {
                log.warn("Không đọc được đơn {}: {}", summary.getOrderCode(), e.getMessage());
            }
        }

        String reply = cards.size() == 1
                ? describe(orderService.getOrderDetailByIdOrCode(userId, recent.get(0).getOrderCode(), false))
                : "Dạ, đây là " + cards.size() + " đơn gần nhất của bạn ạ. "
                  + "Bạn muốn hỏi kỹ đơn nào thì nhắn mã đơn cho mình nhé!";
        return new LookupResult(reply, cards);
    }

    // ===================== Khách vãng lai =====================

    private LookupResult lookupForGuest(String userMessage, String orderCode) {
        // Bỏ mã đơn ra trước (để chữ số của mã không dính vào số điện thoại), rồi bỏ khoảng trắng/dấu chấm
        // để nhận cả kiểu viết "0987 654 321" hoặc "0987.654.321"
        String withoutCode = ORDER_CODE.matcher(userMessage).replaceAll(" ");
        Matcher phoneMatcher = PHONE.matcher(withoutCode.replaceAll("(?<=\\d)[\\s.]+(?=\\d)", ""));
        String phone = phoneMatcher.find() ? phoneMatcher.group(1) : null;

        if (orderCode == null || phone == null) {
            return new LookupResult("Dạ, bạn đăng nhập để mình xem các đơn của bạn ngay nhé. "
                    + "Nếu chưa đăng nhập, bạn nhắn giúp mình MÃ ĐƠN kèm SỐ ĐIỆN THOẠI đặt hàng, "
                    + "ví dụ: \"ORD-20261123-12345 0987654321\".", List.of());
        }

        try {
            OrderDetailResponse order = orderService.trackOrder(orderCode, phone);
            return new LookupResult(describe(order), List.of(toCard(order)));
        } catch (RuntimeException e) {
            // Không nói rõ sai mã hay sai số điện thoại để tránh dò thông tin đơn của người khác
            return new LookupResult("Dạ, mình không tìm thấy đơn nào khớp với mã " + orderCode
                    + " và số điện thoại bạn nhắn. Bạn kiểm tra lại giúp mình nhé!", List.of());
        }
    }

    // ===================== Mô tả & thẻ đơn hàng =====================

    private String describe(OrderDetailResponse o) {
        String base = "Dạ, đơn " + o.getOrderCode() + " của bạn " + statusSentence(o.getOrderStatus()) + ".";
        String hint = switch (o.getOrderStatus()) {
            case pending -> " Shop sẽ xác nhận sớm; trong lúc chờ bạn vẫn có thể hủy đơn ở trang chi tiết đơn hàng.";
            case confirmed, processing -> " Đơn sẽ được bàn giao cho đơn vị vận chuyển trong 1–2 ngày tới.";
            case shipping -> " Đơn đang trên đường giao, bạn để ý điện thoại để nhận hàng nhé.";
            case completed -> " Cảm ơn bạn đã mua sách! Bạn có thể vào trang chi tiết đơn để đánh giá sách.";
            case cancelled -> StringUtils.hasText(o.getCancelledReason())
                    ? " Lý do: " + o.getCancelledReason() + "."
                    : "";
        };
        if (o.getPaymentMethod() == PaymentMethod.manual_bank && o.getPaymentStatus() == PaymentStatus.unpaid
                && o.getOrderStatus() != OrderStatus.cancelled) {
            hint += " Lưu ý: shop chưa nhận được tiền chuyển khoản cho đơn này.";
        }
        return base + hint;
    }

    private String statusSentence(OrderStatus status) {
        return switch (status) {
            case pending -> "đang chờ shop xác nhận";
            case confirmed -> "đã được shop xác nhận";
            case processing -> "đang được đóng gói";
            case shipping -> "đang được giao";
            case completed -> "đã giao thành công";
            case cancelled -> "đã bị hủy";
        };
    }

    private Map<String, Object> toCard(OrderDetailResponse o) {
        List<OrderItemResponse> items = o.getItems() != null ? o.getItems() : List.of();
        String itemsSummary = items.isEmpty() ? "" : items.get(0).getBookTitle() + " × " + items.get(0).getQuantity()
                + (items.size() > 1 ? " và " + (items.size() - 1) + " sách khác" : "");

        Map<String, Object> card = new LinkedHashMap<>();
        card.put("orderCode", o.getOrderCode());
        card.put("status", o.getOrderStatus().name());
        card.put("totalAmount", o.getTotalAmount());
        card.put("paymentMethod", o.getPaymentMethod() != null ? o.getPaymentMethod().name() : null);
        card.put("paymentStatus", o.getPaymentStatus() != null ? o.getPaymentStatus().name() : null);
        card.put("createdAt", o.getCreatedAt() != null ? o.getCreatedAt().format(DATE_FORMAT) : null);
        card.put("itemsSummary", itemsSummary);
        card.put("thumbnailUrl", items.isEmpty() ? null : items.get(0).getThumbnailUrl());
        card.put("cancelledReason", o.getCancelledReason());
        return card;
    }

    private static String normalize(String s) {
        String n = Normalizer.normalize(s.toLowerCase(), Normalizer.Form.NFD)
                .replaceAll("\\p{M}+", "")
                .replace('đ', 'd');
        return n.replaceAll("[^a-z0-9?-]+", " ").replaceAll("\\s+", " ").trim();
    }
}
