package be.web_ban_sach.service;

import be.web_ban_sach.dto.request.TrackingEventRequest;
import be.web_ban_sach.entity.UserActivityLog;
import be.web_ban_sach.entity.enums.ActivityRole;
import be.web_ban_sach.repository.UserActivityLogRepository;
import com.fasterxml.jackson.databind.ObjectMapper;
import lombok.RequiredArgsConstructor;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.scheduling.annotation.Async;
import org.springframework.stereotype.Service;

import java.time.LocalDateTime;
import java.util.*;

/**
 * Service xử lý ghi nhận nhật ký hành vi người dùng (User Tracking) bất đồng bộ (Non-blocking)
 * và tổng hợp ma trận sở thích phục vụ hệ thống gợi ý sách (Recommendation Engine).
 */
@Service
@RequiredArgsConstructor
public class UserTrackingService {

    private static final Logger log = LoggerFactory.getLogger(UserTrackingService.class);

    private final UserActivityLogRepository userActivityLogRepository;
    private final ObjectMapper objectMapper = new ObjectMapper();

    /**
     * Ghi log hành động bất đồng bộ (@Async) không làm nghẽn luồng xử lý chính.
     */
    @Async
    public void logActivityAsync(
            Long userId,
            String sessionId,
            String ipAddress,
            String userAgent,
            ActivityRole role,
            String actionType,
            Long targetId,
            Map<String, Object> metadata
    ) {
        try {
            String metadataJson = null;
            if (metadata != null && !metadata.isEmpty()) {
                metadataJson = objectMapper.writeValueAsString(metadata);
            }

            UserActivityLog activityLog = UserActivityLog.builder()
                    .userId(userId)
                    .sessionId(sessionId != null && !sessionId.isBlank() ? sessionId : UUID.randomUUID().toString())
                    .ipAddress(ipAddress != null ? ipAddress : "127.0.0.1")
                    .userAgent(userAgent != null && userAgent.length() > 500 ? userAgent.substring(0, 500) : userAgent)
                    .role(role != null ? role : ActivityRole.guest)
                    .actionType(actionType != null ? actionType.toUpperCase() : "PAGE_VIEW")
                    .targetId(targetId)
                    .metadata(metadataJson)
                    .createdAt(LocalDateTime.now())
                    .build();

            userActivityLogRepository.save(activityLog);
        } catch (Exception e) {
            log.warn("Không thể lưu UserActivityLog: {}", e.getMessage());
        }
    }

    /**
     * Tiếp nhận sự kiện Tracking từ Client (Click banner, xem sách, đọc thử, tìm kiếm, thời gian dừng...).
     */
    public void recordClientEvent(
            TrackingEventRequest request,
            String ipAddress,
            String userAgent,
            Long userId,
            ActivityRole role
    ) {
        logActivityAsync(
                userId,
                request.getSessionId(),
                ipAddress,
                userAgent,
                role,
                request.getActionType(),
                request.getTargetId(),
                request.getMetadata()
        );
    }

    /**
     * Requirement 6: Tổng hợp dữ liệu sở thích (Implicit Feedback Matrix) của User trong 30 ngày qua
     * - VIEW_BOOK: +1 điểm
     * - SEARCH: +2 điểm
     * - PREVIEW_SAMPLE: +3 điểm
     * - WISHLIST: +4 điểm
     * - ADD_TO_CART: +5 điểm
     * - PURCHASE: +10 điểm
     */
    public Map<String, Object> getUserPreferences(Long userId, int days) {
        LocalDateTime sinceDate = LocalDateTime.now().minusDays(days > 0 ? days : 30);

        List<Map<String, Object>> topCategories = userActivityLogRepository.calculateCategoryPreferences(userId, sinceDate);
        List<Map<String, Object>> topAuthors = userActivityLogRepository.calculateAuthorPreferences(userId, sinceDate);

        Map<String, Object> result = new LinkedHashMap<>();
        result.put("userId", userId);
        result.put("analysisPeriodDays", days > 0 ? days : 30);
        result.put("calculatedAt", LocalDateTime.now());
        Map<String, Integer> weights = new LinkedHashMap<>();
        weights.put("VIEW_BOOK", 1);
        weights.put("SEARCH", 2);
        weights.put("READ_SAMPLE", 3);
        weights.put("PREVIEW_SAMPLE", 3);
        weights.put("WISHLIST", 4);
        weights.put("ADD_TO_CART", 5);
        weights.put("PURCHASE_SUCCESS", 10);
        result.put("weightsDefinition", weights);
        result.put("preferredCategories", topCategories);
        result.put("preferredAuthors", topAuthors);

        return result;
    }

    public List<Map<String, Object>> getActiveUsersSummary() {
        return userActivityLogRepository.findActiveUsersWithInteractions();
    }

    /**
     * Chính sách lưu trữ dữ liệu (Data Retention): Tự động xóa logs cũ hơn 30 ngày vào 2:00 sáng mỗi đêm
     */
    @org.springframework.scheduling.annotation.Scheduled(cron = "0 0 2 * * *")
    @org.springframework.transaction.annotation.Transactional
    public void cleanupStaleLogs() {
        LocalDateTime cutoff = LocalDateTime.now().minusDays(30);
        int deleted = userActivityLogRepository.deleteLogsOlderThan(cutoff);
        if (deleted > 0) {
            log.info("CHÍNH SÁCH LƯU TRỮ (DATA RETENTION): Đã tự động dọn dẹp {} logs cũ hơn 30 ngày.", deleted);
        }
    }

    @org.springframework.transaction.annotation.Transactional
    public int manualCleanupOldLogs(int days) {
        LocalDateTime cutoff = LocalDateTime.now().minusDays(days > 0 ? days : 30);
        return userActivityLogRepository.deleteLogsOlderThan(cutoff);
    }
}

