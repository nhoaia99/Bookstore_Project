package be.web_ban_sach.dto.response;

import be.web_ban_sach.entity.Author;
import lombok.*;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class AuthorSummaryResponse {

    private Long id;
    private String name;
    private String slug;
    private String avatarUrl;
    private String biography;
    private Integer booksCount;
    private String role; // Ví dụ: "Tác giả", "Chủ biên", "Dịch giả"

    public static AuthorSummaryResponse fromEntity(Author author, String role) {
        if (author == null) return null;
        int count = 0;
        try {
            if (author.getBookAuthors() != null) {
                count = author.getBookAuthors().size();
            }
        } catch (Exception ignored) {
        }
        return AuthorSummaryResponse.builder()
                .id(author.getId())
                .name(author.getName())
                .slug(author.getSlug())
                .avatarUrl(author.getAvatarUrl())
                .biography(author.getBiography())
                .booksCount(count)
                .role(role != null ? role : "Tác giả")
                .build();
    }
}
