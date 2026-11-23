package be.web_ban_sach.service;

import be.web_ban_sach.dto.response.BookSummaryResponse;
import be.web_ban_sach.dto.response.RecommendationSectionResponse;
import lombok.RequiredArgsConstructor;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.context.event.ApplicationReadyEvent;
import org.springframework.context.event.EventListener;
import org.springframework.dao.DataAccessException;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;
import org.springframework.transaction.PlatformTransactionManager;
import org.springframework.transaction.support.TransactionTemplate;
import org.springframework.util.StringUtils;

import java.util.*;

/**
 * Hệ thống gợi ý sách dựa trên hoạt động của khách hàng, KHÔNG dùng trọng số tự đặt.
 *
 * Mỗi khối gợi ý lấy từ một nguồn dữ liệu riêng và có lý do rõ ràng:
 *  - in_cart          : sách trong giỏ hàng chưa đặt mua (carts / cart_items)
 *  - recently_viewed  : sách đã xem / đọc thử nhưng chưa mua, mới nhất trước (user_activity_logs)
 *  - same_author      : sách cùng tác giả với sách đã mua (order_items + book_authors)
 *  - also_bought      : sách mà những người mua cùng sách với bạn cũng mua (book_similarity - Jaccard)
 *  - for_you          : sách bán chạy trong 3 thể loại có nhiều đầu sách bạn quan tâm nhất (đếm số sách, không cộng điểm)
 *  - from_search      : sách khớp với từ khóa bạn đã tìm gần đây (metadata.keyword + FULLTEXT)
 *  - bestsellers      : sách bán chạy (dự phòng cho khách mới)
 *
 * Một cuốn sách chỉ xuất hiện ở khối đầu tiên chứa nó và không bao giờ gợi ý lại sách khách đã mua.
 */
@Service
@RequiredArgsConstructor
public class RecommendationService {

    private static final Logger log = LoggerFactory.getLogger(RecommendationService.class);

    /** Số sách tối đa mỗi khối */
    private static final int SECTION_SIZE = 12;
    /** Số ứng viên lấy từ DB cho mỗi khối (lấy dư để còn đủ sau khi loại sách trùng / đã mua) */
    private static final int CANDIDATE_LIMIT = 40;

    /** Các hành động có target_id là ID sách và thể hiện khách đã "xem" sách */
    private static final String VIEW_ACTIONS = "'VIEW_BOOK', 'PREVIEW_SAMPLE', 'READ_SAMPLE'";
    /** Các hành động thể hiện khách quan tâm tới sách (dùng để tìm thể loại yêu thích) */
    private static final String INTEREST_ACTIONS = "'VIEW_BOOK', 'PREVIEW_SAMPLE', 'READ_SAMPLE', 'ADD_TO_CART'";

    private final JdbcTemplate jdbc;
    private final BookService bookService;
    private final PlatformTransactionManager transactionManager;

    // ====================================================================
    // 1. GỢI Ý CHO KHÁCH HÀNG (trang chủ)
    // ====================================================================

