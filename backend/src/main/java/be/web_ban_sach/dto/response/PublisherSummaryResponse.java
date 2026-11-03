package be.web_ban_sach.dto.response;

import be.web_ban_sach.entity.Publisher;
import lombok.*;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class PublisherSummaryResponse {

    private Long id;
    private String name;
    private String code;
    private String slug;
    private String description;
    private String website;
    private Integer booksCount;

    public static PublisherSummaryResponse fromEntity(Publisher publisher) {
        if (publisher == null) return null;
        int count = 0;
        try {
            if (publisher.getBooks() != null) {
                count = publisher.getBooks().size();
            }
        } catch (Exception ignored) {
        }
        return PublisherSummaryResponse.builder()
                .id(publisher.getId())
                .name(publisher.getName())
                .code(publisher.getCode())
                .slug(publisher.getCode() != null ? publisher.getCode().toLowerCase() : String.valueOf(publisher.getId()))
                .description(publisher.getDescription())
                .website(publisher.getWebsite())
                .booksCount(count)
                .build();
    }
}
