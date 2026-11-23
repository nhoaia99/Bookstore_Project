package be.web_ban_sach.repository;

import be.web_ban_sach.entity.UserActivityLog;
import be.web_ban_sach.entity.enums.ActivityRole;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;

@Repository
public interface UserActivityLogRepository extends JpaRepository<UserActivityLog, Long> {

    @Query("SELECT l FROM UserActivityLog l WHERE " +
           "(:ip IS NULL OR l.ipAddress LIKE %:ip%) AND " +
           "(:userId IS NULL OR l.userId = :userId) AND " +
           "(:role IS NULL OR l.role = :role) AND " +
           "(:actionType IS NULL OR l.actionType = :actionType) AND " +
           "(:fromDate IS NULL OR l.createdAt >= :fromDate) AND " +
           "(:toDate IS NULL OR l.createdAt <= :toDate) " +
           "ORDER BY l.createdAt DESC")
    Page<UserActivityLog> findByFilters(
            @Param("ip") String ip,
            @Param("userId") Long userId,
            @Param("role") ActivityRole role,
            @Param("actionType") String actionType,
            @Param("fromDate") LocalDateTime fromDate,
            @Param("toDate") LocalDateTime toDate,
            Pageable pageable
    );

    /**
     * Tổng hợp ma trận trọng số tương tác (User-Category Preference Matrix)
     * Trọng số ngầm: VIEW_BOOK: +1, READ_SAMPLE/PREVIEW_SAMPLE: +3, WISHLIST: +4, ADD_TO_CART: +5, PURCHASE/PURCHASE_SUCCESS: +10
     * (SEARCH không có target_id nên không tính ở đây; từ khóa tìm kiếm được dùng riêng trong RecommendationService)
     */
    @Query(value = """
        SELECT 
            c.id AS category_id,
            c.name AS category_name,
            c.slug AS category_slug,
            SUM(
                CASE l.action_type
                    WHEN 'VIEW_BOOK' THEN 1
                    WHEN 'SEARCH' THEN 2
                    WHEN 'READ_SAMPLE' THEN 3
                    WHEN 'PREVIEW_SAMPLE' THEN 3
                    WHEN 'WISHLIST' THEN 4
                    WHEN 'ADD_TO_CART' THEN 5
                    WHEN 'PURCHASE' THEN 10
                    WHEN 'PURCHASE_SUCCESS' THEN 10
                    WHEN 'ORDER_CREATED' THEN 10
                    ELSE 0
                END
            ) AS preference_score,
            COUNT(l.id) AS interaction_count
        FROM user_activity_logs l
        JOIN books b ON l.target_id = b.id
        JOIN book_categories bc ON b.id = bc.book_id
        JOIN categories c ON bc.category_id = c.id
        WHERE l.user_id = :userId
          AND l.created_at >= :sinceDate
          AND l.target_id IS NOT NULL
          AND l.role IN ('customer', 'guest')
          -- Chỉ các hành động có target_id là ID sách (VIEW_CATEGORY dùng ID thể loại, LOGIN dùng ID user...)
          AND l.action_type IN ('VIEW_BOOK', 'READ_SAMPLE', 'PREVIEW_SAMPLE', 'WISHLIST',
                                'ADD_TO_CART', 'PURCHASE', 'PURCHASE_SUCCESS', 'ORDER_CREATED')
        GROUP BY c.id, c.name, c.slug
        ORDER BY preference_score DESC
        LIMIT 10
    """, nativeQuery = true)
    List<Map<String, Object>> calculateCategoryPreferences(
            @Param("userId") Long userId,
            @Param("sinceDate") LocalDateTime sinceDate
    );

