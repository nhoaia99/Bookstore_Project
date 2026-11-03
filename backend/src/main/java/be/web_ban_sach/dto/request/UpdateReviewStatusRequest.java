package be.web_ban_sach.dto.request;

import be.web_ban_sach.entity.enums.ReviewStatus;
import jakarta.validation.constraints.NotNull;
import lombok.*;

/**
 * DTO Quản trị viên duyệt hoặc ẩn đánh giá (approved / rejected / pending).
 */
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class UpdateReviewStatusRequest {

    @NotNull(message = "Trạng thái đánh giá mới không được để trống")
    private ReviewStatus status;
}