    /**
     * Danh sách các khối gợi ý cho khách. Khách đã đăng nhập được nhận diện bằng userId,
     * khách vãng lai bằng sessionId (header X-Session-Id). Nếu không có cả hai thì chỉ trả về sách bán chạy.
     */
    public List<RecommendationSectionResponse> getRecommendations(Long userId, String sessionId) {
        Actor actor = new Actor(userId, StringUtils.hasText(sessionId) ? sessionId.trim() : null);
        List<RecommendationSectionResponse> sections = new ArrayList<>();

        List<Long> purchased = userId != null ? findPurchasedBookIds(userId) : List.of();
        // Không bao giờ gợi ý lại sách đã mua
        Set<Long> shown = new HashSet<>(purchased);

        if (!actor.isAnonymous()) {
            addSection(sections, shown, "in_cart", "Sách trong giỏ của bạn",
                    "Bạn đã thêm vào giỏ nhưng chưa đặt mua", findCartBookIds(actor));

            addSection(sections, shown, "recently_viewed", "Bạn đã xem gần đây",
                    "Sách bạn đã xem hoặc đọc thử nhưng chưa mua", findRecentlyViewedBookIds(actor));

            if (!purchased.isEmpty()) {
                addSection(sections, shown, "same_author", "Cùng tác giả với sách bạn đã mua",
                        "Tác giả bạn đã từng mua sách", findSameAuthorBookIds(purchased));

                addSection(sections, shown, "also_bought", "Khách mua giống bạn cũng mua",
                        "Những khách đã mua cùng sách với bạn cũng chọn các cuốn này", findAlsoBoughtBookIds(purchased));
            }

            List<Category> favCategories = findFavoriteCategories(actor);
            if (!favCategories.isEmpty()) {
                String names = String.join(", ", favCategories.stream().map(Category::name).toList());
                addSection(sections, shown, "for_you", "Dành cho bạn",
                        "Thuộc thể loại bạn quan tâm nhiều nhất: " + names,
                        findBestsellersPerCategoryInterleaved(favCategories.stream().map(Category::id).toList()));
            }

            // Khối theo từ khóa hiển thị ĐẦY ĐỦ sách khớp từ khóa, kể cả cuốn đã có ở khối khác
            // (chỉ loại sách đã mua), để khách thấy trọn kết quả cho đúng thứ họ đã tìm.
            for (String keyword : findRecentSearchKeywords(actor)) {
                addSection(sections, new HashSet<>(purchased), "from_search", "Theo từ khóa \"" + keyword + "\"",
                        "Bạn đã tìm kiếm \"" + keyword + "\"", searchBookIds(keyword));
            }
        }

        addSection(sections, shown, "bestsellers", "Sách bán chạy",
                "Đang được nhiều khách hàng mua nhất", findBestsellerBookIds());

        return sections;
    }

    // ====================================================================
    // 2. SÁCH TƯƠNG TỰ (trang chi tiết sách)
    // ====================================================================

    /**
     * Các khối sách liên quan tới một cuốn sách: người mua cũng mua, cùng tác giả, cùng thể loại.
     */
    public List<RecommendationSectionResponse> getSimilarBooks(Long bookId) {
        List<RecommendationSectionResponse> sections = new ArrayList<>();
        Set<Long> shown = new HashSet<>(List.of(bookId));

        addSection(sections, shown, "also_bought", "Người mua sách này cũng mua",
                "Thường được mua cùng với sách này", findAlsoBoughtBookIds(List.of(bookId)));
        addSection(sections, shown, "same_author", "Cùng tác giả",
                "Các sách khác của tác giả", findSameAuthorBookIds(List.of(bookId)));
        addSection(sections, shown, "same_category", "Cùng thể loại",
                "Sách bán chạy cùng thể loại", findBestsellersInCategories(findCategoryIdsOfBook(bookId)));

        return sections;
    }

    // ====================================================================
    // 3. TÍNH ĐỘ GIỐNG NHAU GIỮA CÁC SÁCH (JACCARD) - CHẠY MỖI ĐÊM
    // ====================================================================

    /**
     * Khi ứng dụng khởi động: đảm bảo bảng book_similarity tồn tại và tính lần đầu nếu bảng đang trống.
     */
    @EventListener(ApplicationReadyEvent.class)
    public void initSimilarityTable() {
        try {
            jdbc.execute("""
                CREATE TABLE IF NOT EXISTS book_similarity (
                    book_id BIGINT UNSIGNED NOT NULL,
                    similar_book_id BIGINT UNSIGNED NOT NULL,
                    co_count INT UNSIGNED NOT NULL,
                    score DECIMAL(10, 6) NOT NULL,
                    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
                    PRIMARY KEY (book_id, similar_book_id),
                    INDEX idx_similarity_book_score (book_id, score),
                    CONSTRAINT fk_similarity_book FOREIGN KEY (book_id) REFERENCES books(id) ON DELETE CASCADE,
                    CONSTRAINT fk_similarity_similar FOREIGN KEY (similar_book_id) REFERENCES books(id) ON DELETE CASCADE
                ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
            """);
            Integer rows = jdbc.queryForObject("SELECT COUNT(*) FROM book_similarity", Integer.class);
            if (rows == null || rows == 0) {
                rebuildBookSimilarity();
            }
        } catch (DataAccessException e) {
            log.warn("Không thể khởi tạo bảng book_similarity: {}", e.getMessage());
        }
    }

