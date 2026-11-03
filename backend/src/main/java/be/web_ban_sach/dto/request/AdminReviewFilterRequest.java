package be.web_ban_sach.dto.request;

import be.web_ban_sach.entity.enums.ReviewStatus;
import lombok.*;

/**
 * DTO lọc danh sách đánh giá trong trang Quản trị viên.
 */
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class AdminReviewFilterRequest {

    private Long bookId;

    private Long userId;

    private ReviewStatus status;

    private Integer rating;

    @Builder.Default
    private Integer page = 0;

    @Builder.Default
    private Integer size = 10;
}
