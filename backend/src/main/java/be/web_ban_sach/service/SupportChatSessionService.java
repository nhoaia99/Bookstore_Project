package be.web_ban_sach.service;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;

import java.time.Duration;
import java.time.Instant;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.CopyOnWriteArrayList;
import java.util.concurrent.atomic.AtomicLong;
import java.util.stream.Collectors;

@Service
public class SupportChatSessionService {

    private static final Logger log = LoggerFactory.getLogger(SupportChatSessionService.class);

    public enum SessionMode {
        AI_BOT,          // AI đang tự động trả lời
        WAITING_STAFF,   // Khách yêu cầu gặp nhân viên
        HUMAN_TAKEOVER   // Nhân viên đang trực tiếp chat (tạm dừng AI)
    }

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class ChatMessageItem {
        private long id;
        private String sender;      // "user" | "bot" | "staff" | "system"
        private String senderName;
        private String text;
        private List<Map<String, Object>> books;
        private Instant timestamp;
    }

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class SupportSession {
        private String sessionId;
        private String customerName;
        private String customerEmail;
        private SessionMode mode;
        private String assignedStaff;
        private Instant createdAt;
        private Instant lastActiveAt;
        private Instant expiresAt;
        private int unreadByStaff;
        private CopyOnWriteArrayList<ChatMessageItem> messages;
    }

    private final Map<String, SupportSession> sessions = new ConcurrentHashMap<>();
    private final AtomicLong messageIdGenerator = new AtomicLong(1000);

    // Thời gian tự động xóa phiên chat không hoạt động (mặc định 30 phút)
    private volatile int ttlMinutes = 30;

    public int getTtlMinutes() {
        return ttlMinutes;
    }

    public void setTtlMinutes(int minutes) {
        if (minutes < 1) minutes = 1;
        if (minutes > 1440) minutes = 1440;
        this.ttlMinutes = minutes;
        Instant now = Instant.now();
        for (SupportSession s : sessions.values()) {
            s.setExpiresAt(s.getLastActiveAt().plus(Duration.ofMinutes(this.ttlMinutes)));
        }
        log.info("Đã cập nhật thời gian tự xóa phiên chat (TTL) = {} phút", this.ttlMinutes);
    }

    /**
     * Lấy hoặc khởi tạo phiên chat theo sessionId.
     */
    public SupportSession getOrCreateSession(String sessionId, String customerName, String customerEmail) {
        String cleanId = (sessionId == null || sessionId.isBlank()) ? "guest_default" : sessionId.trim();
        return sessions.compute(cleanId, (id, existing) -> {
            Instant now = Instant.now();
            if (existing == null) {
                String suffix = cleanId.length() > 4 ? cleanId.substring(cleanId.length() - 4).toUpperCase() : cleanId.toUpperCase();
                String defaultName = (customerName != null && !customerName.isBlank())
                        ? customerName.trim()
                        : "Khách vãng lai #" + suffix;
                return SupportSession.builder()
                        .sessionId(cleanId)
                        .customerName(defaultName)
                        .customerEmail(customerEmail)
                        .mode(SessionMode.AI_BOT)
                        .createdAt(now)
                        .lastActiveAt(now)
                        .expiresAt(now.plus(Duration.ofMinutes(ttlMinutes)))
                        .unreadByStaff(0)
                        .messages(new CopyOnWriteArrayList<>())
                        .build();
            } else {
                if (customerName != null && !customerName.isBlank() && existing.getCustomerName().startsWith("Khách vãng lai")) {
                    existing.setCustomerName(customerName.trim());
                }
                if (customerEmail != null && !customerEmail.isBlank()) {
                    existing.setCustomerEmail(customerEmail.trim());
                }
                return existing;
            }
        });
    }