    /**
     * Tính lại độ giống Jaccard giữa mọi cặp sách dựa trên lịch sử mua hàng:
     *   jaccard(A, B) = số khách mua cả A và B / số khách mua A hoặc B
     * Chạy lúc 2:30 sáng mỗi ngày (sau job dọn log lúc 2:00).
     *
     * @return số cặp sách đã lưu
     */
    @Scheduled(cron = "0 30 2 * * *")
    public int rebuildBookSimilarity() {
        // Tập (khách, sách) duy nhất từ các đơn không bị hủy
        String userBooks = """
            SELECT DISTINCT o.user_id, oi.book_id
            FROM orders o
            JOIN order_items oi ON oi.order_id = o.id
            WHERE o.order_status <> 'cancelled' AND o.user_id IS NOT NULL AND oi.book_id IS NOT NULL
        """;
        String buyerCount = "SELECT book_id, COUNT(*) AS n FROM (" + userBooks + ") ub GROUP BY book_id";

        String insertSql = """
            INSERT INTO book_similarity (book_id, similar_book_id, co_count, score, updated_at)
            SELECT x.book_id, y.book_id, COUNT(*) AS co_count,
                   COUNT(*) / (ca.n + cb.n - COUNT(*)) AS score, NOW()
            FROM (%1$s) x
            JOIN (%1$s) y   ON y.user_id = x.user_id AND y.book_id <> x.book_id
            JOIN (%2$s) ca  ON ca.book_id = x.book_id
            JOIN (%2$s) cb  ON cb.book_id = y.book_id
            GROUP BY x.book_id, y.book_id, ca.n, cb.n
        """.formatted(userBooks, buyerCount);

        Integer saved = new TransactionTemplate(transactionManager).execute(status -> {
            jdbc.update("DELETE FROM book_similarity");
            return jdbc.update(insertSql);
        });
        int count = saved != null ? saved : 0;
        log.info("GỢI Ý SÁCH: Đã tính lại độ giống Jaccard cho {} cặp sách.", count);
        return count;
    }

    // ====================================================================
    // CÁC TRUY VẤN NGUỒN DỮ LIỆU
    // ====================================================================

    private List<Long> findPurchasedBookIds(Long userId) {
        return jdbc.queryForList("""
            SELECT oi.book_id
            FROM order_items oi
            JOIN orders o ON o.id = oi.order_id
            WHERE o.user_id = ? AND o.order_status <> 'cancelled' AND oi.book_id IS NOT NULL
            GROUP BY oi.book_id
            ORDER BY MAX(o.created_at) DESC
        """, Long.class, userId);
    }

    private List<Long> findCartBookIds(Actor actor) {
        String condition = actor.userId() != null ? "c.user_id = ?" : "c.user_id IS NULL AND c.session_id = ?";
        return jdbc.queryForList("""
            SELECT ci.book_id
            FROM cart_items ci
            JOIN carts c ON c.id = ci.cart_id
            WHERE %s
            ORDER BY ci.updated_at DESC
            LIMIT %d
        """.formatted(condition, CANDIDATE_LIMIT), Long.class, actor.param());
    }

    private List<Long> findRecentlyViewedBookIds(Actor actor) {
        return jdbc.queryForList("""
            SELECT l.target_id
            FROM user_activity_logs l
            WHERE %s
              AND l.action_type IN (%s)
              AND l.target_id IS NOT NULL
            GROUP BY l.target_id
            ORDER BY MAX(l.created_at) DESC
            LIMIT %d
        """.formatted(actor.logCondition("l"), VIEW_ACTIONS, CANDIDATE_LIMIT), Long.class, actor.param());
    }

