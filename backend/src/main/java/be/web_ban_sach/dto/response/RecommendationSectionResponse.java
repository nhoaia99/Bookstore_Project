package be.web_ban_sach.dto.response;

import lombok.*;

import java.util.ArrayList;
import java.util.List;

/**
 * Một khối gợi ý sách trên giao diện (ví dụ: "Bạn đã xem gần đây", "Dành cho bạn").
 * Mỗi khối đến từ một nguồn hoạt động riêng nên luôn kèm lý do gợi ý để hiển thị cho khách.
 */
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class RecommendationSectionResponse {

    /** Mã khối, frontend dùng để chọn cách hiển thị: recently_viewed, in_cart, same_author, for_you, from_search, also_bought, bestsellers */
    private String key;

    /** Tiêu đề khối hiển thị cho khách */
    private String title;

    /** Lý do gợi ý (ví dụ: "Vì bạn đã mua Đắc Nhân Tâm") */
    private String reason;

    @Builder.Default
    private List<BookSummaryResponse> books = new ArrayList<>();
}