    /**
     * Ghi nhận tin nhắn của khách hàng.
     */
    public SupportSession recordUserMessage(String sessionId, String customerName, String customerEmail, String text) {
        SupportSession session = getOrCreateSession(sessionId, customerName, customerEmail);
        Instant now = Instant.now();
        session.setLastActiveAt(now);
        session.setExpiresAt(now.plus(Duration.ofMinutes(ttlMinutes)));
        session.setUnreadByStaff(session.getUnreadByStaff() + 1);

        session.getMessages().add(ChatMessageItem.builder()
                .id(messageIdGenerator.incrementAndGet())
                .sender("user")
                .senderName(session.getCustomerName())
                .text(text)
                .books(List.of())
                .timestamp(now)
                .build());
        return session;
    }

    /**
     * Ghi nhận tin nhắn trả lời của AI Bot.
     */
    public void recordBotMessage(String sessionId, String text, List<Map<String, Object>> books) {
        SupportSession session = sessions.get(sessionId);
        if (session == null) return;
        Instant now = Instant.now();
        session.setLastActiveAt(now);
        session.setExpiresAt(now.plus(Duration.ofMinutes(ttlMinutes)));

        session.getMessages().add(ChatMessageItem.builder()
                .id(messageIdGenerator.incrementAndGet())
                .sender("bot")
                .senderName("Trợ lý AI")
                .text(text)
                .books(books != null ? books : List.of())
                .timestamp(now)
                .build());
    }

    /**
     * Kiểm tra xem phiên chat có đang được nhân viên tiếp quản hay không.
     */
    public boolean isHumanTakeover(String sessionId) {
        if (sessionId == null || sessionId.isBlank()) return false;
        SupportSession s = sessions.get(sessionId.trim());
        return s != null && s.getMode() == SessionMode.HUMAN_TAKEOVER;
    }

    /**
     * Khách hàng bấm nút yêu cầu gặp nhân viên tư vấn.
     */
    public SupportSession requestStaffSupport(String sessionId, String customerName, String customerEmail) {
        SupportSession session = getOrCreateSession(sessionId, customerName, customerEmail);
        if (session.getMode() != SessionMode.HUMAN_TAKEOVER) {
            session.setMode(SessionMode.WAITING_STAFF);
            session.setUnreadByStaff(session.getUnreadByStaff() + 1);
            Instant now = Instant.now();
            session.setLastActiveAt(now);
            session.setExpiresAt(now.plus(Duration.ofMinutes(ttlMinutes)));

            session.getMessages().add(ChatMessageItem.builder()
                    .id(messageIdGenerator.incrementAndGet())
                    .sender("system")
                    .senderName("Hệ thống")
                    .text("Khách hàng đã yêu cầu gặp nhân viên tư vấn trực tiếp.")
                    .books(List.of())
                    .timestamp(now)
                    .build());
        }
        return session;
    }

    /**
     * Admin / Nhân viên bấm tiếp nhận cuộc trò chuyện (tắt AI cho phiên này).
     */
    public SupportSession takeoverSession(String sessionId, String staffName) {
        SupportSession session = sessions.get(sessionId);
        if (session == null) return null;
        String displayStaff = (staffName != null && !staffName.isBlank()) ? staffName : "Nhân viên hỗ trợ";
        boolean modeChanged = session.getMode() != SessionMode.HUMAN_TAKEOVER;
        session.setMode(SessionMode.HUMAN_TAKEOVER);
        session.setAssignedStaff(displayStaff);
        session.setUnreadByStaff(0);

        Instant now = Instant.now();
        session.setLastActiveAt(now);
        session.setExpiresAt(now.plus(Duration.ofMinutes(ttlMinutes)));

        if (modeChanged) {
            session.getMessages().add(ChatMessageItem.builder()
                    .id(messageIdGenerator.incrementAndGet())
                    .sender("system")
                    .senderName("Hệ thống")
                    .text(displayStaff + " đã tiếp nhận hỗ trợ cuộc trò chuyện (AI tạm nghỉ).")
                    .books(List.of())
                    .timestamp(now)
                    .build());
        }
        return session;
    }