    private List<Long> findSameAuthorBookIds(List<Long> sourceBookIds) {
        if (sourceBookIds.isEmpty()) return List.of();
        return jdbc.queryForList("""
            SELECT ba2.book_id
            FROM book_authors ba1
            JOIN book_authors ba2 ON ba2.author_id = ba1.author_id AND ba2.book_id <> ba1.book_id
            JOIN books b ON b.id = ba2.book_id AND b.status = 'published'
            WHERE ba1.book_id IN (%s)
            GROUP BY ba2.book_id
            ORDER BY MAX(b.sold_count) DESC
            LIMIT %d
        """.formatted(placeholders(sourceBookIds.size()), CANDIDATE_LIMIT), Long.class, sourceBookIds.toArray());
    }

    private List<Long> findAlsoBoughtBookIds(List<Long> sourceBookIds) {
        if (sourceBookIds.isEmpty()) return List.of();
        try {
            return jdbc.queryForList("""
                SELECT s.similar_book_id
                FROM book_similarity s
                WHERE s.book_id IN (%s)
                GROUP BY s.similar_book_id
                ORDER BY SUM(s.score) DESC, SUM(s.co_count) DESC
                LIMIT %d
            """.formatted(placeholders(sourceBookIds.size()), CANDIDATE_LIMIT), Long.class, sourceBookIds.toArray());
        } catch (DataAccessException e) {
            log.warn("Chưa đọc được book_similarity: {}", e.getMessage());
            return List.of();
        }
    }

    /**
     * Điều kiện "danh mục cụ thể nhất" của một cuốn sách: bỏ danh mục cha nếu cuốn sách đó cũng thuộc một danh mục con của nó.
     * Ví dụ Mắt Biếc thuộc "Sách Văn Học" + "Văn Học Việt Nam" → chỉ tính "Văn Học Việt Nam",
     * để một cuốn sách không bị đếm thành 2 sở thích.
     */
    private static final String MOST_SPECIFIC_CATEGORY = """
        NOT EXISTS (
            SELECT 1 FROM book_categories bc_child
            JOIN categories c_child ON c_child.id = bc_child.category_id
            WHERE bc_child.book_id = bc.book_id AND c_child.parent_id = bc.category_id
        )
    """;

    /**
     * 3 sở thích (danh mục cụ thể nhất) có nhiều đầu sách khác nhau mà khách đã xem / thêm giỏ / yêu thích / mua nhất.
     * Chỉ đếm số sách (COUNT DISTINCT), không dùng trọng số. Hòa nhau thì ưu tiên danh mục khách tương tác gần đây hơn.
     */
    private List<Category> findFavoriteCategories(Actor actor) {
        List<Object> params = new ArrayList<>();
        StringBuilder interested = new StringBuilder("""
            SELECT l.target_id AS book_id, l.created_at AS at FROM user_activity_logs l
            WHERE %s AND l.action_type IN (%s) AND l.target_id IS NOT NULL
        """.formatted(actor.logCondition("l"), INTEREST_ACTIONS));
        params.add(actor.param());

        if (actor.userId() != null) {
            interested.append(" UNION ALL SELECT w.book_id, w.created_at FROM wishlists w WHERE w.user_id = ?");
            params.add(actor.userId());
            interested.append("""
                 UNION ALL SELECT oi.book_id, o.created_at FROM order_items oi JOIN orders o ON o.id = oi.order_id
                 WHERE o.user_id = ? AND o.order_status <> 'cancelled' AND oi.book_id IS NOT NULL
            """);
            params.add(actor.userId());
        }

        return jdbc.query("""
            SELECT c.id, c.name, COUNT(DISTINCT m.book_id) AS book_count, MAX(m.at) AS last_at
            FROM (%s) m
            JOIN book_categories bc ON bc.book_id = m.book_id
            JOIN categories c ON c.id = bc.category_id AND c.is_active = 1
            WHERE %s
            GROUP BY c.id, c.name
            ORDER BY book_count DESC, last_at DESC
            LIMIT 3
        """.formatted(interested, MOST_SPECIFIC_CATEGORY),
                (rs, i) -> new Category(rs.getLong("id"), rs.getString("name")), params.toArray());
    }

