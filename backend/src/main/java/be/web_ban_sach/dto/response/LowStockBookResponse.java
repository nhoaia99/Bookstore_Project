package be.web_ban_sach.dto.response;

import com.fasterxml.jackson.annotation.JsonProperty;
import lombok.*;

/**
 * DTO cảnh báo sách sắp hết hàng (stock_quantity <= 5) trên Dashboard.
 */
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class LowStockBookResponse {

    private Long id;

    private String title;

    private String slug;

    private String sku;

    @JsonProperty("thumbnail_url")
    private String thumbnailUrl;

    @JsonProperty("stock_quantity")
    private Integer stockQuantity;

    @JsonProperty("sale_price")
    private java.math.BigDecimal salePrice;

    @JsonProperty("category_name")
    private String categoryName;
}
