package be.web_ban_sach.dto.response;

import be.web_ban_sach.entity.BookImage;
import com.fasterxml.jackson.annotation.JsonProperty;
import lombok.*;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class BookImageResponse {

    private Long id;
    private String imageUrl;

    @JsonProperty("is_primary")
    private Boolean isPrimary;

    @JsonProperty("sort_order")
    private Integer sortOrder;

    public static BookImageResponse fromEntity(BookImage image) {
        if (image == null) return null;
        return BookImageResponse.builder()
                .id(image.getId())
                .imageUrl(image.getImageUrl())
                .isPrimary(image.getIsPrimary())
                .sortOrder(image.getSortOrder())
                .build();
    }
}
