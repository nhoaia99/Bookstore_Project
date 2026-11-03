package be.web_ban_sach.dto.response;

import be.web_ban_sach.entity.OrderItem;
import com.fasterxml.jackson.annotation.JsonProperty;
import lombok.*;

import java.math.BigDecimal;

/**
 * DTO dữ liệu từng cuốn sách trong đơn hàng.
 */
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class OrderItemResponse {

    private Long id;

    @JsonProperty("book_id")
    private Long bookId;

    @JsonProperty("book_title")
    private String bookTitle;

    @JsonProperty("book_slug")
    private String bookSlug;

    private String sku;

    private BigDecimal price;

    private Integer quantity;

    @JsonProperty("total_price")
    private BigDecimal totalPrice;

    @JsonProperty("thumbnail_url")
    private String thumbnailUrl;

    public static OrderItemResponse fromEntity(OrderItem item) {
        if (item == null) return null;

        String thumb = null;
        if (item.getBook() != null && item.getBook().getImages() != null && !item.getBook().getImages().isEmpty()) {
            thumb = item.getBook().getImages().stream()
                    .filter(img -> Boolean.TRUE.equals(img.getIsPrimary()))
                    .findFirst()
                    .map(img -> img.getImageUrl())
                    .orElseGet(() -> item.getBook().getImages().get(0).getImageUrl());
        }

        return OrderItemResponse.builder()
                .id(item.getId())
                .bookId(item.getBook() != null ? item.getBook().getId() : null)
                .bookTitle(item.getBookTitle())
                .bookSlug(item.getBook() != null ? item.getBook().getSlug() : null)
                .sku(item.getSku())
                .price(item.getPrice())
                .quantity(item.getQuantity())
                .totalPrice(item.getTotalPrice())
                .thumbnailUrl(thumb)
                .build();
    }
}
