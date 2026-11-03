package be.web_ban_sach.dto.response;

import com.fasterxml.jackson.annotation.JsonProperty;
import lombok.*;

import java.util.ArrayList;
import java.util.List;

/**
 * DTO đại diện cho một nút danh mục trong cây phân cấp Menu đa cấp Frontend.
 */
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class CategoryTreeResponse {

    private Long id;

    @JsonProperty("parent_id")
    private Long parentId;

    private String name;

    private String slug;

    private String description;

    @JsonProperty("display_order")
    private Integer displayOrder;

    @JsonProperty("is_active")
    private Boolean isActive;

    @Builder.Default
    private List<CategoryTreeResponse> children = new ArrayList<>();
}
