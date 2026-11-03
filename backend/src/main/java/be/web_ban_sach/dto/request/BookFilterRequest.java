package be.web_ban_sach.dto.request;

import be.web_ban_sach.entity.enums.BookStatus;
import be.web_ban_sach.entity.enums.CoverType;
import lombok.*;

import java.math.BigDecimal;

/**
 * DTO chứa các tham số lọc động (Dynamic Filter) cho trang danh sách sách.
 */
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class BookFilterRequest {

    /** Lọc theo slug của danh mục (tự động bao gồm cả danh mục con) */
    private String categorySlug;

    /** Lọc theo ID của danh mục (tự động bao gồm cả danh mục con) */
    private Long categoryId;

    /** Lọc theo slug của tác giả */
    private String authorSlug;

    /** Lọc theo ID của tác giả */
    private Long authorId;

    /** Lọc theo ID của nhà xuất bản */
    private Long publisherId;

    /** Khoảng giá bán tối thiểu */
    private BigDecimal minPrice;

    /** Khoảng giá bán tối đa */
    private BigDecimal maxPrice;

    /** Loại bìa (paperback / hardcover) */
    private CoverType coverType;

    /** Từ khóa tìm kiếm theo tiêu đề hoặc mô tả */
    private String keyword;

    /** Trạng thái sách (mặc định cho public là published) */
    private BookStatus status;

    /**
     * Tiêu chí sắp xếp:
     * - "newest" (Mặc định: Mới nhất)
     * - "price_asc" (Giá tăng dần)
     * - "price_desc" (Giá giảm dần)
     * - "best_seller" hoặc "sold" (Bán chạy nhất)
     * - "rating" (Điểm đánh giá cao nhất)
     */
    @Builder.Default
    private String sort = "newest";

    /** Số trang hiện tại (0-indexed, mặc định 0) */
    @Builder.Default
    private Integer page = 0;

    /** Số lượng sách trên một trang (mặc định 12) */
    @Builder.Default
    private Integer size = 12;
}