    /** Danh mục cụ thể nhất của một cuốn sách (dùng cho khối "Cùng thể loại" ở trang chi tiết) */
    private List<Long> findCategoryIdsOfBook(Long bookId) {
        return jdbc.queryForList("""
            SELECT bc.category_id FROM book_categories bc
            WHERE bc.book_id = ? AND %s
        """.formatted(MOST_SPECIFIC_CATEGORY), Long.class, bookId);
    }

    /**
     * Sách bán chạy của từng sở thích, lấy XEN KẼ (A1, B1, C1, A2, B2...) để sở thích nào cũng có mặt,
     * thay vì trộn chung rồi xếp theo lượt bán (khiến thể loại bán chạy hơn chiếm hết chỗ).
     */
    private List<Long> findBestsellersPerCategoryInterleaved(List<Long> categoryIds) {
        List<List<Long>> perCategory = new ArrayList<>();
        for (Long categoryId : categoryIds) {
            perCategory.add(findBestsellersInCategories(List.of(categoryId)));
        }
        return interleave(perCategory);
    }

    private static List<Long> interleave(List<List<Long>> lists) {
        List<Long> result = new ArrayList<>();
        Set<Long> seen = new HashSet<>();
        int maxSize = lists.stream().mapToInt(List::size).max().orElse(0);
        for (int i = 0; i < maxSize; i++) {
            for (List<Long> list : lists) {
                if (i < list.size() && seen.add(list.get(i))) {
                    result.add(list.get(i));
                }
            }
        }
        return result;
    }

    private List<Long> findBestsellersInCategories(List<Long> categoryIds) {
        if (categoryIds.isEmpty()) return List.of();
        return jdbc.queryForList("""
            SELECT bc.book_id
            FROM book_categories bc
            JOIN books b ON b.id = bc.book_id AND b.status = 'published'
            WHERE bc.category_id IN (%s)
            GROUP BY bc.book_id
            ORDER BY MAX(b.sold_count) DESC, MAX(b.view_count) DESC
            LIMIT %d
        """.formatted(placeholders(categoryIds.size()), CANDIDATE_LIMIT), Long.class, categoryIds.toArray());
    }

    /** 2 từ khóa tìm kiếm gần nhất của khách (lấy từ metadata.keyword của log SEARCH) */
    private List<String> findRecentSearchKeywords(Actor actor) {
        try {
            return jdbc.queryForList("""
                SELECT k.kw FROM (
                    SELECT LOWER(TRIM(JSON_UNQUOTE(JSON_EXTRACT(l.metadata, '$.keyword')))) AS kw,
                           MAX(l.created_at) AS last_at
                    FROM user_activity_logs l
                    WHERE %s AND l.action_type = 'SEARCH' AND l.metadata IS NOT NULL
                    GROUP BY kw
                ) k
                WHERE k.kw IS NOT NULL AND k.kw <> ''
                ORDER BY k.last_at DESC
                LIMIT 2
            """.formatted(actor.logCondition("l")), String.class, actor.param());
        } catch (DataAccessException e) {
            log.warn("Không đọc được từ khóa tìm kiếm: {}", e.getMessage());
            return List.of();
        }
    }

