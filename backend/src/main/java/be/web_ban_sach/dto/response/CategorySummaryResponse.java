package be.web_ban_sach.dto.response;

import be.web_ban_sach.entity.Category;
import lombok.*;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class CategorySummaryResponse {

    private Long id;
    private String name;
    private String slug;

    public static CategorySummaryResponse fromEntity(Category category) {
        if (category == null) return null;
        return CategorySummaryResponse.builder()
                .id(category.getId())
                .name(category.getName())
                .slug(category.getSlug())
                .build();
    }
}
