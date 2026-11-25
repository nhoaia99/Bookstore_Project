package be.web_ban_sach.service;

import be.web_ban_sach.dto.response.PageResponse;
import be.web_ban_sach.exception.BadRequestException;
import be.web_ban_sach.exception.ResourceNotFoundException;
import com.fasterxml.jackson.annotation.JsonFormat;
import jakarta.mail.internet.MimeMessage;
import lombok.RequiredArgsConstructor;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.ObjectProvider;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.context.event.ApplicationReadyEvent;
import org.springframework.context.event.EventListener;
import org.springframework.dao.DataAccessException;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.core.RowMapper;
import org.springframework.jdbc.support.GeneratedKeyHolder;
import org.springframework.jdbc.support.KeyHolder;
import org.springframework.mail.MailException;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.mail.javamail.MimeMessageHelper;
import org.springframework.stereotype.Service;
import org.springframework.util.StringUtils;

import java.sql.PreparedStatement;
import java.sql.Statement;
import java.sql.Timestamp;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.regex.Pattern;

/**
 * Tin nhắn từ trang "Liên hệ & Góp ý" của khách và việc admin xử lý / trả lời.
 *
 * - Bảng contact_messages (tin nhắn) và contact_replies (email admin đã gửi từ hệ thống), tạo tự động khi khởi động.
 * - Gửi email trả lời qua SMTP khi đã cấu hình spring.mail.username / password (đặt trong backend/secrets.yml);
 *   chưa cấu hình thì admin vẫn trả lời được bằng hộp thư của mình (mailto) và ghi chú xử lý.
 */
@Service
@RequiredArgsConstructor
public class ContactMessageService {

    private static final Logger log = LoggerFactory.getLogger(ContactMessageService.class);

    public static final Map<String, String> TOPICS = new LinkedHashMap<>();
    static {
        TOPICS.put("tu-van-sach", "Tư vấn tìm kiếm sách & đề tài");
        TOPICS.put("ho-tro-don-hang", "Hỗ trợ tra cứu & giao nhận đơn hàng");
        TOPICS.put("doi-tra-bao-hanh", "Yêu cầu đổi trả - bảo hành sách");
        TOPICS.put("hop-tac-xuat-ban", "Hợp tác phát hành & bản quyền tác giả");
        TOPICS.put("gop-y-dich-vu", "Góp ý chất lượng dịch vụ");
    }

    public static final List<String> STATUSES = List.of("new", "processing", "resolved");

    private static final Pattern EMAIL = Pattern.compile("^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$");
    private static final Pattern PHONE = Pattern.compile("^(0|\\+84)[0-9]{9}$");

    /** Chống spam: tối đa số tin / IP trong khoảng thời gian này */
    private static final int MAX_MESSAGES_PER_WINDOW = 5;
    private static final int WINDOW_MINUTES = 10;

    private static final DateTimeFormatter DATE_FORMAT = DateTimeFormatter.ofPattern("dd/MM/yyyy HH:mm");

    private final JdbcTemplate jdbc;
    private final AdminNotificationService adminNotificationService;
    private final ObjectProvider<JavaMailSender> mailSenderProvider;

    @Value("${spring.mail.username:}")
    private String mailUsername;

    @Value("${spring.mail.password:}")
    private String mailPassword;

    /** Tên hiển thị người gửi trong email trả lời */
    @Value("${app.mail.from-name:BookStore - Chăm sóc khách hàng}")
    private String mailFromName;

    public record ContactMessage(
            Long id,
            Long userId,
            String fullName,
            String email,
            String phone,
            String topic,
            String topicLabel,
            String message,
            String status,
            String adminNote,
            String noteUpdatedBy,
            @JsonFormat(pattern = "yyyy-MM-dd'T'HH:mm:ss") LocalDateTime noteUpdatedAt,
            int replyCount,
            @JsonFormat(pattern = "yyyy-MM-dd'T'HH:mm:ss") LocalDateTime createdAt,
            @JsonFormat(pattern = "yyyy-MM-dd'T'HH:mm:ss") LocalDateTime updatedAt) {
    }

    public record ContactReply(
            Long id,
            Long messageId,
            String subject,
            String body,
            String sentBy,
            @JsonFormat(pattern = "yyyy-MM-dd'T'HH:mm:ss") LocalDateTime sentAt) {
    }

    public record ContactMessageDetail(ContactMessage message, List<ContactReply> replies) {
    }

