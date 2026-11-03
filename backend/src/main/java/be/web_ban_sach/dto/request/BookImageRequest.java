package be.web_ban_sach.dto.request;

import jakarta.validation.constraints.NotBlank;
import lombok.*;

/**
 * DTO dữ liệu hình ảnh cho sách.
 */
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class BookImageRequest {

    @NotBlank(message = "Đường dẫn ảnh không được để trống")
    private String imageUrl;

    @Builder.Default
    private Boolean isPrimary = false;

    @Builder.Default
    private Integer sortOrder = 0;
}
