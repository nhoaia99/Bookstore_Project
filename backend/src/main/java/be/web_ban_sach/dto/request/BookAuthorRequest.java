package be.web_ban_sach.dto.request;

import jakarta.validation.constraints.NotNull;
import lombok.*;

/**
 * DTO liên kết tác giả với sách kèm vai trò cụ thể.
 */
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class BookAuthorRequest {

    @NotNull(message = "ID tác giả không được để trống")
    private Long authorId;

    @Builder.Default
    private String role = "Tác giả";
}