    private static final RowMapper<ContactMessage> MESSAGE_MAPPER = (rs, i) -> {
        Timestamp noteAt = rs.getTimestamp("note_updated_at");
        String topic = rs.getString("topic");
        long userId = rs.getLong("user_id");
        return new ContactMessage(
                rs.getLong("id"),
                rs.wasNull() ? null : userId,
                rs.getString("full_name"),
                rs.getString("email"),
                rs.getString("phone"),
                topic,
                TOPICS.getOrDefault(topic, topic),
                rs.getString("message"),
                rs.getString("status"),
                rs.getString("admin_note"),
                rs.getString("note_updated_by"),
                noteAt != null ? noteAt.toLocalDateTime() : null,
                rs.getInt("reply_count"),
                rs.getTimestamp("created_at").toLocalDateTime(),
                rs.getTimestamp("updated_at").toLocalDateTime());
    };

    private static final RowMapper<ContactReply> REPLY_MAPPER = (rs, i) -> new ContactReply(
            rs.getLong("id"),
            rs.getLong("message_id"),
            rs.getString("subject"),
            rs.getString("body"),
            rs.getString("sent_by"),
            rs.getTimestamp("sent_at").toLocalDateTime());

    private static final String SELECT_MESSAGE = """
            SELECT m.*, (SELECT COUNT(*) FROM contact_replies r WHERE r.message_id = m.id) AS reply_count
            FROM contact_messages m
            """;

    @EventListener(ApplicationReadyEvent.class)
    public void initTables() {
        try {
            jdbc.execute("""
                CREATE TABLE IF NOT EXISTS contact_messages (
                    id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
                    user_id BIGINT UNSIGNED NULL,
                    full_name VARCHAR(100) NOT NULL,
                    email VARCHAR(150) NOT NULL,
                    phone VARCHAR(20) NOT NULL,
                    topic VARCHAR(50) NOT NULL,
                    message TEXT NOT NULL,
                    status VARCHAR(20) NOT NULL DEFAULT 'new',
                    admin_note TEXT NULL,
                    note_updated_by VARCHAR(100) NULL,
                    note_updated_at DATETIME NULL,
                    ip_address VARCHAR(45) NULL,
                    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
                    updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
                    INDEX idx_contact_status_created (status, created_at),
                    INDEX idx_contact_ip_created (ip_address, created_at),
                    CONSTRAINT fk_contact_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL
                ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
                """);
            jdbc.execute("""
                CREATE TABLE IF NOT EXISTS contact_replies (
                    id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
                    message_id BIGINT UNSIGNED NOT NULL,
                    subject VARCHAR(255) NOT NULL,
                    body TEXT NOT NULL,
                    sent_by VARCHAR(100) NOT NULL,
                    sent_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
                    INDEX idx_contact_replies_message (message_id),
                    CONSTRAINT fk_contact_reply_message FOREIGN KEY (message_id) REFERENCES contact_messages(id) ON DELETE CASCADE
                ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
                """);
        } catch (DataAccessException e) {
            log.error("Không tạo được bảng liên hệ: {}", e.getMessage());
        }
    }

    // ===================== Khách gửi liên hệ =====================

