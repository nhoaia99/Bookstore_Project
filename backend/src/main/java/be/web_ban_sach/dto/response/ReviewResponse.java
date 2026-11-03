package be.web_ban_sach.dto.response;

import be.web_ban_sach.entity.Review;
import be.web_ban_sach.entity.enums.ReviewStatus;
import com.fasterxml.jackson.annotation.JsonFormat;
import com.fasterxml.jackson.annotation.JsonProperty;
import lombok.*;

import java.time.LocalDateTime;

/**
 * DTO trả về thông tin bài đánh giá và nhận xét.
 */
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class ReviewResponse {

    private Long id;

    @JsonProperty("book_id")
    private Long bookId;

    @JsonProperty("book_title")
    private String bookTitle;

    @JsonProperty("book_slug")
    private String bookSlug;

    @JsonProperty("user_id")
    private Long userId;

    @JsonProperty("user_name")
    private String userName;

    @JsonProperty("user_avatar_url")
    private String userAvatarUrl;

    private Integer rating;

    private String comment;

    @JsonProperty("is_verified_purchase")
    private Boolean isVerifiedPurchase;

    private ReviewStatus status;

    @JsonFormat(pattern = "yyyy-MM-dd HH:mm:ss")
    @JsonProperty("created_at")
    private LocalDateTime createdAt;

    public static ReviewResponse fromEntity(Review review) {
        if (review == null) return null;

        String userName = "Khách hàng ẩn danh";
        String avatar = null;
        Long uid = null;
        if (review.getUser() != null) {
            uid = review.getUser().getId();
            userName = review.getUser().getFullName();
            avatar = review.getUser().getAvatarUrl();
        }

        String bookTitle = null;
        String bookSlug = null;
        Long bid = null;
        if (review.getBook() != null) {
            bid = review.getBook().getId();
            bookTitle = review.getBook().getTitle();
            bookSlug = review.getBook().getSlug();
        }

        return ReviewResponse.builder()
                .id(review.getId())
                .bookId(bid)
                .bookTitle(bookTitle)
                .bookSlug(bookSlug)
                .userId(uid)
                .userName(userName)
                .userAvatarUrl(avatar)
                .rating(review.getRating())
                .comment(review.getComment())
                .isVerifiedPurchase(review.getIsVerifiedPurchase())
                .status(review.getStatus())
                .createdAt(review.getCreatedAt())
                .build();
    }
}