    /**
     * Tổng hợp ma trận sở thích tác giả theo User (User-Author Preference Matrix)
     */
    @Query(value = """
        SELECT 
            a.id AS author_id,
            a.name AS author_name,
            SUM(
                CASE l.action_type
                    WHEN 'VIEW_BOOK' THEN 1
                    WHEN 'SEARCH' THEN 2
                    WHEN 'READ_SAMPLE' THEN 3
                    WHEN 'PREVIEW_SAMPLE' THEN 3
                    WHEN 'WISHLIST' THEN 4
                    WHEN 'ADD_TO_CART' THEN 5
                    WHEN 'PURCHASE' THEN 10
                    WHEN 'PURCHASE_SUCCESS' THEN 10
                    WHEN 'ORDER_CREATED' THEN 10
                    ELSE 0
                END
            ) AS preference_score,
            COUNT(l.id) AS interaction_count
        FROM user_activity_logs l
        JOIN books b ON l.target_id = b.id
        JOIN book_authors ba ON b.id = ba.book_id
        JOIN authors a ON ba.author_id = a.id
        WHERE l.user_id = :userId
          AND l.created_at >= :sinceDate
          AND l.target_id IS NOT NULL
          AND l.role IN ('customer', 'guest')
          -- Chỉ các hành động có target_id là ID sách (VIEW_CATEGORY dùng ID thể loại, LOGIN dùng ID user...)
          AND l.action_type IN ('VIEW_BOOK', 'READ_SAMPLE', 'PREVIEW_SAMPLE', 'WISHLIST',
                                'ADD_TO_CART', 'PURCHASE', 'PURCHASE_SUCCESS', 'ORDER_CREATED')
        GROUP BY a.id, a.name
        ORDER BY preference_score DESC
        LIMIT 10
    """, nativeQuery = true)
    List<Map<String, Object>> calculateAuthorPreferences(
            @Param("userId") Long userId,
            @Param("sinceDate") LocalDateTime sinceDate
    );

    long countByCreatedAtAfter(LocalDateTime since);

    /**
     * Gắn các log ghi nhận lúc khách chưa đăng nhập (cùng session_id) vào tài khoản vừa đăng nhập,
     * để lịch sử xem/đọc thử trước khi đăng nhập vẫn được dùng cho gợi ý sách.
     */
    @Modifying
    @Transactional
    @Query(value = """
        UPDATE user_activity_logs
        SET user_id = :userId, role = 'customer'
        WHERE session_id = :sessionId AND user_id IS NULL
    """, nativeQuery = true)
    int attachGuestLogsToUser(@Param("sessionId") String sessionId, @Param("userId") Long userId);

    /**
     * Danh sách người dùng có tương tác gần đây phục vụ tra cứu nhanh ma trận gợi ý
     */
    @Query(value = """
        SELECT 
            u.id AS user_id, 
            u.full_name, 
            u.email, 
            COUNT(l.id) AS total_events,
            MAX(l.created_at) AS last_active_at
        FROM user_activity_logs l
        JOIN users u ON l.user_id = u.id
        GROUP BY u.id, u.full_name, u.email
        ORDER BY total_events DESC, last_active_at DESC
        LIMIT 20
    """, nativeQuery = true)
    List<Map<String, Object>> findActiveUsersWithInteractions();

    /**
     * Tự động xóa các log PAGE_VIEW của IP bị khóa để tránh tràn bộ nhớ
     */
    @Modifying
    @Transactional
    @Query("DELETE FROM UserActivityLog l WHERE l.ipAddress = :ip AND l.actionType = 'PAGE_VIEW'")
    int deletePageViewsByIpAddress(@Param("ip") String ip);

    /**
     * Dọn dẹp định kỳ toàn bộ log PAGE_VIEW của các IP đang trong trạng thái temp_banned hoặc permanently_banned
     */
    @Modifying
    @Transactional
    @Query(value = """
        DELETE l FROM user_activity_logs l
        JOIN ip_blacklist b ON l.ip_address = b.ip_address
        WHERE l.action_type = 'PAGE_VIEW'
          AND b.ban_status IN ('temp_banned', 'permanently_banned')
    """, nativeQuery = true)
    int deletePageViewsForBannedIps();

    /**
     * Chính sách lưu trữ dữ liệu (Data Retention TTL): Tự động xóa các logs cũ hơn N ngày để giữ CSDL tinh gọn
     */
    @Modifying
    @Transactional
    @Query("DELETE FROM UserActivityLog l WHERE l.createdAt < :cutoffDate")
    int deleteLogsOlderThan(@Param("cutoffDate") LocalDateTime cutoffDate);
}