    public ContactMessage submit(String fullName, String email, String phone, String topic, String message,
                                 Long userId, String ipAddress) {
        String name = clean(fullName);
        String mail = clean(email);
        String tel = clean(phone);
        String body = message != null ? message.trim() : "";

        if (!StringUtils.hasText(name) || name.length() > 100) {
            throw new BadRequestException("Họ và tên không hợp lệ (tối đa 100 ký tự).");
        }
        if (!StringUtils.hasText(mail) || mail.length() > 150 || !EMAIL.matcher(mail).matches()) {
            throw new BadRequestException("Email không hợp lệ.");
        }
        if (!StringUtils.hasText(tel) || !PHONE.matcher(tel).matches()) {
            throw new BadRequestException("Số điện thoại phải gồm 10 số hợp lệ.");
        }
        if (!TOPICS.containsKey(topic)) {
            throw new BadRequestException("Chủ đề liên hệ không hợp lệ.");
        }
        if (body.length() < 10 || body.length() > 3000) {
            throw new BadRequestException("Nội dung cần từ 10 đến 3000 ký tự.");
        }

        if (StringUtils.hasText(ipAddress)) {
            Integer recent = jdbc.queryForObject(
                    "SELECT COUNT(*) FROM contact_messages WHERE ip_address = ? AND created_at >= ?",
                    Integer.class, ipAddress, Timestamp.valueOf(LocalDateTime.now().minusMinutes(WINDOW_MINUTES)));
            if (recent != null && recent >= MAX_MESSAGES_PER_WINDOW) {
                throw new BadRequestException("Bạn đã gửi quá nhiều tin nhắn trong thời gian ngắn. Vui lòng thử lại sau "
                        + WINDOW_MINUTES + " phút.");
            }
        }

        KeyHolder keyHolder = new GeneratedKeyHolder();
        jdbc.update(con -> {
            PreparedStatement ps = con.prepareStatement("""
                    INSERT INTO contact_messages (user_id, full_name, email, phone, topic, message, status, ip_address)
                    VALUES (?, ?, ?, ?, ?, ?, 'new', ?)
                    """, Statement.RETURN_GENERATED_KEYS);
            if (userId != null) ps.setLong(1, userId); else ps.setNull(1, java.sql.Types.BIGINT);
            ps.setString(2, name);
            ps.setString(3, mail);
            ps.setString(4, tel);
            ps.setString(5, topic);
            ps.setString(6, body);
            ps.setString(7, ipAddress);
            return ps;
        }, keyHolder);

        Long id = keyHolder.getKey() != null ? keyHolder.getKey().longValue() : null;
        log.info("Khách gửi liên hệ #{} chủ đề [{}]", id, topic);

        String preview = body.length() > 120 ? body.substring(0, 119) + "…" : body;
        adminNotificationService.create(AdminNotificationService.TYPE_CONTACT,
                "Liên hệ mới: " + TOPICS.get(topic),
                name + ": " + preview,
                "/admin/contacts?id=" + id);

        return getMessage(id);
    }

    // ===================== Admin xem & xử lý =====================

