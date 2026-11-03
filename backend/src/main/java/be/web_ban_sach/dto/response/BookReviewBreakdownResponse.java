package be.web_ban_sach.dto.response;

import com.fasterxml.jackson.annotation.JsonProperty;
import lombok.*;

/**
 * DTO tổng hợp đánh giá của một cuốn sách (Điểm trung bình + số lượng từng mức sao 1-5 + danh sách đánh giá có phân trang).
 */
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class BookReviewBreakdownResponse {

    @JsonProperty("average_rating")
    private Double averageRating;

    @JsonProperty("total_reviews")
    private Long totalReviews;

    @JsonProperty("star_5_count")
    private Long star5Count;

    @JsonProperty("star_4_count")
    private Long star4Count;

    @JsonProperty("star_3_count")
    private Long star3Count;

    @JsonProperty("star_2_count")
    private Long star2Count;

    @JsonProperty("star_1_count")
    private Long star1Count;

    private PageResponse<ReviewResponse> reviews;
}
