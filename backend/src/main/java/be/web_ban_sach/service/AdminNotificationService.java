package be.web_ban_sach.service;

import be.web_ban_sach.dto.response.PageResponse;
import com.fasterxml.jackson.annotation.JsonFormat;
import lombok.RequiredArgsConstructor;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.context.event.ApplicationReadyEvent;
import org.springframework.context.event.EventListener;
import org.springframework.dao.DataAccessException;
import org.springframework.http.MediaType;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.core.RowMapper;
import org.springframework.jdbc.support.GeneratedKeyHolder;
import org.springframework.jdbc.support.KeyHolder;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;
import org.springframework.transaction.support.TransactionSynchronization;
import org.springframework.transaction.support.TransactionSynchronizationManager;
import org.springframework.util.StringUtils;
import org.springframework.web.servlet.mvc.method.annotation.SseEmitter;

import java.io.IOException;
import java.sql.PreparedStatement;
import java.sql.Statement;
import java.sql.Timestamp;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.concurrent.CopyOnWriteArrayList;

/**
 * Thông báo cho trang quản trị (chuông ở thanh trên cùng của frontend-admin).
 *
 * - Lưu ở bảng admin_notifications (tạo tự động khi khởi động nếu chưa có).
 * - Trạng thái đã đọc dùng chung cho cả đội admin/nhân viên (ai đọc rồi thì coi như cả shop đã xem).
 * - Đẩy realtime qua SSE tới các trang admin đang mở; frontend tự hỏi lại API nếu mất kết nối.
 */
@Service
@RequiredArgsConstructor
public class AdminNotificationService {

    private static final Logger log = LoggerFactory.getLogger(AdminNotificationService.class);

    public static final String TYPE_ORDER = "order";
    public static final String TYPE_ORDER_CANCELLED = "order_cancelled";
    public static final String TYPE_DELIVERY_ISSUE = "delivery_issue";
    public static final String TYPE_PAYMENT = "payment";
    public static final String TYPE_INVENTORY = "inventory";
    public static final String TYPE_REVIEW = "review";
    public static final String TYPE_CONTACT = "contact";

    private static final Set<String> TYPES = Set.of(TYPE_ORDER, TYPE_ORDER_CANCELLED, TYPE_DELIVERY_ISSUE,
            TYPE_PAYMENT, TYPE_INVENTORY, TYPE_REVIEW, TYPE_CONTACT);

    /** Tồn kho từ mức này trở xuống thì báo "sắp hết hàng" */
    public static final int LOW_STOCK_THRESHOLD = 5;

    /** SSE giữ kết nối 30 phút, frontend tự kết nối lại khi hết hạn */
    private static final long SSE_TIMEOUT_MS = 30L * 60 * 1000;

    private final JdbcTemplate jdbc;
    private final List<SseEmitter> emitters = new CopyOnWriteArrayList<>();

    public record AdminNotification(
            Long id,
            String type,
            String title,
            String message,
            String link,
            boolean isRead,
            @JsonFormat(pattern = "yyyy-MM-dd'T'HH:mm:ss") LocalDateTime createdAt) {
    }

    private static final RowMapper<AdminNotification> ROW_MAPPER = (rs, i) -> new AdminNotification(
            rs.getLong("id"),
            rs.getString("type"),
            rs.getString("title"),
            rs.getString("message"),
            rs.getString("link"),
            rs.getBoolean("is_read"),
            rs.getTimestamp("created_at").toLocalDateTime());

    @EventListener(ApplicationReadyEvent.class)
    public void initTable() {
        try {
            jdbc.execute("""
                CREATE TABLE IF NOT EXISTS admin_notifications (
                    id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
                    type VARCHAR(30) NOT NULL,
                    title VARCHAR(255) NOT NULL,
                    message VARCHAR(500) NULL,
                    link VARCHAR(255) NULL,
                    is_read BOOLEAN NOT NULL DEFAULT FALSE,
                    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
                    INDEX idx_admin_notifications_created (created_at),
                    INDEX idx_admin_notifications_unread (is_read, created_at)
                ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
                """);
        } catch (DataAccessException e) {
            log.error("Không tạo được bảng admin_notifications: {}", e.getMessage());
        }
    }

    // ===================== Tạo thông báo =====================

    /**
     * Tạo thông báo sau khi giao dịch hiện tại commit thành công (đơn lỗi / rollback thì không báo).
     * Không bao giờ ném lỗi ra ngoài để không làm hỏng nghiệp vụ chính.
     */
    public void notifyAfterCommit(String type, String title, String message, String link) {
        if (TransactionSynchronizationManager.isSynchronizationActive()) {
            TransactionSynchronizationManager.registerSynchronization(new TransactionSynchronization() {
                @Override
                public void afterCommit() {
                    create(type, title, message, link);
                }
            });
        } else {
            create(type, title, message, link);
        }
    }

    /** Gọi sau khi trừ kho: chỉ báo đúng lúc tồn kho vừa rơi xuống ngưỡng hoặc vừa hết hẳn. */
    public void notifyStockDropped(Long bookId, String bookTitle, long stockBefore, long stockAfter) {
        boolean soldOut = stockAfter <= 0 && stockBefore > 0;
        boolean crossedThreshold = stockAfter <= LOW_STOCK_THRESHOLD && stockBefore > LOW_STOCK_THRESHOLD;
        if (!soldOut && !crossedThreshold) return;

        notifyAfterCommit(TYPE_INVENTORY,
                soldOut ? "Sách đã hết hàng" : "Sách sắp hết hàng",
                "\"" + bookTitle + "\" " + (soldOut ? "đã hết hàng trong kho." : "chỉ còn " + stockAfter + " cuốn trong kho."),
                "/admin/books?search=" + java.net.URLEncoder.encode(bookTitle, java.nio.charset.StandardCharsets.UTF_8).replace("+", "%20"));
    }