    /**
     * Admin / Nhân viên trả quyền trả lời tự động về lại cho AI.
     */
    public SupportSession releaseToAi(String sessionId, String staffName) {
        SupportSession session = sessions.get(sessionId);
        if (session == null) return null;
        session.setMode(SessionMode.AI_BOT);
        session.setAssignedStaff(null);
        session.setUnreadByStaff(0);

        Instant now = Instant.now();
        session.setLastActiveAt(now);
        session.setExpiresAt(now.plus(Duration.ofMinutes(ttlMinutes)));

        session.getMessages().add(ChatMessageItem.builder()
                .id(messageIdGenerator.incrementAndGet())
                .sender("system")
                .senderName("Hệ thống")
                .text("Đã kết thúc hỗ trợ trực tiếp. Trợ lý AI tiếp tục phục vụ khách hàng.")
                .books(List.of())
                .timestamp(now)
                .build());
        return session;
    }

    /**
     * Admin / Nhân viên gửi tin nhắn trực tiếp cho khách hàng.
     */
    public SupportSession sendStaffMessage(String sessionId, String staffName, String text) {
        SupportSession session = sessions.get(sessionId);
        if (session == null) return null;
        String displayStaff = (staffName != null && !staffName.isBlank()) ? staffName : "Nhân viên hỗ trợ";

        // Nếu đang ở chế độ AI hoặc chờ, tự động chuyển sang HUMAN_TAKEOVER
        if (session.getMode() != SessionMode.HUMAN_TAKEOVER) {
            takeoverSession(sessionId, displayStaff);
        }

        Instant now = Instant.now();
        session.setLastActiveAt(now);
        session.setExpiresAt(now.plus(Duration.ofMinutes(ttlMinutes)));
        session.setUnreadByStaff(0);

        session.getMessages().add(ChatMessageItem.builder()
                .id(messageIdGenerator.incrementAndGet())
                .sender("staff")
                .senderName(displayStaff)
                .text(text.trim())
                .books(List.of())
                .timestamp(now)
                .build());
        return session;
    }

    /**
     * Lấy danh sách tất cả phiên chat đang hoạt động.
     */
    public List<SupportSession> listActiveSessions() {
        purgeExpiredSessions();
        List<SupportSession> list = new ArrayList<>(sessions.values());
        list.sort(Comparator
                // Ưu tiên phiên đang chờ nhân viên hỗ trợ lên đầu
                .comparingInt((SupportSession s) -> s.getMode() == SessionMode.WAITING_STAFF ? 0 : (s.getMode() == SessionMode.HUMAN_TAKEOVER ? 1 : 2))
                .thenComparing(SupportSession::getLastActiveAt, Comparator.reverseOrder()));
        return list;
    }

    public SupportSession getSession(String sessionId, boolean markReadByStaff) {
        if (sessionId == null) return null;
        SupportSession s = sessions.get(sessionId);
        if (s != null && markReadByStaff) {
            s.setUnreadByStaff(0);
        }
        return s;
    }

    public boolean deleteSession(String sessionId) {
        return sessions.remove(sessionId) != null;
    }

    /**
     * Định kỳ mỗi 30 giây tự động quét và xóa các đoạn chat đã hết hạn (quá TTL phút không tương tác).
     */
    @Scheduled(fixedRate = 30000)
    public void purgeExpiredSessions() {
        Instant now = Instant.now();
        List<String> expiredIds = sessions.values().stream()
                .filter(s -> s.getExpiresAt() != null && now.isAfter(s.getExpiresAt()))
                .map(SupportSession::getSessionId)
                .collect(Collectors.toList());

        for (String id : expiredIds) {
            sessions.remove(id);
            log.info("Đã tự động xóa phiên chat hết hạn (quá {} phút): {}", ttlMinutes, id);
        }
    }
}