    /**
     * Tìm sách theo từ khóa đã tìm, ưu tiên kết quả chính xác trước:
     *  1. Danh mục có tên chứa từ khóa ("lập trình" → "Lập Trình & Thiết Kế Phần Mềm") → sách bán chạy của danh mục đó
     *  2. Tên / mô tả sách chứa NGUYÊN CỤM từ khóa (không tách thành từng chữ rời)
     *  3. Chỉ khi 2 bước trên chưa đủ 2 cuốn mới tìm rộng bằng FULLTEXT (dễ khớp nhầm: "trình" trong "hành trình")
     * Collation utf8mb4_unicode_ci không phân biệt hoa thường và dấu, nên "lap trinh" vẫn khớp "Lập Trình".
     */
    private List<Long> searchBookIds(String keyword) {
        String kw = keyword.trim();
        if (kw.isEmpty()) return List.of();

        // 1. Khớp tên danh mục
        List<Long> categoryIds = jdbc.queryForList("""
            SELECT id FROM categories
            WHERE is_active = 1 AND name LIKE CONCAT('%', ?, '%')
        """, Long.class, kw);
        List<Long> fromCategories = findBestsellersPerCategoryInterleaved(categoryIds);

        // 2. Khớp nguyên cụm trong tên hoặc mô tả
        List<Long> fromPhrase = jdbc.queryForList("""
            SELECT id FROM books
            WHERE status = 'published'
              AND (title LIKE CONCAT('%%', ?, '%%') OR description LIKE CONCAT('%%', ?, '%%'))
            ORDER BY (title LIKE CONCAT('%%', ?, '%%')) DESC, sold_count DESC
            LIMIT %d
        """.formatted(CANDIDATE_LIMIT), Long.class, kw, kw, kw);

        LinkedHashSet<Long> result = new LinkedHashSet<>(fromPhrase);
        result.addAll(fromCategories);

        // 3. Tìm rộng chỉ khi kết quả chính xác quá ít
        if (result.size() < 2) {
            try {
                result.addAll(jdbc.queryForList("""
                    SELECT id FROM books
                    WHERE status = 'published' AND MATCH(title, description) AGAINST (? IN NATURAL LANGUAGE MODE)
                    ORDER BY MATCH(title, description) AGAINST (? IN NATURAL LANGUAGE MODE) DESC
                    LIMIT %d
                """.formatted(CANDIDATE_LIMIT), Long.class, kw, kw));
            } catch (DataAccessException e) {
                log.warn("Không tìm được bằng FULLTEXT cho từ khóa '{}': {}", kw, e.getMessage());
            }
        }
        return new ArrayList<>(result);
    }

    private List<Long> findBestsellerBookIds() {
        return jdbc.queryForList("""
            SELECT id FROM books
            WHERE status = 'published'
            ORDER BY sold_count DESC, view_count DESC
            LIMIT %d
        """.formatted(CANDIDATE_LIMIT), Long.class);
    }

    // ====================================================================
    // TIỆN ÍCH
    // ====================================================================

    /**
     * Thêm một khối gợi ý: bỏ sách đã hiển thị ở khối trước / đã mua, giữ tối đa SECTION_SIZE cuốn.
     * Khối không còn sách nào thì bỏ qua.
     */
    private void addSection(List<RecommendationSectionResponse> sections, Set<Long> shown,
                            String key, String title, String reason, List<Long> candidateIds) {
        List<Long> ids = new ArrayList<>();
        for (Long id : candidateIds) {
            if (id != null && !shown.contains(id) && !ids.contains(id)) {
                ids.add(id);
                if (ids.size() >= SECTION_SIZE) break;
            }
        }
        if (ids.isEmpty()) return;

        List<BookSummaryResponse> books = bookService.getPublishedSummariesByIds(ids);
        if (books.isEmpty()) return;

        books.forEach(b -> shown.add(b.getId()));
        sections.add(RecommendationSectionResponse.builder()
                .key(key)
                .title(title)
                .reason(reason)
                .books(books)
                .build());
    }

    private static String placeholders(int n) {
        return String.join(", ", Collections.nCopies(n, "?"));
    }

    private record Category(Long id, String name) {}

    /** Người đang xem: khách đã đăng nhập (userId) hoặc khách vãng lai (sessionId) */
    private record Actor(Long userId, String sessionId) {
        boolean isAnonymous() {
            return userId == null && sessionId == null;
        }

        String logCondition(String alias) {
            return userId != null
                    ? alias + ".user_id = ?"
                    : alias + ".user_id IS NULL AND " + alias + ".session_id = ?";
        }

        Object param() {
            return userId != null ? userId : sessionId;
        }
    }
}