    public AdminNotification create(String type, String title, String message, String link) {
        try {
            KeyHolder keyHolder = new GeneratedKeyHolder();
            LocalDateTime now = LocalDateTime.now().withNano(0);
            jdbc.update(con -> {
                PreparedStatement ps = con.prepareStatement(
                        "INSERT INTO admin_notifications (type, title, message, link, is_read, created_at) VALUES (?, ?, ?, ?, FALSE, ?)",
                        Statement.RETURN_GENERATED_KEYS);
                ps.setString(1, type);
                ps.setString(2, truncate(title, 255));
                ps.setString(3, truncate(message, 500));
                ps.setString(4, truncate(link, 255));
                ps.setTimestamp(5, Timestamp.valueOf(now));
                return ps;
            }, keyHolder);

            Number key = keyHolder.getKey();
            AdminNotification notification = new AdminNotification(
                    key != null ? key.longValue() : null, type, title, message, link, false, now);
            broadcast("notification", notification);
            return notification;
        } catch (RuntimeException e) {
            log.error("Không lưu được thông báo admin [{}] {}: {}", type, title, e.getMessage());
            return null;
        }
    }

    // ===================== Đọc / đánh dấu =====================

    public PageResponse<AdminNotification> list(String type, boolean unreadOnly, int page, int size) {
        int safeSize = Math.min(Math.max(size, 1), 50);
        int safePage = Math.max(page, 0);

        StringBuilder where = new StringBuilder(" WHERE 1=1");
        List<Object> args = new ArrayList<>();
        if (StringUtils.hasText(type) && TYPES.contains(type)) {
            where.append(" AND type = ?");
            args.add(type);
        }
        if (unreadOnly) {
            where.append(" AND is_read = FALSE");
        }

        Long total = jdbc.queryForObject("SELECT COUNT(*) FROM admin_notifications" + where, Long.class, args.toArray());
        long totalElements = total != null ? total : 0;

        List<Object> pageArgs = new ArrayList<>(args);
        pageArgs.add(safeSize);
        pageArgs.add(safePage * safeSize);
        List<AdminNotification> content = jdbc.query(
                "SELECT * FROM admin_notifications" + where + " ORDER BY created_at DESC, id DESC LIMIT ? OFFSET ?",
                ROW_MAPPER, pageArgs.toArray());

        int totalPages = (int) Math.ceil((double) totalElements / safeSize);
        return PageResponse.<AdminNotification>builder()
                .content(content)
                .pageNumber(safePage)
                .pageSize(safeSize)
                .totalElements(totalElements)
                .totalPages(totalPages)
                .isFirst(safePage == 0)
                .isLast(safePage >= totalPages - 1)
                .hasNext(safePage < totalPages - 1)
                .hasPrevious(safePage > 0)
                .build();
    }

    public long countUnread() {
        Long count = jdbc.queryForObject("SELECT COUNT(*) FROM admin_notifications WHERE is_read = FALSE", Long.class);
        return count != null ? count : 0;
    }

    public void markRead(Long id) {
        if (jdbc.update("UPDATE admin_notifications SET is_read = TRUE WHERE id = ? AND is_read = FALSE", id) > 0) {
            broadcast("read", Map.of("id", id, "unreadCount", countUnread()));
        }
    }

    public void markAllRead() {
        if (jdbc.update("UPDATE admin_notifications SET is_read = TRUE WHERE is_read = FALSE") > 0) {
            broadcast("read_all", Map.of("unreadCount", 0));
        }
    }

    // ===================== SSE realtime =====================

    public SseEmitter subscribe() {
        SseEmitter emitter = new SseEmitter(SSE_TIMEOUT_MS);
        emitters.add(emitter);
        emitter.onCompletion(() -> emitters.remove(emitter));
        emitter.onTimeout(() -> {
            emitters.remove(emitter);
            emitter.complete();
        });
        emitter.onError(e -> emitters.remove(emitter));

        try {
            emitter.send(SseEmitter.event().name("ready")
                    .data(Map.of("unreadCount", countUnread()), MediaType.APPLICATION_JSON));
        } catch (IOException | RuntimeException e) {
            emitters.remove(emitter);
        }
        return emitter;
    }

    /** Gửi nhịp giữ kết nối để proxy / trình duyệt không cắt SSE đang rảnh */
    @Scheduled(fixedRate = 25_000)
    public void heartbeat() {
        if (emitters.isEmpty()) return;
        for (SseEmitter emitter : emitters) {
            try {
                emitter.send(SseEmitter.event().comment("ping"));
            } catch (IOException | IllegalStateException e) {
                emitters.remove(emitter);
            }
        }
    }

    private void broadcast(String eventName, Object data) {
        for (SseEmitter emitter : emitters) {
            try {
                emitter.send(SseEmitter.event().name(eventName).data(data, MediaType.APPLICATION_JSON));
            } catch (IOException | IllegalStateException e) {
                emitters.remove(emitter);
            }
        }
    }

    private static String truncate(String s, int max) {
        if (s == null) return null;
        return s.length() <= max ? s : s.substring(0, max - 1) + "…";
    }
}