    public PageResponse<ContactMessage> list(String status, String topic, String keyword, int page, int size) {
        int safeSize = Math.min(Math.max(size, 1), 50);
        int safePage = Math.max(page, 0);

        StringBuilder where = new StringBuilder(" WHERE 1=1");
        List<Object> args = new ArrayList<>();
        if (StringUtils.hasText(status) && STATUSES.contains(status)) {
            where.append(" AND m.status = ?");
            args.add(status);
        }
        if (StringUtils.hasText(topic) && TOPICS.containsKey(topic)) {
            where.append(" AND m.topic = ?");
            args.add(topic);
        }
        if (StringUtils.hasText(keyword)) {
            where.append(" AND (m.full_name LIKE ? OR m.email LIKE ? OR m.phone LIKE ? OR m.message LIKE ?)");
            String like = "%" + keyword.trim() + "%";
            args.add(like);
            args.add(like);
            args.add(like);
            args.add(like);
        }

        Long total = jdbc.queryForObject("SELECT COUNT(*) FROM contact_messages m" + where, Long.class, args.toArray());
        long totalElements = total != null ? total : 0;

        List<Object> pageArgs = new ArrayList<>(args);
        pageArgs.add(safeSize);
        pageArgs.add(safePage * safeSize);
        List<ContactMessage> content = jdbc.query(SELECT_MESSAGE + where
                + " ORDER BY FIELD(m.status, 'new', 'processing', 'resolved'), m.created_at DESC, m.id DESC LIMIT ? OFFSET ?",
                MESSAGE_MAPPER, pageArgs.toArray());

        int totalPages = (int) Math.ceil((double) totalElements / safeSize);
        return PageResponse.<ContactMessage>builder()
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

    public Map<String, Long> countByStatus() {
        Map<String, Long> counts = new LinkedHashMap<>();
        STATUSES.forEach(s -> counts.put(s, 0L));
        jdbc.query("SELECT status, COUNT(*) AS c FROM contact_messages GROUP BY status",
                rs -> { counts.put(rs.getString("status"), rs.getLong("c")); });
        return counts;
    }

    public ContactMessageDetail getDetail(Long id) {
        ContactMessage message = getMessage(id);
        List<ContactReply> replies = jdbc.query(
                "SELECT * FROM contact_replies WHERE message_id = ? ORDER BY sent_at ASC, id ASC", REPLY_MAPPER, id);
        return new ContactMessageDetail(message, replies);
    }

    public ContactMessage updateStatus(Long id, String status) {
        if (!STATUSES.contains(status)) {
            throw new BadRequestException("Trạng thái không hợp lệ.");
        }
        getMessage(id);
        jdbc.update("UPDATE contact_messages SET status = ? WHERE id = ?", status, id);
        return getMessage(id);
    }

    public ContactMessage updateNote(Long id, String note, String updatedBy) {
        getMessage(id);
        String cleanNote = note != null ? note.trim() : "";
        if (cleanNote.length() > 3000) {
            throw new BadRequestException("Ghi chú tối đa 3000 ký tự.");
        }
        jdbc.update("""
                UPDATE contact_messages
                SET admin_note = ?, note_updated_by = ?, note_updated_at = ?,
                    status = CASE WHEN status = 'new' AND ? <> '' THEN 'processing' ELSE status END
                WHERE id = ?
                """,
                cleanNote.isEmpty() ? null : cleanNote, updatedBy, Timestamp.valueOf(LocalDateTime.now().withNano(0)),
                cleanNote, id);
        return getMessage(id);
    }

    // ===================== Gửi email trả lời =====================

    public boolean isMailConfigured() {
        return StringUtils.hasText(mailUsername) && StringUtils.hasText(mailPassword)
                && mailSenderProvider.getIfAvailable() != null;
    }

    public ContactMessageDetail sendReply(Long id, String subject, String body, boolean markResolved, String sentBy) {
        if (!isMailConfigured()) {
            throw new BadRequestException("Chưa cấu hình email gửi đi (spring.mail.username / password trong backend/secrets.yml). "
                    + "Bạn có thể bấm \"Mở hộp thư\" để trả lời bằng email của mình.");
        }
        ContactMessage message = getMessage(id);
        String cleanSubject = StringUtils.hasText(subject) ? subject.trim() : defaultSubject(message);
        String cleanBody = body != null ? body.trim() : "";
        if (cleanBody.length() < 2) {
            throw new BadRequestException("Nội dung trả lời không được để trống.");
        }
        if (cleanSubject.length() > 255 || cleanBody.length() > 10000) {
            throw new BadRequestException("Tiêu đề tối đa 255 ký tự, nội dung tối đa 10000 ký tự.");
        }

        try {
            JavaMailSender sender = mailSenderProvider.getObject();
            MimeMessage mime = sender.createMimeMessage();
            MimeMessageHelper helper = new MimeMessageHelper(mime, false, "UTF-8");
            helper.setFrom(mailUsername, mailFromName);
            helper.setReplyTo(mailUsername);
            helper.setTo(message.email());
            helper.setSubject(cleanSubject);
            helper.setText(buildEmailText(message, cleanBody), false);
            sender.send(mime);
        } catch (MailException | jakarta.mail.MessagingException | java.io.UnsupportedEncodingException e) {
            log.error("Gửi email trả lời liên hệ #{} thất bại: {}", id, e.getMessage());
            throw new BadRequestException("Không gửi được email: kiểm tra lại tài khoản / mật khẩu ứng dụng Gmail trong secrets.yml. ("
                    + e.getClass().getSimpleName() + ")");
        }

        jdbc.update("INSERT INTO contact_replies (message_id, subject, body, sent_by, sent_at) VALUES (?, ?, ?, ?, ?)",
                id, cleanSubject, cleanBody, sentBy, Timestamp.valueOf(LocalDateTime.now().withNano(0)));
        jdbc.update("UPDATE contact_messages SET status = ? WHERE id = ?",
                markResolved ? "resolved" : ("new".equals(message.status()) ? "processing" : message.status()), id);
        log.info("Đã gửi email trả lời liên hệ #{} tới khách", id);
        return getDetail(id);
    }

    public static String defaultSubject(ContactMessage message) {
        return "Re: [BookStore] " + message.topicLabel();
    }

    private String buildEmailText(ContactMessage message, String reply) {
        StringBuilder sb = new StringBuilder();
        sb.append(reply).append("\n\n");
        sb.append("--\n").append(mailFromName).append("\n\n");
        sb.append("Vào ").append(message.createdAt().format(DATE_FORMAT)).append(", ")
                .append(message.fullName()).append(" đã viết:\n");
        for (String line : message.message().split("\\R")) {
            sb.append("> ").append(line).append("\n");
        }
        return sb.toString();
    }

    private ContactMessage getMessage(Long id) {
        List<ContactMessage> rows = jdbc.query(SELECT_MESSAGE + " WHERE m.id = ?", MESSAGE_MAPPER, id);
        if (rows.isEmpty()) {
            throw new ResourceNotFoundException("Không tìm thấy tin nhắn liên hệ #" + id);
        }
        return rows.get(0);
    }

    private static String clean(String s) {
        return s == null ? null : s.trim().replaceAll("\\s+", " ");
    }
}
